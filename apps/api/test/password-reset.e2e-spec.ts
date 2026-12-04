import { randomUUID } from 'node:crypto';

import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';

import { AppModule } from './../src/app.module.js';
import { hashToken } from './../src/auth/auth.service.js';
import { PasswordResetMailer } from './../src/auth/password-reset.mailer.js';
import { hashPassword } from './../src/auth/password.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

const OLD = 'Passw0rd-old';
const NEW = 'Passw0rd-new1';

describe('Quên mật khẩu bằng mã xác nhận (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const runId = randomUUID().slice(0, 8);
  const email = `e2e-reset-${runId}@example.com`;
  const lockedEmail = `e2e-reset-locked-${runId}@example.com`;
  let accountId: string;
  let lockedId: string;
  const inbox: { to: string; code: string; validMinutes: number }[] = [];
  const mailer = {
    configured: true,
    availableFor() { return this.configured; },
    send(to: string, code: string, validMinutes: number) {
      inbox.push({ to, code, validMinutes });
      return Promise.resolve();
    },
  };

  const http = () => request(app.getHttpServer());
  const forgot = (address: string) => http().post('/auth/forgot-password').send({ email: address });
  const withCode = (code: string, password = NEW, confirmPassword = password) =>
    http().post('/auth/reset-password/code').send({ email, code, password, confirmPassword });
  async function requestCode() {
    const index = inbox.length;
    await forgot(email).expect(200);
    const letter = inbox[index];
    if (!letter || letter.to !== email) throw new Error('Missing password reset email');
    return letter.code;
  }
  const wrong = (code: string) => (code === '000000' ? '000001' : '000000');

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordResetMailer).useValue(mailer).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);

    const hash = await hashPassword(OLD);

    accountId = (await prisma.account.create({ data: { email, passwordHash: hash, role: 'USER', userProfile: { create: { fullName: 'Reset' } } } })).id;
    lockedId = (await prisma.account.create({ data: { email: lockedEmail, passwordHash: hash, role: 'USER', status: 'LOCKED', userProfile: { create: { fullName: 'Locked' } } } })).id;
  });

  afterAll(async () => {
    const ids = [accountId, lockedId];

    await prisma.passwordReset.deleteMany({ where: { accountId: { in: ids } } });
    await prisma.authSession.deleteMany({ where: { accountId: { in: ids } } });
    await prisma.userProfile.deleteMany({ where: { id: { in: ids } } });
    await prisma.account.deleteMany({ where: { id: { in: ids } } });
    await app.close();
  });

  beforeEach(() => {
    mailer.configured = true;
    inbox.length = 0;
  });

  it('gửi mã 6 số có hiệu lực 10 phút chỉ cho tài khoản đang hoạt động; email chưa đăng ký, bị khóa hoặc chỉ có Google bị từ chối', async () => {
    const code = await requestCode();
    expect(code).toMatch(/^\d{6}$/);
    expect(inbox[0]!.validMinutes).toBe(10);
    const stored = await prisma.passwordReset.findFirst({ where: { accountId, usedAt: null } });
    expect(stored?.expiresAt.getTime()).toBeGreaterThan(Date.now() + 9 * 60 * 1000);
    expect(stored?.expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + 10 * 60 * 1000);
    expect(stored?.tokenHash).not.toContain(code);

    const unknownEmail = `nobody-${runId}@example.com`;
    const unknown = await forgot(unknownEmail).expect(404);
    expect(unknown.body.message).toContain('chưa đăng ký');
    const locked = await forgot(lockedEmail).expect(403);
    expect(locked.body.message).toContain('bị khóa');
    expect(inbox.map(({ to }) => to)).toEqual([email]);
    expect(await prisma.passwordReset.count({ where: { accountId: lockedId } })).toBe(0);
    // The unregistered address cannot be used to reach the reset form's endpoint with any code either.
    await http().post('/auth/reset-password/code')
      .send({ email: unknownEmail, code, password: NEW, confirmPassword: NEW }).expect(400);
    expect(await prisma.account.count({ where: { email: unknownEmail } })).toBe(0);

    const googleOnly = `google-only-${runId}@example.com`;
    const created = await prisma.account.create({
      data: { email: googleOnly, googleSub: `sub-${runId}`, role: 'USER', userProfile: { create: { fullName: 'Google only' } } },
    });

    try {
      const response = await forgot(googleOnly).expect(400);
      expect(JSON.stringify(response.body)).toContain('Xác nhận qua Google');
      expect(inbox.map(({ to }) => to)).toEqual([email]);
      expect(await prisma.passwordReset.count({ where: { accountId: created.id } })).toBe(0);
    } finally {
      await prisma.userProfile.deleteMany({ where: { id: created.id } });
      await prisma.account.deleteMany({ where: { id: created.id } });
    }
  });

  it('trả 503 và không cấp mã khi chưa cấu hình dịch vụ email', async () => {
    mailer.configured = false;
    const before = await prisma.passwordReset.count({ where: { accountId } });
    const known = await forgot(email).expect(503);
    const unknown = await forgot(`nobody-${runId}@example.com`).expect(503);
    const locked = await forgot(lockedEmail).expect(503);
    expect(known.body.message).toContain('chưa sẵn sàng');
    expect(unknown.body).toEqual(known.body);
    expect(locked.body).toEqual(known.body);
    expect(inbox.length).toBe(0);
    expect(await prisma.passwordReset.count({ where: { accountId } })).toBe(before);
  });

  it('không gửi khi thiếu khóa API hoặc địa chỉ gửi', () => {
    for (const [apiKey, from] of [['', 'sender@example.com'], ['key', '  ']]) {
      const config = new ConfigService({ RESEND_API_KEY: apiKey, MAIL_FROM: from, SMTP_HOST: '', SMTP_USER: '', SMTP_PASSWORD: '' });
      expect(new PasswordResetMailer(config).availableFor(email)).toBe(false);
    }
  });

  it('gửi được qua SMTP khi đủ máy chủ, tài khoản và mật khẩu ứng dụng', () => {
    const full = { RESEND_API_KEY: '', MAIL_FROM: '', SMTP_HOST: 'smtp.gmail.com', SMTP_USER: 'sender@gmail.com', SMTP_PASSWORD: 'abcd efgh ijkl mnop' };
    expect(new PasswordResetMailer(new ConfigService(full)).availableFor(email)).toBe(true);
    for (const missing of ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASSWORD']) {
      const config = new ConfigService({ ...full, [missing]: '' });
      expect(new PasswordResetMailer(config).availableFor(email)).toBe(false);
    }
  });

  it('đặt lại mật khẩu bằng mã, đăng xuất mọi phiên, và mã chỉ dùng được một lần', async () => {
    const session = (await http().post('/auth/login').send({ email, password: OLD }).expect(200)).body.accessToken as string;
    const otherSession = (await http().post('/auth/login').send({ email, password: OLD }).expect(200)).body.accessToken as string;
    const code = await requestCode();

    await withCode(code, 'short').expect(400);
    await withCode(code, NEW, `${NEW}x`).expect(400);
    await withCode('12345').expect(400);
    await withCode('abcdef').expect(400);
    await withCode(code).expect(200);

    await http().post('/auth/login').send({ email, password: OLD }).expect(401);
    await http().post('/auth/login').send({ email, password: NEW }).expect(200);
    await http().get('/auth/me').set('Authorization', `Bearer ${session}`).expect(401);
    await http().get('/auth/me').set('Authorization', `Bearer ${otherSession}`).expect(401);

    const again = await withCode(code, 'Another-pass1').expect(400);

    expect(JSON.stringify(again.body)).toContain('không đúng hoặc đã hết hạn');
  });

  it('từ chối mã sai và mã của người khác', async () => {
    const code = await requestCode();

    const bad = await withCode(wrong(code)).expect(400);
    expect(JSON.stringify(bad.body)).toContain('không đúng hoặc đã hết hạn');
    const stranger = await http().post('/auth/reset-password/code')
      .send({ email: `nobody-${runId}@example.com`, code, password: NEW, confirmPassword: NEW });
    expect(stranger.status).toBe(400);
    expect(JSON.stringify(stranger.body)).toBe(JSON.stringify(bad.body));
    const locked = await http().post('/auth/reset-password/code')
      .send({ email: lockedEmail, code, password: NEW, confirmPassword: NEW });
    expect(locked.status).toBe(400);
    // The right code still works after wrong guesses (rate limiting, not code burning, stops guessing).
    await withCode(code).expect(200);
  });

  it('chỉ mã mới nhất còn hiệu lực', async () => {
    const first = await requestCode();
    let second = await requestCode();
    while (second === first) second = await requestCode();

    await withCode(first).expect(400);
    await withCode(second).expect(200);
  });

  it('hai yêu cầu đồng thời chỉ để lại một mã và mã đó chỉ được đổi một lần', async () => {
    await Promise.all([forgot(email).expect(200), forgot(email).expect(200)]);
    const unused = await prisma.passwordReset.findMany({ where: { accountId, usedAt: null }, select: { tokenHash: true } });
    expect(unused.length).toBe(1);
    expect(inbox.length).toBe(2);
    const live = inbox.map(({ code }) => code).find((code) => hashToken(`otp:${accountId}:${code}`) === unused[0]!.tokenHash);
    if (!live) throw new Error('Active password reset code was not delivered');
    const responses = await Promise.all([withCode(live), withCode(live)]);
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 400]);
  });

  it('từ chối mã hết hạn', async () => {
    const code = await requestCode();

    await prisma.passwordReset.updateMany({ where: { accountId, usedAt: null }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await withCode(code).expect(400);
  });

  it('mã một lần cấp qua xác nhận Google vẫn đổi được mật khẩu và chỉ dùng một lần', async () => {
    const token = 'g'.repeat(43);

    await prisma.passwordReset.create({
      data: { accountId, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 60_000) },
    });
    await http().post('/auth/reset-password').send({ token, password: NEW, confirmPassword: `${NEW}x` }).expect(400);
    await http().post('/auth/reset-password').send({ token, password: NEW, confirmPassword: NEW }).expect(200);
    const again = await http().post('/auth/reset-password').send({ token, password: NEW, confirmPassword: NEW }).expect(400);

    expect(JSON.stringify(again.body)).toContain('không hợp lệ hoặc đã hết hạn');
    await http().post('/auth/reset-password').send({ token: 'x'.repeat(43), password: NEW, confirmPassword: NEW }).expect(400);
  });
});
