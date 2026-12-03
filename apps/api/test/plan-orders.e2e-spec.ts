import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Mua gói bằng QR (UC33) và danh sách đơn của quản trị viên (UC34)', () => {
  let app: INestApplication<App>;
  let db: PrismaService;
  let adminId: string;
  let adminToken: string;
  let buyerId: string;
  let buyerToken: string;
  let otherToken: string;
  let otherId: string;
  let paidPlanId: string;
  let secondPlanId: string;
  let thirdPlanId: string;
  let freePlanId: string;
  let hiddenPlanId: string;
  const run = randomUUID();
  const accounts: string[] = [];
  const plans: string[] = [];
  const password = 'Orders-Passw0rd!';
  const http = () => request(app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });
  const day = 86_400_000;

  async function account(label: string, role: 'ADMIN' | 'USER') {
    const email = `ord-${label}-${run}@example.com`;
    const created = await db.account.create({
      data: {
        email,
        passwordHash: await hashPassword(password),
        role,
        ...(role === 'ADMIN' ? { adminProfile: { create: { fullName: 'Orders admin' } } } : { userProfile: { create: { fullName: `Orders ${label}` } } }),
      },
    });
    const login = await http().post('/auth/login').send({ email, password }).expect(200);

    accounts.push(created.id);

    return { id: created.id, token: login.body.accessToken as string };
  }

  async function plan(code: string, data: { price: string; isPublic?: boolean }) {
    const created = await db.servicePlan.create({
      data: {
        code: `${code}_${run.slice(0, 8)}`,
        name: `Gói ${code}`,
        publishedPrice: data.price,
        currencyCode: 'VND',
        benefits: 'Kiểm thử',
        sessionLimit: 20,
        hintLimit: 5,
        durationDays: 30,
        isPublic: data.isPublic ?? true,
        adminId,
      },
    });

    plans.push(created.id);

    return created.id;
  }

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    db = app.get(PrismaService);

    const admin = await account('admin', 'ADMIN');
    const buyer = await account('buyer', 'USER');
    const other = await account('other', 'USER');

    adminId = admin.id;
    adminToken = admin.token;
    buyerId = buyer.id;
    buyerToken = buyer.token;
    otherToken = other.token;
    otherId = other.id;
    paidPlanId = await plan('PRO', { price: '99000' });
    secondPlanId = await plan('PLUS', { price: '149000' });
    thirdPlanId = await plan('MAX', { price: '199000' });
    freePlanId = (await db.servicePlan.findFirstOrThrow({ where: { isDefault: true }, select: { id: true } })).id;
    hiddenPlanId = await plan('HIDDEN', { price: '50000', isPublic: false });
  });

  afterAll(async () => {
    if (db) {
      await db.paymentTransaction.deleteMany({ where: { order: { userProfileId: { in: accounts } } } });
      await db.planOrder.deleteMany({ where: { userProfileId: { in: accounts } } });
      await db.userEntitlement.deleteMany({ where: { userProfileId: { in: accounts } } });
      await db.servicePlan.deleteMany({ where: { id: { in: plans } } });
      await db.authSession.deleteMany({ where: { accountId: { in: accounts } } });
      await db.userProfile.deleteMany({ where: { id: { in: accounts } } });
      await db.adminProfile.deleteMany({ where: { id: adminId } });
      await db.account.deleteMany({ where: { id: { in: accounts } } });
    }

    await app?.close();
  });

  const create = (token: string, planId: string) => http().post('/orders').set(as(token)).send({ planId });
  const startPayment = (token: string, orderId: string) => http().post(`/orders/${orderId}/payments`).set(as(token));
  const cancel = (token: string, orderId: string) => http().post(`/orders/${orderId}/cancel`).set(as(token));
  const order = (token: string, orderId: string) => http().get(`/orders/${orderId}`).set(as(token));
  // The bank app is public: no token.
  const bankApp = (paymentId: string, decision: 'APPROVE' | 'DECLINE') => http().post(`/payments/qr/${paymentId}/confirm`).send({ decision });

  /** Create an order for `planId` and show its QR. */
  async function openQr(planId: string, token = buyerToken) {
    const created = (await create(token, planId).expect(201)).body;
    const shown = (await startPayment(token, created.id).expect(200)).body;

    return { orderId: created.id as string, paymentId: shown.openPayment.id as string, shown };
  }

  it('chỉ người dùng đã đăng nhập mới mua được; quản trị viên không mua gói', async () => {
    await http().post('/orders').send({ planId: paidPlanId }).expect(401);
    await create(adminToken, paidPlanId).expect(403);
    await http().get('/orders').expect(401);
    await http().post(`/orders/${randomUUID()}/payments`).expect(401);
  });

  it('chỉ bán gói đang bật, công khai, không phải gói mặc định và có giá', async () => {
    await create(buyerToken, freePlanId).expect(409);
    await create(buyerToken, hiddenPlanId).expect(409);
    await create(buyerToken, randomUUID()).expect(409);
    await http().post('/orders').set(as(buyerToken)).send({ planId: 'khong-phai-uuid' }).expect(400);
    await http().post('/orders').set(as(buyerToken)).send({ planId: paidPlanId, price: 1 }).expect(400);
  });

  it('tạo đơn chờ thanh toán với giá chụp lại; đơn mới thay thế đơn chờ cũ và hủy mã QR của nó', async () => {
    const { orderId: firstId, paymentId } = await openQr(paidPlanId);
    const first = (await order(buyerToken, firstId).expect(200)).body;

    expect(first).toMatchObject({ status: 'PENDING', currencyCode: 'VND', invoiceNumber: null, servicePlan: { id: paidPlanId } });
    expect(Number(first.amount)).toBe(99000);

    const second = (await create(buyerToken, secondPlanId).expect(201)).body;

    expect(Number(second.amount)).toBe(149000);
    expect((await order(buyerToken, firstId).expect(200)).body).toMatchObject({ status: 'CANCELLED', openPayment: null });
    expect(await db.paymentTransaction.findUniqueOrThrow({ where: { id: paymentId } })).toMatchObject({ status: 'FAILED' });
    expect(await db.planOrder.count({ where: { userProfileId: buyerId, status: 'PENDING' } })).toBe(1);

    await cancel(buyerToken, second.id).expect(200);
  });

  it('hiện mã QR là liên kết tới ứng dụng ngân hàng ảo và dùng lại mã còn hiệu lực', async () => {
    const { orderId, paymentId, shown } = await openQr(paidPlanId);

    expect(shown.openPayment.qrContent).toMatch(new RegExp(`/pay/qr/${paymentId}$`));
    expect(new Date(shown.openPayment.expiresAt).getTime()).toBeGreaterThan(Date.now());
    expect(new Date(shown.openPayment.expiresAt).getTime()).toBeLessThanOrEqual(new Date(shown.expiresAt).getTime());

    const again = (await startPayment(buyerToken, orderId).expect(200)).body;

    expect(again.openPayment.id).toBe(paymentId);
    expect(await db.paymentTransaction.count({ where: { orderId } })).toBe(1);

    const screen = (await http().get(`/payments/qr/${paymentId}`).expect(200)).body;

    expect(screen).toMatchObject({ id: paymentId, status: 'INITIATED', currencyCode: 'VND', planName: 'Gói PRO' });
    expect(Number(screen.amount)).toBe(99000);
    expect(JSON.stringify(screen)).not.toContain('example.com');
    await http().get(`/payments/qr/${randomUUID()}`).expect(404);
    await http().get('/payments/qr/khong-phai-uuid').expect(400);
    await http().post(`/payments/qr/${paymentId}/confirm`).send({ decision: 'MAYBE' }).expect(400);
    await cancel(buyerToken, orderId).expect(200);
  });

  it('từ chối trên ứng dụng ngân hàng giữ đơn chờ; quét lại mã mới và đồng ý thì đơn được thanh toán, cấp kỳ quyền và số hóa đơn', async () => {
    await db.userEntitlement.create({
      data: { userProfileId: buyerId, servicePlanId: freePlanId, startsAt: new Date(Date.now() - day), endsAt: null, sessionLimit: 5, hintLimit: 3 },
    });

    const { orderId, paymentId } = await openQr(paidPlanId);
    const declined = (await bankApp(paymentId, 'DECLINE').expect(200)).body;

    expect(declined).toMatchObject({ status: 'FAILED' });
    expect(declined.failureReason).toContain('từ chối');
    expect((await order(buyerToken, orderId).expect(200)).body).toMatchObject({ status: 'PENDING', openPayment: null });

    // The old QR cannot be reused; a new one is issued.
    const renewed = (await startPayment(buyerToken, orderId).expect(200)).body;

    expect(renewed.openPayment.id).not.toBe(paymentId);

    const approved = (await bankApp(renewed.openPayment.id, 'APPROVE').expect(200)).body;

    expect(approved.status).toBe('SUCCEEDED');
    expect(approved.gatewayCode).toMatch(/^QR-[0-9A-F]{10}$/);

    const paid = (await order(buyerToken, orderId).expect(200)).body;

    expect(paid).toMatchObject({ status: 'PAID', openPayment: null });
    expect(paid.invoiceNumber).toMatch(/^HD-\d{8}-[0-9A-F]{8}$/);
    expect(paid.entitlement.endsAt).not.toBeNull();
    expect(paid.payments.map((p: { status: string }) => p.status)).toEqual(['SUCCEEDED', 'FAILED']);

    const row = await db.planOrder.findUniqueOrThrow({ where: { id: orderId }, include: { entitlement: true } });

    expect(row.entitlement).toMatchObject({ userProfileId: buyerId, servicePlanId: paidPlanId, sessionLimit: 20, hintLimit: 5, grantedById: null });
    expect(row.entitlement!.endsAt!.getTime() - row.entitlement!.startsAt.getTime()).toBe(30 * day);

    // The purchased period is spent before what is left of the older free one.
    const summary = await http().get('/interview/entitlement').set(as(buyerToken)).expect(200);

    expect(summary.body.current).toMatchObject({ planName: 'Gói PRO', sessionLimit: 20, remaining: 20 });
  });

  it('xác nhận lặp lại không tạo thêm kỳ quyền; đơn đã thanh toán không hủy hay trả lại được', async () => {
    const paidOrder = await db.planOrder.findFirstOrThrow({ where: { userProfileId: buyerId, status: 'PAID' }, include: { payments: true } });
    const success = paidOrder.payments.find((p) => p.status === 'SUCCEEDED')!;

    expect((await bankApp(success.id, 'APPROVE').expect(200)).body.status).toBe('SUCCEEDED');
    expect((await bankApp(success.id, 'DECLINE').expect(200)).body.status).toBe('SUCCEEDED');
    expect(await db.userEntitlement.count({ where: { userProfileId: buyerId, servicePlanId: paidPlanId } })).toBe(1);
    await cancel(buyerToken, paidOrder.id).expect(409);
    await startPayment(buyerToken, paidOrder.id).expect(409);
  });

  it('đơn đã hủy không có mã QR dùng được: quét mã cũ không cấp kỳ quyền', async () => {
    const { orderId, paymentId } = await openQr(secondPlanId);

    await cancel(buyerToken, orderId).expect(200);
    expect((await cancel(buyerToken, orderId).expect(200)).body.status).toBe('CANCELLED');
    await startPayment(buyerToken, orderId).expect(409);

    const result = (await bankApp(paymentId, 'APPROVE').expect(200)).body;

    expect(result.status).toBe('FAILED');
    expect(await db.planOrder.findUniqueOrThrow({ where: { id: orderId } })).toMatchObject({ status: 'CANCELLED', entitlementId: null });
  });

  it('người khác không xem, tạo QR hay hủy được đơn của bạn', async () => {
    const { orderId } = await openQr(thirdPlanId);

    await order(otherToken, orderId).expect(404);
    await startPayment(otherToken, orderId).expect(404);
    await cancel(otherToken, orderId).expect(404);
    expect((await http().get('/orders').set(as(otherToken)).expect(200)).body).toEqual([]);
    await cancel(buyerToken, orderId).expect(200);
  });

  it('mã QR quá hạn không thanh toán được, đơn vẫn chờ và có thể lấy mã mới', async () => {
    const { orderId, paymentId } = await openQr(thirdPlanId);

    await db.$executeRaw`UPDATE "giao_dich_thanh_toan" SET "het_han_at" = clock_timestamp() - interval '1 minute', "created_at" = clock_timestamp() - interval '11 minutes' WHERE id = ${paymentId}::uuid`;

    const result = (await bankApp(paymentId, 'APPROVE').expect(200)).body;

    expect(result).toMatchObject({ status: 'EXPIRED' });
    expect((await order(buyerToken, orderId).expect(200)).body).toMatchObject({ status: 'PENDING', openPayment: null });
    expect((await startPayment(buyerToken, orderId).expect(200)).body.openPayment.id).not.toBe(paymentId);
    await cancel(buyerToken, orderId).expect(200);
  });

  it('đơn quá hạn giữ chỗ bị hủy và không tạo QR được', async () => {
    const { orderId } = await openQr(thirdPlanId);

    await db.$executeRaw`UPDATE "don_mua_goi" SET "het_han_at" = clock_timestamp() - interval '1 minute', "created_at" = clock_timestamp() - interval '31 minutes' WHERE id = ${orderId}::uuid`;
    await startPayment(buyerToken, orderId).expect(409);
    expect((await order(buyerToken, orderId).expect(200)).body.status).toBe('CANCELLED');
  });

  it('gói đổi giá hoặc ngừng bán sau khi tạo đơn thì đơn bị hủy, kể cả khi mã QR đã hiện', async () => {
    const priced = (await create(buyerToken, thirdPlanId).expect(201)).body;

    await db.servicePlan.update({ where: { id: thirdPlanId }, data: { publishedPrice: '120000' } });
    await startPayment(buyerToken, priced.id).expect(409);
    expect((await order(buyerToken, priced.id).expect(200)).body.status).toBe('CANCELLED');

    const { orderId, paymentId } = await openQr(thirdPlanId);

    expect(Number((await order(buyerToken, orderId).expect(200)).body.amount)).toBe(120000);
    await db.servicePlan.update({ where: { id: thirdPlanId }, data: { isActive: false } });

    const result = (await bankApp(paymentId, 'APPROVE').expect(200)).body;

    expect(result.status).toBe('FAILED');
    expect((await order(buyerToken, orderId).expect(200)).body).toMatchObject({ status: 'CANCELLED', entitlement: null });
    await create(buyerToken, thirdPlanId).expect(409);
    await db.servicePlan.update({ where: { id: thirdPlanId }, data: { isActive: true, publishedPrice: '199000' } });
  });

  it('hai lần xác nhận đồng thời chỉ tạo một kỳ quyền', async () => {
    const before = await db.userEntitlement.count({ where: { userProfileId: buyerId } });
    const { orderId, paymentId } = await openQr(secondPlanId);
    const results = await Promise.all([bankApp(paymentId, 'APPROVE'), bankApp(paymentId, 'APPROVE')]);

    expect(results.map((r) => r.status)).toEqual([200, 200]);
    expect(await db.userEntitlement.count({ where: { userProfileId: buyerId } })).toBe(before + 1);
    expect((await order(buyerToken, orderId).expect(200)).body.status).toBe('PAID');
  });

  it('quản trị viên lọc danh sách đơn theo trạng thái và tìm theo email, số hóa đơn, mã giao dịch; người dùng thì không xem được', async () => {
    await http().get('/admin/orders').set(as(buyerToken)).expect(403);
    await http().get('/admin/orders').expect(401);

    const paid = await http().get('/admin/orders').query({ status: 'PAID', q: `ord-buyer-${run}` }).set(as(adminToken)).expect(200);

    expect(paid.body.total).toBe(2);
    expect(paid.body.items[0]).toMatchObject({ status: 'PAID', userEmail: `ord-buyer-${run}@example.com`, currencyCode: 'VND' });
    expect(paid.body.items[0].transactionCode).toMatch(/^QR-/);
    expect(paid.body.items[0].paymentAttempts).toBeGreaterThanOrEqual(1);

    const invoice = paid.body.items[0].invoiceNumber as string;
    const code = paid.body.items[0].transactionCode as string;

    for (const q of [invoice, code]) {
      const found = await http().get('/admin/orders').query({ q }).set(as(adminToken)).expect(200);

      expect(found.body.items.map((i: { invoiceNumber: string }) => i.invoiceNumber)).toEqual([invoice]);
    }

    await http().get('/admin/orders').query({ status: 'REFUNDED' }).set(as(adminToken)).expect(400);
  });

  it('cơ sở dữ liệu từ chối đơn PAID thiếu hóa đơn, trạng thái lạ và hai mã QR đang chờ của một đơn', async () => {
    const insertOrder = (status: string) => db.$executeRaw`
      INSERT INTO "don_mua_goi" ("nguoi_dung_id", "goi_id", "so_tien", "don_vi_tien", "trang_thai", "het_han_at")
      VALUES (${buyerId}::uuid, ${paidPlanId}::uuid, 1000, 'VND', ${status}, clock_timestamp() + interval '1 hour')`;

    await expect(insertOrder('PAID')).rejects.toThrow();
    await expect(insertOrder('REFUNDED')).rejects.toThrow();

    const { orderId } = await openQr(thirdPlanId);
    const insertPayment = () => db.$executeRaw`
      INSERT INTO "giao_dich_thanh_toan" ("don_id", "so_tien", "het_han_at") VALUES (${orderId}::uuid, 1000, clock_timestamp() + interval '1 hour')`;

    await expect(insertPayment()).rejects.toThrow();
    await cancel(buyerToken, orderId).expect(200);
  });

  it('không bán lại gói đang dùng còn lượt; gói hết hạn hoặc hết lượt thì mua lại được', async () => {
    await create(buyerToken, paidPlanId).expect(409);
    expect((await http().get('/orders/active-plans').set(as(buyerToken)).expect(200)).body.planIds).toContain(paidPlanId);

    // `other` once had this plan: one period has ended and one has no turns left, so both are spent.
    await db.userEntitlement.create({ data: { userProfileId: otherId, servicePlanId: paidPlanId, startsAt: new Date(Date.now() - 3 * day), endsAt: new Date(Date.now() - day), sessionLimit: 5, hintLimit: 1 } });
    await db.userEntitlement.create({ data: { userProfileId: otherId, servicePlanId: paidPlanId, startsAt: new Date(Date.now() - day), endsAt: null, sessionLimit: 0, hintLimit: 1 } });
    expect((await http().get('/orders/active-plans').set(as(otherToken)).expect(200)).body.planIds).toEqual([]);

    const again = (await create(otherToken, paidPlanId).expect(201)).body;

    await cancel(otherToken, again.id).expect(200);
    await http().get('/orders/active-plans').expect(401);
  });

  it('hồ sơ liệt kê đủ mọi gói đã có: gói mua (kèm hóa đơn), gói đăng ký, gói đã hết hạn hoặc hết lượt', async () => {
    await http().get('/profile/entitlements').expect(401);
    await http().get('/profile/entitlements').set(as(adminToken)).expect(403);

    const mine = (await http().get('/profile/entitlements').set(as(buyerToken)).expect(200)).body as {
      planName: string; source: string; status: string; sessionLimit: number | null; remaining: number | null; order: { invoiceNumber: string } | null;
    }[];
    const purchased = mine.filter((row) => row.source === 'PURCHASED');

    expect(purchased.map((row) => row.planName).sort()).toEqual(['Gói PLUS', 'Gói PRO']);
    expect(purchased.every((row) => row.status === 'ACTIVE' && /^HD-\d{8}-[0-9A-F]{8}$/.test(row.order?.invoiceNumber ?? ''))).toBe(true);
    expect(purchased.find((row) => row.planName === 'Gói PRO')).toMatchObject({ sessionLimit: 20, remaining: 20 });
    expect(mine.find((row) => row.source === 'REGISTRATION')).toMatchObject({ planName: 'Miễn phí', order: null });

    // `other` holds two spent periods of the same plan: newest first, one out of turns and one ended.
    const spent = (await http().get('/profile/entitlements').set(as(otherToken)).expect(200)).body as { status: string; source: string }[];

    expect(spent.map((row) => row.status)).toEqual(['EXHAUSTED', 'EXPIRED']);
    expect(spent.every((row) => row.source === 'REGISTRATION')).toBe(true);
  });
});
