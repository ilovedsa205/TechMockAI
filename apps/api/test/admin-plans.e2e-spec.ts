import { randomUUID } from 'node:crypto';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const runId = randomUUID().slice(0, 8);
const password = 'Plan-test-Passw0rd';

describe('Service plans: publication, snapshots and safe deletion', () => {
  let app: INestApplication;
  let db: PrismaService;
  let adminId: string;
  let userId: string;
  let adminToken: string;
  let userToken: string;

  function data(suffix: string) {
    return {
      code: `PLAN_${runId}_${suffix}`, name: `Plan ${suffix}`, benefits: 'Test benefits',
      publishedPrice: '123.45', currencyCode: 'VND', sessionLimit: 0,
      hintLimit: null, durationDays: null, isPublic: false, isDefault: false, isActive: true,
    };
  }

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    db = app.get(PrismaService);
    const passwordHash = await hashPassword(password);
    const admin = await db.account.create({ data: {
      email: `plans-admin-${runId}@example.com`, passwordHash, role: 'ADMIN',
      adminProfile: { create: { fullName: 'Plan test admin' } },
    } });
    adminId = admin.id;
    const user = await db.account.create({ data: {
      email: `plans-user-${runId}@example.com`, passwordHash, role: 'USER',
      userProfile: { create: { fullName: 'Plan test user' } },
    } });
    userId = user.id;
    const adminLogin = await request(app.getHttpServer()).post('/auth/login').send({ email: admin.email, password }).expect(200);
    const userLogin = await request(app.getHttpServer()).post('/auth/login').send({ email: user.email, password }).expect(200);
    adminToken = adminLogin.body.accessToken;
    userToken = userLogin.body.accessToken;
  });

  afterAll(async () => {
    if (db && adminId && userId) {
      await db.userEntitlement.deleteMany({ where: { userProfileId: userId } });
      await db.servicePlan.deleteMany({ where: { adminId } });
      await db.authSession.deleteMany({ where: { accountId: { in: [adminId, userId] } } });
      await db.userProfile.deleteMany({ where: { id: userId } });
      await db.adminProfile.deleteMany({ where: { id: adminId } });
      await db.account.deleteMany({ where: { id: { in: [adminId, userId] } } });
    }
    await app?.close();
  });

  it('requires ADMIN and rejects invalid price, limits and inactive defaults', async () => {
    await request(app.getHttpServer()).get('/admin/plans').expect(401);
    await request(app.getHttpServer()).post('/admin/plans').set('Authorization', `Bearer ${userToken}`).send(data('denied')).expect(403);
    for (const invalid of [
      { publishedPrice: '-1' }, { publishedPrice: '1.234' }, { sessionLimit: -1 },
      { hintLimit: 0.5 }, { durationDays: 0 }, { isDefault: true, isActive: false }, { adminId: userId },
    ]) {
      await request(app.getHttpServer()).post('/admin/plans').set('Authorization', `Bearer ${adminToken}`)
        .send({ ...data('invalid'), ...invalid }).expect(400);
    }
  });

  it('distinguishes unlimited from zero, and only publishes active public plans', async () => {
    const payload = data('visibility');
    const created = await request(app.getHttpServer()).post('/admin/plans').set('Authorization', `Bearer ${adminToken}`).send(payload).expect(201);
    const id: string = created.body.id;
    expect(created.body).toMatchObject({ publishedPrice: '123.45', sessionLimit: 0, hintLimit: null });
    let publicPlans = await request(app.getHttpServer()).get('/public/plans').expect(200);
    expect(publicPlans.body.some((row: { id: string }) => row.id === id)).toBe(false);
    await request(app.getHttpServer()).put(`/admin/plans/${id}`).set('Authorization', `Bearer ${adminToken}`).send({ ...payload, isPublic: true }).expect(200);
    publicPlans = await request(app.getHttpServer()).get('/public/plans').expect(200);
    expect(publicPlans.body.some((row: { id: string }) => row.id === id)).toBe(true);
    await request(app.getHttpServer()).put(`/admin/plans/${id}`).set('Authorization', `Bearer ${adminToken}`).send({ ...payload, isPublic: true, isActive: false }).expect(200);
    publicPlans = await request(app.getHttpServer()).get('/public/plans').expect(200);
    expect(publicPlans.body.some((row: { id: string }) => row.id === id)).toBe(false);
  });

  it('preserves granted limits and refuses deleting an issued plan', async () => {
    const payload = data('snapshot');
    const created = await request(app.getHttpServer()).post('/admin/plans').set('Authorization', `Bearer ${adminToken}`).send(payload).expect(201);
    const id: string = created.body.id;
    const entitlement = await db.userEntitlement.create({ data: {
      userProfileId: userId, servicePlanId: id, startsAt: new Date(), sessionLimit: 0, hintLimit: null,
    } });
    await request(app.getHttpServer()).put(`/admin/plans/${id}`).set('Authorization', `Bearer ${adminToken}`)
      .send({ ...payload, sessionLimit: 50, hintLimit: 10, durationDays: 30, isActive: false }).expect(200);
    const snapshot = await db.userEntitlement.findUniqueOrThrow({ where: { id: entitlement.id } });
    expect(snapshot).toMatchObject({ sessionLimit: 0, hintLimit: null, endsAt: null });
    await request(app.getHttpServer()).delete(`/admin/plans/${id}`).set('Authorization', `Bearer ${adminToken}`).expect(409);
    expect(await db.servicePlan.count({ where: { id } })).toBe(1);
  });

  it('rolls back default switching if the new plan cannot be saved', async () => {
    const payload = data('duplicate');
    await request(app.getHttpServer()).post('/admin/plans').set('Authorization', `Bearer ${adminToken}`).send(payload).expect(201);
    const before = await db.servicePlan.findFirst({ where: { isDefault: true } });
    // Duplicate code fails after clearing the old default inside the transaction.
    await request(app.getHttpServer()).post('/admin/plans').set('Authorization', `Bearer ${adminToken}`)
      .send({ ...payload, isDefault: true, confirmReplaceDefault: true }).expect(409);
    const after = await db.servicePlan.findFirst({ where: { isDefault: true } });
    expect(after?.id).toBe(before?.id);
  });

  it('asks for confirmation before taking the default flag, and keeps the code of a granted plan', async () => {
    const asAdmin = (req: request.Test) => req.set('Authorization', `Bearer ${adminToken}`);
    const before = await db.servicePlan.findFirstOrThrow({ where: { isDefault: true } });
    const payload = data('newdefault');
    const created = await asAdmin(request(app.getHttpServer()).post('/admin/plans')).send(payload).expect(201);

    const refused = await asAdmin(request(app.getHttpServer()).put(`/admin/plans/${created.body.id}`)).send({ ...payload, isDefault: true }).expect(409);
    expect(refused.body.message).toContain('xác nhận thay thế');
    expect((await db.servicePlan.findFirstOrThrow({ where: { isDefault: true } })).id).toBe(before.id);

    await asAdmin(request(app.getHttpServer()).put(`/admin/plans/${created.body.id}`)).send({ ...payload, isDefault: true, confirmReplaceDefault: true }).expect(200);
    expect((await db.servicePlan.findFirstOrThrow({ where: { isDefault: true } })).id).toBe(created.body.id);
    // Put the previous default back directly (a PUT would also move the plan to this test's admin) so the dev database keeps its plan.
    await db.servicePlan.update({ where: { id: created.body.id }, data: { isDefault: false } });
    await db.servicePlan.update({ where: { id: before.id }, data: { isDefault: true } });

    await db.userEntitlement.create({ data: { userProfileId: userId, servicePlanId: created.body.id, startsAt: new Date(), sessionLimit: 1, hintLimit: 1 } });
    const renamed = await asAdmin(request(app.getHttpServer()).put(`/admin/plans/${created.body.id}`)).send({ ...payload, code: `${payload.code}-renamed` }).expect(409);
    expect(renamed.body.message).toContain('không thể đổi mã');
  });

  it('deletes an unused non-default plan and reports a missing record', async () => {
    const created = await request(app.getHttpServer()).post('/admin/plans').set('Authorization', `Bearer ${adminToken}`).send(data('delete')).expect(201);
    await request(app.getHttpServer()).delete(`/admin/plans/${created.body.id}`).set('Authorization', `Bearer ${adminToken}`).expect(204);
    await request(app.getHttpServer()).get(`/admin/plans/${created.body.id}`).set('Authorization', `Bearer ${adminToken}`).expect(404);
  });
});
