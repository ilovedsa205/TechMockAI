import { randomUUID } from 'node:crypto';
import { Test } from '@nestjs/testing';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { GoogleService } from '../src/auth/google.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { hashPassword } from '../src/auth/password.js';

const id = randomUUID();
const email = `google-${id}@example.com`;
let identity = { sub: id, email, name: 'Google Test' };
let app: INestApplication;
let prisma: PrismaService;
const dto = { code: 'auth-code', codeVerifier: 'v'.repeat(43), nonce: 'n'.repeat(43) };

beforeAll(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(GoogleService).useValue({ verify: async () => identity }).compile();
  app = module.createNestApplication();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  await app.init(); prisma = app.get(PrismaService);
});
afterAll(async () => {
  const accounts = await prisma.account.findMany({ where: { email: { endsWith: `${id}@example.com` } }, select: { id: true } });
  const ids = accounts.map(x => x.id);
  await prisma.passwordReset.deleteMany({ where: { accountId: { in: ids } } });
  await prisma.authSession.deleteMany({ where: { accountId: { in: ids } } });
  await prisma.userEntitlement.deleteMany({ where: { userProfileId: { in: ids } } });
  await prisma.userProfile.deleteMany({ where: { id: { in: ids } } });
  await prisma.account.deleteMany({ where: { id: { in: ids } } });
  await app.close();
});
const http = () => request(app.getHttpServer());

it('refuses Google sign-in for an e-mail that is not registered, creates it only through Google register, then signs in', async () => {
  await request(app.getHttpServer()).post('/auth/google/login').send(dto).expect(404);
  expect(await prisma.account.count({ where: { email } })).toBe(0);

  const first = await request(app.getHttpServer()).post('/auth/google/register').send(dto).expect(200);
  const second = await request(app.getHttpServer()).post('/auth/google/login').send(dto).expect(200);
  expect(second.body.user.id).toBe(first.body.user.id);
  const account = await prisma.account.findUniqueOrThrow({ where: { email } });
  expect(account.passwordHash).toBeNull(); expect(account.role).toBe('USER');
  await request(app.getHttpServer()).get('/auth/me').set('Authorization', `Bearer ${first.body.accessToken}`).expect(200);
  await prisma.account.update({ where: { id: account.id }, data: { status: 'LOCKED' } });
  await request(app.getHttpServer()).post('/auth/google/login').send(dto).expect(403);
  await request(app.getHttpServer()).post('/auth/google/register').send(dto).expect(403);
});
it('signs a registered account with a verified e-mail in through Google at once, links it and keeps its password', async () => {
  const localEmail = `local-${id}@example.com`;
  const password = 'Passw0rd-local1';
  identity = { sub: `other-${id}`, email: localEmail, name: 'Collision' };
  const account = await prisma.account.create({ data: {
    email: localEmail, passwordHash: await hashPassword(password), userProfile: { create: { fullName: 'Local' } },
  } });
  const first = await http().post('/auth/google/login').send(dto).expect(200);
  expect(first.body.user.id).toBe(account.id);
  const linked = await prisma.account.findUniqueOrThrow({ where: { id: account.id } });
  expect(linked.googleSub).toBe(identity.sub);
  expect(linked.passwordHash).not.toBeNull();
  await http().post('/auth/login').send({ email: localEmail, password }).expect(200);
  await http().post('/auth/google/login').send(dto).expect(200);

  // Another Google account with the same e-mail cannot take over a linked account.
  const sub = identity.sub;
  identity.sub = `${sub}-different`;
  await http().post('/auth/google/login').send(dto).expect(409);
  identity.sub = sub;

  // Explicit linking still works for a signed-in user: same e-mail only, and idempotent.
  await http().post('/auth/google/link').send(dto).expect(401);
  const session = await http().post('/auth/login').send({ email: localEmail, password }).expect(200);
  const link = () => http().post('/auth/google/link').set('Authorization', `Bearer ${session.body.accessToken as string}`).send(dto);
  identity.email = email;
  await link().expect(409);
  identity.email = localEmail;
  await link().expect(204);
  const profile = await http().get('/profile').set('Authorization', `Bearer ${first.body.accessToken as string}`).expect(200);
  expect(profile.body.account).toMatchObject({ email: localEmail, googleLinked: true });
  expect(profile.body.account).not.toHaveProperty('googleSub');
  identity.sub += '-different';
  await link().expect(409);
});
it('does not link a locked registered account through Google login', async () => {
  const lockedEmail = `locked-${id}@example.com`;
  identity = { sub: `locked-sub-${id}`, email: lockedEmail, name: 'Locked' };
  const locked = await prisma.account.create({ data: {
    email: lockedEmail, passwordHash: await hashPassword('Passw0rd-lock1'), status: 'LOCKED', userProfile: { create: { fullName: 'Locked' } },
  } });
  await http().post('/auth/google/login').send(dto).expect(403);
  expect((await prisma.account.findUniqueOrThrow({ where: { id: locked.id } })).googleSub).toBeNull();
});
it('lets the Google-verified owner of an e-mail set a new password without any e-mail being sent', async () => {
  const owner = `reset-${id}@example.com`;
  const oldPassword = 'Passw0rd-old11';
  const newPassword = 'Passw0rd-new22';
  const account = await prisma.account.create({ data: {
    email: owner, passwordHash: await hashPassword(oldPassword), userProfile: { create: { fullName: 'Reset Owner' } },
  } });
  const session = await http().post('/auth/login').send({ email: owner, password: oldPassword }).expect(200);

  identity = { sub: `unknown-${id}`, email: `nobody-${id}@example.com`, name: 'Nobody' };
  await http().post('/auth/google/reset').send(dto).expect(404);

  identity = { sub: `reset-sub-${id}`, email: owner, name: 'Reset Owner' };
  const issued = await http().post('/auth/google/reset').send(dto).expect(200);
  expect(typeof issued.body.token).toBe('string');
  await http().post('/auth/reset-password').send({ token: issued.body.token, password: newPassword, confirmPassword: newPassword }).expect(200);
  await http().post('/auth/reset-password').send({ token: issued.body.token, password: newPassword, confirmPassword: newPassword }).expect(400);
  await http().post('/auth/login').send({ email: owner, password: oldPassword }).expect(401);
  await http().post('/auth/login').send({ email: owner, password: newPassword }).expect(200);
  await http().get('/auth/me').set('Authorization', `Bearer ${session.body.accessToken as string}`).expect(401);

  await prisma.account.update({ where: { id: account.id }, data: { googleSub: `linked-${id}` } });
  await http().post('/auth/google/reset').send(dto).expect(403);
  await prisma.account.update({ where: { id: account.id }, data: { googleSub: identity.sub, status: 'LOCKED' } });
  await http().post('/auth/google/reset').send(dto).expect(403);
});
it('lets only Google register take over a never-verified self-registration; sign-in and password reset refuse it', async () => {
  const pendingEmail = `pending-${id}@example.com`;
  identity = { sub: `pending-sub-${id}`, email: pendingEmail, name: 'Pending Owner' };
  const pending = await prisma.account.create({ data: {
    email: pendingEmail, passwordHash: await hashPassword('Squatter-pass1'), emailVerifiedAt: null,
    userProfile: { create: { fullName: 'Squatter' } },
  } });

  await http().post('/auth/login').send({ email: pendingEmail, password: 'Squatter-pass1' }).expect(403);

  // An unconfirmed registration is not an account yet: no other door opens it.
  const login = await http().post('/auth/google/login').send(dto).expect(403);
  expect(login.body.code).toBe('EMAIL_NOT_VERIFIED');
  const reset = await http().post('/auth/google/reset').send(dto).expect(403);
  expect(reset.body.code).toBe('EMAIL_NOT_VERIFIED');
  const untouched = await prisma.account.findUniqueOrThrow({ where: { id: pending.id } });
  expect(untouched.googleSub).toBeNull();
  expect(untouched.passwordHash).not.toBeNull();
  expect(untouched.emailVerifiedAt).toBeNull();

  // The register page finishes it: Google proved the address, so the unconfirmed password is dropped.
  const result = await http().post('/auth/google/register').send(dto).expect(200);
  expect(result.body.user.id).toBe(pending.id);
  const after = await prisma.account.findUniqueOrThrow({ where: { id: pending.id } });
  expect(after.googleSub).toBe(identity.sub);
  expect(after.passwordHash).toBeNull();
  expect(after.emailVerifiedAt).not.toBeNull();
  await http().post('/auth/login').send({ email: pendingEmail, password: 'Squatter-pass1' }).expect(401);
});
