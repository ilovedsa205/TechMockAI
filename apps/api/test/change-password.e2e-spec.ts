import { randomUUID } from 'node:crypto';

import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { hashToken } from '../src/auth/auth.service.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const OLD = 'Passw0rd-old';
const NEW = 'Passw0rd-new1';

describe('Đổi mật khẩu khi đã đăng nhập (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const runId = randomUUID().slice(0, 8);
  const userEmail = `change-user-${runId}@example.com`;
  const adminEmail = `change-admin-${runId}@example.com`;
  const googleEmail = `change-google-${runId}@example.com`;
  const ids: string[] = [];
  const http = () => request(app.getHttpServer());
  const login = async (email: string, password: string) =>
    (await http().post('/auth/login').send({ email, password }).expect(200)).body.accessToken as string;
  const change = (token: string, body: Record<string, string>) =>
    http().post('/auth/change-password').set('Authorization', `Bearer ${token}`).send(body);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);

    const hash = await hashPassword(OLD);
    const user = await prisma.account.create({ data: { email: userEmail, passwordHash: hash, role: 'USER', userProfile: { create: { fullName: 'Change User' } } } });
    const admin = await prisma.account.create({ data: { email: adminEmail, passwordHash: hash, role: 'ADMIN', adminProfile: { create: { fullName: 'Change Admin' } } } });
    const google = await prisma.account.create({ data: { email: googleEmail, googleSub: `sub-${runId}`, role: 'USER', userProfile: { create: { fullName: 'Change Google' } } } });

    ids.push(user.id, admin.id, google.id);
  });

  afterAll(async () => {
    await prisma.passwordReset.deleteMany({ where: { accountId: { in: ids } } });
    await prisma.authSession.deleteMany({ where: { accountId: { in: ids } } });
    await prisma.userProfile.deleteMany({ where: { id: { in: ids } } });
    await prisma.adminProfile.deleteMany({ where: { id: { in: ids } } });
    await prisma.account.deleteMany({ where: { id: { in: ids } } });
    await app.close();
  });

  it('cần đăng nhập', async () => {
    await http().post('/auth/change-password').send({ currentPassword: OLD, password: NEW, confirmPassword: NEW }).expect(401);
  });

  it('từ chối mật khẩu hiện tại sai, xác nhận không khớp, mật khẩu yếu và mật khẩu mới trùng mật khẩu cũ', async () => {
    const token = await login(userEmail, OLD);

    const wrong = await change(token, { currentPassword: 'Wrong-pass1', password: NEW, confirmPassword: NEW }).expect(400);
    expect(JSON.stringify(wrong.body)).toContain('Mật khẩu hiện tại không đúng');
    await change(token, { currentPassword: OLD, password: NEW, confirmPassword: `${NEW}x` }).expect(400);
    await change(token, { currentPassword: OLD, password: 'short', confirmPassword: 'short' }).expect(400);
    await change(token, { currentPassword: OLD, password: OLD, confirmPassword: OLD }).expect(400);
    await http().post('/auth/login').send({ email: userEmail, password: OLD }).expect(200);
  });

  it('đổi được, giữ phiên hiện tại, đăng xuất phiên khác và vô hiệu mã đặt lại đang chờ', async () => {
    const current = await login(userEmail, OLD);
    const other = await login(userEmail, OLD);
    const accountId = ids[0]!;

    await prisma.passwordReset.create({ data: { accountId, tokenHash: hashToken(`pending-${runId}`), expiresAt: new Date(Date.now() + 60_000) } });
    await change(current, { currentPassword: OLD, password: NEW, confirmPassword: NEW }).expect(204);

    await http().get('/auth/me').set('Authorization', `Bearer ${current}`).expect(200);
    await http().get('/auth/me').set('Authorization', `Bearer ${other}`).expect(401);
    await http().post('/auth/login').send({ email: userEmail, password: OLD }).expect(401);
    await http().post('/auth/login').send({ email: userEmail, password: NEW }).expect(200);
    expect(await prisma.passwordReset.count({ where: { accountId, usedAt: null } })).toBe(0);
  });

  it('quản trị viên cũng đổi được mật khẩu của mình', async () => {
    const token = await login(adminEmail, OLD);

    await change(token, { currentPassword: OLD, password: NEW, confirmPassword: NEW }).expect(204);
    await http().post('/auth/login').send({ email: adminEmail, password: OLD }).expect(401);
    await http().post('/auth/login').send({ email: adminEmail, password: NEW }).expect(200);
  });

  it('tài khoản chỉ có Google được hướng dẫn dùng xác nhận qua Google', async () => {
    const session = await prisma.authSession.create({
      data: { accountId: ids[2]!, tokenHash: hashToken(`google-session-${runId}`), expiresAt: new Date(Date.now() + 60_000) },
    });

    expect(session.id).toBeTruthy();
    const response = await change(`google-session-${runId}`, { currentPassword: OLD, password: NEW, confirmPassword: NEW }).expect(400);
    expect(JSON.stringify(response.body)).toContain('Xác nhận qua Google');
  });
});
