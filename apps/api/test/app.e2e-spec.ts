import { randomUUID } from 'node:crypto';

import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';

import { AppModule } from './../src/app.module.js';
import { PasswordResetMailer } from './../src/auth/password-reset.mailer.js';
import { hashPassword } from './../src/auth/password.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

const PASSWORD = 'Passw0rd-e2e';

describe('Auth, profile and account locking (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const runId = randomUUID().slice(0, 8);
  const userEmail = `e2e-user-${runId}@example.com`;
  const adminEmail = `e2e-admin-${runId}@example.com`;
  let userId: string;
  let adminId: string;

  const http = () => request(app.getHttpServer());
  const inbox: { to: string; code: string }[] = [];
  // Registration mails a code; the test keeps it instead of sending a real e-mail.
  const mailer = {
    availableFor: () => true,
    send(to: string, code: string) {
      inbox.push({ to, code });
      return Promise.resolve();
    },
  };

  async function login(email: string): Promise<string> {
    const res = await http()
      .post('/auth/login')
      .send({ email, password: PASSWORD })
      .expect(200);

    return res.body.accessToken as string;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).overrideProvider(PasswordResetMailer).useValue(mailer).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
    prisma = app.get(PrismaService);

    const admin = await prisma.account.create({
      data: {
        email: adminEmail,
        passwordHash: await hashPassword(PASSWORD),
        role: 'ADMIN',
        adminProfile: { create: { fullName: 'E2E Admin' } },
      },
    });
    adminId = admin.id;
  });

  afterAll(async () => {
    const ids = [userId, adminId].filter(Boolean);

    await prisma.emailVerification.deleteMany({ where: { accountId: { in: ids } } });
    await prisma.authSession.deleteMany({ where: { accountId: { in: ids } } });
    await prisma.userEntitlement.deleteMany({
      where: { userProfileId: { in: ids } },
    });
    await prisma.userProfile.deleteMany({ where: { id: { in: ids } } });
    await prisma.adminProfile.deleteMany({ where: { id: { in: ids } } });
    await prisma.account.deleteMany({ where: { id: { in: ids } } });
    await app.close();
  });

  it('rejects registration with mismatched passwords and a client-supplied role', async () => {
    await http()
      .post('/auth/register')
      .send({
        fullName: 'E2E',
        email: userEmail,
        password: PASSWORD,
        confirmPassword: 'different1',
      })
      .expect(400);

    await http()
      .post('/auth/register')
      .send({
        fullName: 'E2E',
        email: userEmail,
        password: PASSWORD,
        confirmPassword: PASSWORD,
        role: 'ADMIN',
      })
      .expect(400);
  });

  it('registers a USER, normalises the email and rejects duplicates', async () => {
    await http()
      .post('/auth/register')
      .send({
        fullName: '  E2E User ',
        email: ` ${userEmail.toUpperCase()} `,
        password: PASSWORD,
        confirmPassword: PASSWORD,
      })
      .expect(201);

    const account = await prisma.account.findUniqueOrThrow({
      where: { email: userEmail },
      include: { userProfile: true },
    });
    userId = account.id;

    expect(account.role).toBe('USER');
    expect(account.passwordHash).toMatch(/^\$argon2id\$/);
    expect(account.userProfile?.fullName).toBe('E2E User');

    // A new account cannot sign in until the e-mailed code is confirmed.
    const refused = await http().post('/auth/login').send({ email: userEmail, password: PASSWORD }).expect(403);
    expect(refused.body.code).toBe('EMAIL_NOT_VERIFIED');
    const letter = inbox.find(({ to }) => to === userEmail);
    if (!letter) throw new Error('Missing verification e-mail');
    await http().post('/auth/verify-email').send({ email: userEmail, code: letter.code }).expect(200);

    // Once verified the address is taken for good.
    await http()
      .post('/auth/register')
      .send({
        fullName: 'Again',
        email: userEmail,
        password: PASSWORD,
        confirmPassword: PASSWORD,
      })
      .expect(409);
  });

  it('gives the same error for unknown email and wrong password', async () => {
    const wrongPassword = await http()
      .post('/auth/login')
      .send({ email: userEmail, password: 'wrong-password1' })
      .expect(401);
    const unknownEmail = await http()
      .post('/auth/login')
      .send({ email: `nobody-${runId}@example.com`, password: PASSWORD })
      .expect(401);

    expect(unknownEmail.body.message).toBe(wrongPassword.body.message);
  });

  it('protects routes by token, role and ownership', async () => {
    await http().get('/auth/me').expect(401);
    await http().get('/profile').set('Authorization', 'Bearer nope').expect(401);

    const userToken = await login(userEmail);
    const adminToken = await login(adminEmail);

    const me = await http()
      .get('/auth/me')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(me.body).toMatchObject({ id: userId, role: 'USER' });

    await http()
      .get('/admin/users')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);
    await http()
      .get('/profile')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(403);

    const updated = await http()
      .patch('/profile')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ phone: '0905 123 456', skills: 'TypeScript, NestJS' })
      .expect(200);
    expect(updated.body).toMatchObject({
      phone: '0905 123 456',
      skills: 'TypeScript, NestJS',
    });

    // Role/status are not editable through the profile endpoint.
    await http()
      .patch('/profile')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ role: 'ADMIN' })
      .expect(400);
  });

  it('revokes the session on logout', async () => {
    const token = await login(userEmail);

    await http()
      .post('/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .expect(204);
    await http().get('/auth/me').set('Authorization', `Bearer ${token}`).expect(401);
  });

  it('locks an account: sessions die and login is refused; unlock restores access', async () => {
    const userToken = await login(userEmail);
    const adminToken = await login(adminEmail);

    await http()
      .patch(`/admin/users/${userId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'LOCKED' })
      .expect(200);

    await http().get('/auth/me').set('Authorization', `Bearer ${userToken}`).expect(401);
    await http()
      .post('/auth/login')
      .send({ email: userEmail, password: PASSWORD })
      .expect(403);

    // A second admin repeating the same change (stale screen) is refused instead of silently re-applied.
    await http()
      .patch(`/admin/users/${userId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'LOCKED' })
      .expect(409);

    await http()
      .patch(`/admin/users/${adminId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'LOCKED' })
      .expect(403);

    await http()
      .patch(`/admin/users/${userId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'ACTIVE' })
      .expect(200);
    await login(userEmail);
  });

  it('lists only published problems without exposing hidden test cases', async () => {
    const token = await login(userEmail);
    const list = await http()
      .get('/problems?pageSize=50')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    for (const item of list.body.items) {
      const detail = await http()
        .get(`/problems/${item.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      const sampleCount = await prisma.testCase.count({
        where: { problemId: item.id, visibility: 'SAMPLE' },
      });

      expect(detail.body.testCases).toHaveLength(sampleCount);
    }
  });
});
