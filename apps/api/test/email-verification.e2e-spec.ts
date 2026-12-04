import { randomUUID } from 'node:crypto';

import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { PasswordResetMailer } from '../src/auth/password-reset.mailer.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const PASSWORD = 'Passw0rd-verify1';
const OTHER = 'Passw0rd-other22';

describe('Xác minh email khi đăng ký (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const runId = randomUUID().slice(0, 8);
  const inbox: { to: string; code: string; purpose: string; validMinutes: number }[] = [];
  const mailer = {
    configured: true,
    availableFor() { return this.configured; },
    send(to: string, code: string, validMinutes: number, purpose: string) {
      inbox.push({ to, code, validMinutes, purpose });
      return Promise.resolve();
    },
  };
  const http = () => request(app.getHttpServer());
  const register = (email: string, password = PASSWORD, fullName = 'Verify User') =>
    http().post('/auth/register').send({ fullName, email, password, confirmPassword: password });
  const verify = (email: string, code: string) => http().post('/auth/verify-email').send({ email, code });
  const login = (email: string, password = PASSWORD) => http().post('/auth/login').send({ email, password });
  const lastCode = (to: string) => {
    const letter = [...inbox].reverse().find((item) => item.to === to);

    if (!letter) throw new Error(`No e-mail for ${to}`);

    return letter.code;
  };
  const wrong = (code: string) => (code === '000000' ? '000001' : '000000');
  const emails = (suffix: string) => `verify-${suffix}-${runId}@example.com`;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordResetMailer).useValue(mailer).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(() => {
    mailer.configured = true;
    inbox.length = 0;
  });

  afterAll(async () => {
    const accounts = await prisma.account.findMany({ where: { email: { endsWith: `-${runId}@example.com` } }, select: { id: true } });
    const ids = accounts.map(({ id }) => id);

    await prisma.emailVerification.deleteMany({ where: { accountId: { in: ids } } });
    await prisma.passwordReset.deleteMany({ where: { accountId: { in: ids } } });
    await prisma.authSession.deleteMany({ where: { accountId: { in: ids } } });
    await prisma.userEntitlement.deleteMany({ where: { userProfileId: { in: ids } } });
    await prisma.userProfile.deleteMany({ where: { id: { in: ids } } });
    await prisma.account.deleteMany({ where: { id: { in: ids } } });
    await app.close();
  });

  it('đăng ký gửi mã 6 số, tài khoản chưa đăng nhập được cho tới khi xác minh', async () => {
    const email = emails('flow');

    await register(email).expect(201);
    expect(inbox).toHaveLength(1);
    expect(inbox[0]).toMatchObject({ to: email, purpose: 'VERIFY', validMinutes: 30 });
    expect(inbox[0]!.code).toMatch(/^\d{6}$/);
    const stored = await prisma.account.findUniqueOrThrow({ where: { email } });
    expect(stored.emailVerifiedAt).toBeNull();

    const refused = await login(email).expect(403);
    expect(refused.body.code).toBe('EMAIL_NOT_VERIFIED');
    // The unverified state is only revealed after the right password.
    await login(email, 'Wrong-pass1').expect(401);

    await verify(email, wrong(lastCode(email))).expect(400);
    await login(email).expect(403);
    await verify(email, lastCode(email)).expect(200);
    expect((await prisma.account.findUniqueOrThrow({ where: { email } })).emailVerifiedAt).not.toBeNull();
    await login(email).expect(200);
    // A used code does not work again, and a verified address cannot be registered again.
    await verify(email, lastCode(email)).expect(400);
    await register(email, OTHER).expect(409);
  });

  it('mã chỉ lưu dạng băm, gắn với tài khoản, và không dùng được để đặt lại mật khẩu', async () => {
    const email = emails('hash');

    await register(email).expect(201);
    const code = lastCode(email);
    const account = await prisma.account.findUniqueOrThrow({ where: { email } });
    const rows = await prisma.emailVerification.findMany({ where: { accountId: account.id } });

    expect(rows).toHaveLength(1);
    expect(rows[0]!.codeHash).not.toContain(code);
    expect(rows[0]!.expiresAt.getTime()).toBeGreaterThan(Date.now() + 29 * 60 * 1000);
    // The same six digits are not a valid password-reset code.
    await http().post('/auth/reset-password/code')
      .send({ email, code, password: OTHER, confirmPassword: OTHER }).expect(400);
    await login(email).expect(403);
  });

  it('gửi lại mã làm mã cũ hết hiệu lực; email lạ, đã xác minh hoặc bị khóa bị từ chối', async () => {
    const email = emails('resend');

    await register(email).expect(201);
    const first = lastCode(email);

    await http().post('/auth/resend-verification').send({ email }).expect(200);
    let second = lastCode(email);

    while (second === first) {
      await http().post('/auth/resend-verification').send({ email }).expect(200);
      second = lastCode(email);
    }

    await verify(email, first).expect(400);
    await verify(email, second).expect(200);

    const done = await http().post('/auth/resend-verification').send({ email }).expect(400);
    expect(JSON.stringify(done.body)).toContain('đã được xác minh');
    const unknown = await http().post('/auth/resend-verification').send({ email: emails('nobody') }).expect(404);
    expect(unknown.body.message).toContain('chưa đăng ký');

    const lockedEmail = emails('locked');
    await register(lockedEmail).expect(201);
    await prisma.account.update({ where: { email: lockedEmail }, data: { status: 'LOCKED' } });
    await http().post('/auth/resend-verification').send({ email: lockedEmail }).expect(403);
  });

  it('mã hết hạn hoặc của người khác bị từ chối', async () => {
    const mine = emails('expiry');
    const theirs = emails('theirs');

    await register(mine).expect(201);
    await register(theirs).expect(201);
    const myCode = lastCode(mine);
    const theirCode = lastCode(theirs);

    await verify(mine, theirCode === myCode ? wrong(myCode) : theirCode).expect(400);
    await prisma.emailVerification.updateMany({
      where: { account: { email: mine }, usedAt: null },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await verify(mine, myCode).expect(400);
    await login(mine).expect(403);
  });

  it('đăng ký lại khi chưa xác minh sẽ thay thế đăng ký cũ, nên không ai chiếm được email của người khác', async () => {
    const email = emails('squat');

    await register(email, 'Squatter-pass1', 'Kẻ chiếm').expect(201);
    const squatterCode = lastCode(email);

    await register(email, OTHER, 'Chủ email').expect(201);
    const ownerCode = lastCode(email);
    const account = await prisma.account.findUniqueOrThrow({ where: { email }, include: { userProfile: true } });

    expect(account.userProfile?.fullName).toBe('Chủ email');
    expect(await prisma.userProfile.count({ where: { id: account.id } })).toBe(1);
    if (squatterCode !== ownerCode) await verify(email, squatterCode).expect(400);
    await verify(email, ownerCode).expect(200);
    await login(email, 'Squatter-pass1').expect(401);
    await login(email, OTHER).expect(200);
  });

  it('không đăng ký được khi chưa cấu hình dịch vụ email và không tạo tài khoản', async () => {
    const email = emails('nomail');

    mailer.configured = false;
    await register(email).expect(503);
    mailer.configured = true;
    expect(await prisma.account.count({ where: { email } })).toBe(0);
  });

  it('quên mật khẩu bị từ chối cho tài khoản chưa xác minh', async () => {
    const email = emails('forgot');

    await register(email).expect(201);
    const response = await http().post('/auth/forgot-password').send({ email }).expect(400);

    expect(JSON.stringify(response.body)).toContain('chưa xác minh email');
    expect(inbox.filter(({ purpose }) => purpose !== 'VERIFY')).toHaveLength(0);
  });
});
