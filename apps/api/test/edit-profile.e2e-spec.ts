import { randomUUID } from 'node:crypto';

import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const PASSWORD = 'Passw0rd-edit1';

describe('Sửa thông tin cá nhân của người dùng và quản trị viên (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const runId = randomUUID().slice(0, 8);
  const userEmail = `edit-user-${runId}@example.com`;
  const adminEmail = `edit-admin-${runId}@example.com`;
  const ids: string[] = [];
  let userToken = '';
  let adminToken = '';
  const http = () => request(app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);

    const hash = await hashPassword(PASSWORD);
    const user = await prisma.account.create({ data: { email: userEmail, passwordHash: hash, role: 'USER', userProfile: { create: { fullName: 'Edit User' } } } });
    const admin = await prisma.account.create({ data: { email: adminEmail, passwordHash: hash, role: 'ADMIN', adminProfile: { create: { fullName: 'Edit Admin' } } } });

    ids.push(user.id, admin.id);
    userToken = (await http().post('/auth/login').send({ email: userEmail, password: PASSWORD }).expect(200)).body.accessToken as string;
    adminToken = (await http().post('/auth/login').send({ email: adminEmail, password: PASSWORD }).expect(200)).body.accessToken as string;
  });

  afterAll(async () => {
    await prisma.authSession.deleteMany({ where: { accountId: { in: ids } } });
    await prisma.userProfile.deleteMany({ where: { id: { in: ids } } });
    await prisma.adminProfile.deleteMany({ where: { id: { in: ids } } });
    await prisma.account.deleteMany({ where: { id: { in: ids } } });
    await app.close();
  });

  it('người dùng sửa được họ tên, số điện thoại và kỹ năng, và tên mới hiện ở /auth/me', async () => {
    const updated = await http().patch('/profile').set(as(userToken))
      .send({ fullName: '  Người Dùng Mới ', phone: '0901 234 567', skills: 'TypeScript, SQL' }).expect(200);

    expect(updated.body).toMatchObject({ fullName: 'Người Dùng Mới', phone: '0901 234 567', skills: 'TypeScript, SQL' });
    const me = await http().get('/auth/me').set(as(userToken)).expect(200);
    expect(me.body.fullName).toBe('Người Dùng Mới');
    await http().patch('/profile').set(as(userToken)).send({ fullName: '   ' }).expect(400);
    await http().patch('/profile').set(as(userToken)).send({ phone: 'abc' }).expect(400);
  });

  it('quản trị viên xem và sửa được hồ sơ của chính mình, tên mới hiện ở /auth/me', async () => {
    const before = await http().get('/admin/profile').set(as(adminToken)).expect(200);
    expect(before.body).toMatchObject({ fullName: 'Edit Admin', account: { email: adminEmail } });

    const updated = await http().patch('/admin/profile').set(as(adminToken)).send({ fullName: '  Quản Trị Mới ' }).expect(200);
    expect(updated.body.fullName).toBe('Quản Trị Mới');
    const me = await http().get('/auth/me').set(as(adminToken)).expect(200);
    expect(me.body.fullName).toBe('Quản Trị Mới');
    await http().patch('/admin/profile').set(as(adminToken)).send({ fullName: '' }).expect(400);
  });

  it('chỉ sửa được họ tên: email, vai trò, trạng thái, mật khẩu bị từ chối', async () => {
    for (const extra of [{ email: 'x@example.com' }, { role: 'ADMIN' }, { status: 'LOCKED' }, { passwordHash: 'x' }, { id: ids[0] }]) {
      await http().patch('/admin/profile').set(as(adminToken)).send({ fullName: 'Tên', ...extra }).expect(400);
      await http().patch('/profile').set(as(userToken)).send({ fullName: 'Tên', ...extra }).expect(400);
    }
    expect((await prisma.account.findUniqueOrThrow({ where: { id: ids[1]! } })).role).toBe('ADMIN');
  });

  it('mỗi vai trò chỉ dùng được hồ sơ của mình', async () => {
    await http().get('/admin/profile').set(as(userToken)).expect(403);
    await http().patch('/admin/profile').set(as(userToken)).send({ fullName: 'Hack' }).expect(403);
    await http().get('/profile').set(as(adminToken)).expect(403);
    await http().get('/admin/profile').expect(401);
  });

  it('quản trị viên không có quyền xem, đặt hay đặt lại mật khẩu của người dùng', async () => {
    const list = await http().get('/admin/users').query({ q: userEmail }).set(as(adminToken)).expect(200);
    const text = JSON.stringify(list.body);

    expect(text).toContain(userEmail);
    expect(text.toLowerCase()).not.toMatch(/password|mat_khau|argon2|googlesub/);
    const target = ids[0]!;

    for (const [method, path] of [
      ['patch', `/admin/users/${target}/password`],
      ['put', `/admin/users/${target}/password`],
      ['post', `/admin/users/${target}/password`],
      ['post', `/admin/users/${target}/reset-password`],
      ['post', `/admin/users/${target}/change-password`],
      ['get', `/admin/users/${target}`],
    ] as const) {
      const response = await http()[method](path).set(as(adminToken)).send({ password: 'Hacked-pass1', confirmPassword: 'Hacked-pass1' });

      expect(response.status, `${method} ${path}`).toBe(404);
    }
    // The change-password endpoint only ever acts on the caller's own account, whatever the body says.
    await http().post('/auth/change-password').set(as(adminToken))
      .send({ currentPassword: PASSWORD, password: 'Hacked-pass1', confirmPassword: 'Hacked-pass1', accountId: target }).expect(400);
    await http().post('/auth/login').send({ email: userEmail, password: PASSWORD }).expect(200);
  });
});
