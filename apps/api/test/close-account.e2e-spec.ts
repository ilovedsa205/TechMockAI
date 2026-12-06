import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { hashToken } from '../src/auth/auth.service.js';
import { hashPassword } from '../src/auth/password.js';
import { PasswordResetMailer } from '../src/auth/password-reset.mailer.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const PASSWORD = 'Passw0rd-close1';

describe('Đóng tài khoản (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const runId = randomUUID().slice(0, 8);
  const ids: string[] = [];
  const http = () => request(app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });
  const login = async (email: string, password = PASSWORD) =>
    (await http().post('/auth/login').send({ email, password }).expect(200)).body.accessToken as string;
  const close = (token: string, body: Record<string, string>) => http().post('/auth/close-account').set(as(token)).send(body);
  let storageDir = '';

  async function newUser(label: string, extra: Record<string, unknown> = {}) {
    const email = `close-${label}-${runId}@example.com`;
    const account = await prisma.account.create({
      data: {
        email, passwordHash: await hashPassword(PASSWORD), role: 'USER',
        userProfile: { create: { fullName: `Close ${label}`, phone: '0901234567', skills: 'SQL' } },
        ...extra,
      },
    });

    ids.push(account.id);

    return { id: account.id, email };
  }

  beforeAll(async () => {
    storageDir = await mkdtemp(join(tmpdir(), 'techmock-close-'));
    process.env['CV_STORAGE_DIR'] = storageDir;
    // The test must not depend on the machine's e-mail settings: a stub provider that is always available.
    const mailer = { availableFor: () => true, send: () => Promise.resolve() };
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(PasswordResetMailer).useValue(mailer).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    delete process.env['CV_STORAGE_DIR'];
    await prisma.resume.deleteMany({ where: { userProfileId: { in: ids } } });
    await prisma.questionnaireSubmission.deleteMany({ where: { userProfileId: { in: ids } } });
    await prisma.passwordReset.deleteMany({ where: { accountId: { in: ids } } });
    await prisma.emailVerification.deleteMany({ where: { accountId: { in: ids } } });
    await prisma.authSession.deleteMany({ where: { accountId: { in: ids } } });
    await prisma.userProfile.deleteMany({ where: { id: { in: ids } } });
    await prisma.adminProfile.deleteMany({ where: { id: { in: ids } } });
    await prisma.account.deleteMany({ where: { id: { in: ids } } });
    await app.close();
    await rm(storageDir, { recursive: true, force: true });
  });

  it('cần đăng nhập, đúng mật khẩu và đúng vai trò', async () => {
    const user = await newUser('guard');
    const token = await login(user.email);

    await http().post('/auth/close-account').send({ password: PASSWORD }).expect(401);
    await close(token, {}).expect(400);
    const wrong = await close(token, { password: 'Wrong-pass1' }).expect(400);
    expect(JSON.stringify(wrong.body)).toContain('Mật khẩu không đúng');
    await close(token, { password: PASSWORD, extra: 'x' }).expect(400);
    expect((await prisma.account.findUniqueOrThrow({ where: { id: user.id } })).status).toBe('ACTIVE');

    const admin = await prisma.account.create({ data: {
      email: `close-admin-${runId}@example.com`, passwordHash: await hashPassword(PASSWORD), role: 'ADMIN',
      adminProfile: { create: { fullName: 'Close Admin' } },
    } });
    ids.push(admin.id);
    await close(await login(`close-admin-${runId}@example.com`), { password: PASSWORD }).expect(403);
  });

  it('đóng tài khoản: ẩn danh, không đăng nhập lại được, phiên bị thu hồi, email dùng lại được', async () => {
    const user = await newUser('flow');
    const token = await login(user.email);
    const other = await login(user.email);
    const position = await prisma.jobPosition.findFirst();

    await prisma.userProfile.update({ where: { id: user.id }, data: { desiredPositionId: position?.id ?? null } });
    await prisma.passwordReset.create({ data: { accountId: user.id, tokenHash: hashToken(`pending-${runId}`), expiresAt: new Date(Date.now() + 60_000) } });
    await prisma.questionnaireSubmission.create({
      data: { userProfileId: user.id, questionnaireVersion: 'v1', requestKey: `k-${runId}`, answers: { note: 'riêng tư' }, consentedAt: new Date() },
    });

    await close(token, { password: PASSWORD }).expect(204);

    const account = await prisma.account.findUniqueOrThrow({ where: { id: user.id }, include: { userProfile: true } });
    expect(account.status).toBe('CLOSED');
    expect(account.email).toBe(`closed-${user.id}@closed.invalid`);
    expect(account.googleSub).toBeNull();
    expect(account.userProfile).toMatchObject({ fullName: 'Tài khoản đã đóng', phone: null, skills: null, desiredPositionId: null });
    expect(await prisma.questionnaireSubmission.count({ where: { userProfileId: user.id } })).toBe(0);
    expect(await prisma.passwordReset.count({ where: { accountId: user.id, usedAt: null } })).toBe(0);

    await http().get('/auth/me').set(as(token)).expect(401);
    await http().get('/auth/me').set(as(other)).expect(401);
    await http().post('/auth/login').send({ email: user.email, password: PASSWORD }).expect(401);
    await http().post('/auth/login').send({ email: `closed-${user.id}@closed.invalid`, password: PASSWORD }).expect(401);
    await http().post('/auth/forgot-password').send({ email: user.email }).expect(404);

    // The e-mail is free again: a new account can be created with it (verification disabled for the test mailer-free path).
    await prisma.account.create({ data: { email: user.email, passwordHash: await hashPassword(PASSWORD), userProfile: { create: { fullName: 'New owner' } } } })
      .then((created) => ids.push(created.id));
    await login(user.email);
  });

  it('xóa tệp CV khi đóng tài khoản', async () => {
    const user = await newUser('cv');
    const token = await login(user.email);
    const key = `cv-${runId}.pdf`;
    const dir = app.get(ConfigService).get<string>('CV_STORAGE_DIR') ?? storageDir;

    await writeFile(join(dir, key), '%PDF-1.4 test');
    await prisma.resume.create({
      data: { userProfileId: user.id, storageKey: key, originalName: 'cv.pdf', format: 'PDF', sizeBytes: 13n, consentedAt: new Date(Date.now() - 1000), status: 'UPLOADED' },
    });
    await close(token, { password: PASSWORD }).expect(204);

    expect(await prisma.resume.count({ where: { userProfileId: user.id } })).toBe(0);
    await expect(readFile(join(dir, key))).rejects.toThrow();
  });

  it('tài khoản chỉ có Google xác nhận bằng email', async () => {
    const email = `close-google-${runId}@example.com`;
    const account = await prisma.account.create({ data: { email, googleSub: `close-sub-${runId}`, role: 'USER', userProfile: { create: { fullName: 'Google close' } } } });
    ids.push(account.id);
    const session = await prisma.authSession.create({ data: { accountId: account.id, tokenHash: hashToken(`close-google-${runId}`), expiresAt: new Date(Date.now() + 60_000) } });

    expect(session.id).toBeTruthy();
    const token = `close-google-${runId}`;
    const wrong = await close(token, { confirmEmail: 'someone@example.com' }).expect(400);
    expect(JSON.stringify(wrong.body)).toContain('đúng email');
    await close(token, { confirmEmail: ` ${email.toUpperCase()} ` }).expect(204);
    const after = await prisma.account.findUniqueOrThrow({ where: { id: account.id } });
    expect(after.status).toBe('CLOSED');
    expect(after.googleSub).toBeNull();
  });

  it('admin thấy tài khoản đã đóng nhưng không khóa, mở khóa hay cấp gói được', async () => {
    const closed = await newUser('admin-view');
    await close(await login(closed.email), { password: PASSWORD }).expect(204);
    const adminEmail = `close-admin2-${runId}@example.com`;
    const admin = await prisma.account.create({ data: { email: adminEmail, passwordHash: await hashPassword(PASSWORD), role: 'ADMIN', adminProfile: { create: { fullName: 'Admin 2' } } } });
    ids.push(admin.id);
    const adminToken = await login(adminEmail);

    const listed = await http().get('/admin/users').query({ status: 'CLOSED', q: closed.id }).set(as(adminToken)).expect(200);
    expect(listed.body.items.some((item: { id: string; status: string }) => item.id === closed.id && item.status === 'CLOSED')).toBe(true);
    for (const status of ['ACTIVE', 'LOCKED']) {
      await http().patch(`/admin/users/${closed.id}/status`).set(as(adminToken)).send({ status }).expect(409);
    }
    const plan = await prisma.servicePlan.findFirst({ where: { isActive: true } });

    if (plan) await http().post(`/admin/users/${closed.id}/entitlements`).set(as(adminToken)).send({ planId: plan.id }).expect(409);
    expect((await prisma.account.findUniqueOrThrow({ where: { id: closed.id } })).status).toBe('CLOSED');
  });
});
