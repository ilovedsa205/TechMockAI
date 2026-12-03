import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Entitlement grant (UC29 flow 3c) and the user list summary (UC20)', () => {
  let app: INestApplication<App>;
  let db: PrismaService;
  let adminToken: string;
  let userToken: string;
  let adminId: string;
  let userId: string;
  let planId: string;
  const run = randomUUID();
  const accounts: string[] = [];
  const password = 'Entitle-Passw0rd!';
  const http = () => request(app.getHttpServer());
  const day = 86_400_000;

  async function account(role: 'ADMIN' | 'USER') {
    const email = `ent-${role.toLowerCase()}-${run}@example.com`;
    const created = await db.account.create({
      data: {
        email,
        passwordHash: await hashPassword(password),
        role,
        ...(role === 'ADMIN' ? { adminProfile: { create: { fullName: 'Ent admin' } } } : { userProfile: { create: { fullName: 'Ent user' } } }),
      },
    });
    const login = await http().post('/auth/login').send({ email, password }).expect(200);

    accounts.push(created.id);

    return { id: created.id, token: login.body.accessToken as string };
  }

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    db = app.get(PrismaService);

    const admin = await account('ADMIN');
    const user = await account('USER');

    adminId = admin.id;
    adminToken = admin.token;
    userId = user.id;
    userToken = user.token;
    planId = (
      await db.servicePlan.create({
        data: { code: `ENT_${run.slice(0, 8)}`, name: 'Gói cấp tay', publishedPrice: '0', currencyCode: 'VND', benefits: 'Kiểm thử', sessionLimit: 3, hintLimit: 2, durationDays: 30, adminId },
      })
    ).id;
  });

  afterAll(async () => {
    if (db) {
      await db.userEntitlement.deleteMany({ where: { userProfileId: userId } });
      await db.servicePlan.deleteMany({ where: { id: planId } });
      await db.authSession.deleteMany({ where: { accountId: { in: accounts } } });
      await db.userProfile.deleteMany({ where: { id: userId } });
      await db.adminProfile.deleteMany({ where: { id: adminId } });
      await db.account.deleteMany({ where: { id: { in: accounts } } });
    }

    await app?.close();
  });

  const grant = (token: string, plan = planId) =>
    http().post(`/admin/users/${userId}/entitlements`).auth(token, { type: 'bearer' }).send({ planId: plan });

  it('is admin-only', async () => {
    await http().post(`/admin/users/${userId}/entitlements`).send({ planId }).expect(401);
    await grant(userToken).expect(403);
  });

  it('grants from now with a snapshot of the plan limits and records the granting admin', async () => {
    // Previous period expired yesterday, so nothing usable remains.
    await db.userEntitlement.create({
      data: { userProfileId: userId, servicePlanId: planId, startsAt: new Date(Date.now() - 3 * day), endsAt: new Date(Date.now() - day), sessionLimit: 1, hintLimit: 1 },
    });

    const granted = await grant(adminToken).expect(201);

    expect(granted.body).toMatchObject({ sessionLimit: 3, hintLimit: 2, planName: 'Gói cấp tay' });

    const row = await db.userEntitlement.findUniqueOrThrow({ where: { id: granted.body.id } });

    expect(row.grantedById).toBe(adminId);
    expect(row.endsAt!.getTime() - row.startsAt.getTime()).toBe(30 * day);
  });

  it('refuses a second grant while a usable period remains, and an inactive plan', async () => {
    const refused = await grant(adminToken).expect(409);

    expect(JSON.stringify(refused.body.message)).toContain('còn kỳ quyền dùng được');
    expect(await db.userEntitlement.count({ where: { userProfileId: userId } })).toBe(2);

    await db.servicePlan.update({ where: { id: planId }, data: { isActive: false } });
    await grant(adminToken).expect(409);
  });

  it('shows the latest plan, expiry and usage in the user list', async () => {
    const list = await http().get(`/admin/users?q=${encodeURIComponent(`ent-user-${run}`)}`).auth(adminToken, { type: 'bearer' }).expect(200);
    const item = list.body.items.find((row: { id: string }) => row.id === userId);

    expect(item.entitlement).toMatchObject({ planName: 'Gói cấp tay', sessionLimit: 3, used: 0 });
    expect(item.createdAt).toBeDefined();
  });
});
