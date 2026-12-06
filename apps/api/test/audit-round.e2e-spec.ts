import { randomUUID } from 'node:crypto';

import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const runId = randomUUID().slice(0, 8);
const password = 'Audit-Passw0rd';
let startedAt = new Date();

describe('Audit round: login throttling, statistics filters, submit contract', () => {
  let app: INestApplication;
  let db: PrismaService;
  let accountId = '';
  let token = '';
  const email = `audit-user-${runId}@example.com`;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    startedAt = new Date();
    process.env['AUTH_RATE_LIMIT_FORCE'] = 'true';
    process.env['AUTH_LOGIN_MAX_PER_EMAIL'] = '3';

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    db = app.get(PrismaService);

    const account = await db.account.create({
      data: { email, passwordHash: await hashPassword(password), role: 'USER', userProfile: { create: { fullName: 'Audit user' } } },
    });

    accountId = account.id;
    token = (await http().post('/auth/login').send({ email, password }).expect(200)).body.accessToken as string;
  });

  afterAll(async () => {
    delete process.env['AUTH_RATE_LIMIT_FORCE'];
    delete process.env['AUTH_LOGIN_MAX_PER_EMAIL'];
    // The limiter keeps its counters in the database: remove what this file created so later runs start clean.
    await db.authAttempt.deleteMany({ where: { attemptedAt: { gte: startedAt }, key: { startsWith: 'login:' } } });
    await db.authSession.deleteMany({ where: { accountId } });
    await db.userProfile.deleteMany({ where: { id: accountId } });
    await db.account.deleteMany({ where: { id: accountId } });
    await app.close();
  }, 30_000);

  it('blocks repeated wrong passwords for one email with 429 and Retry-After, in Vietnamese', async () => {
    const attempt = () => http().post('/auth/login').send({ email: `blocked-${runId}@example.com`, password: 'Wrong-Passw0rd' });

    // Max 3 per (ip, email): the first three are plain 401s, the fourth is throttled before any password work.
    for (let index = 0; index < 3; index += 1) {
      await attempt().expect(401);
    }

    const blocked = await attempt().expect(429);

    expect(blocked.body.message).toBe('Quá nhiều lần thử. Vui lòng thử lại sau.');
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('counts attempts in the database, so a second API process sees the same block', async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const second = moduleRef.createNestApplication();

    second.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await second.init();

    try {
      await request(second.getHttpServer())
        .post('/auth/login')
        .send({ email: `blocked-${runId}@example.com`, password: 'Wrong-Passw0rd' })
        .expect(429);
    } finally {
      await second.close();
    }
  });

  it('lets exactly the allowed number through when attempts arrive in parallel', async () => {
    const email = `burst-${runId}@example.com`;
    const results = await Promise.all(
      Array.from({ length: 8 }, () => http().post('/auth/login').send({ email, password: 'Wrong-Passw0rd' })),
    );
    const statuses = results.map((res) => res.status);

    // Limit is 3 per (ip, email): the lock makes check-then-record atomic, so no burst slips past it.
    expect(statuses.filter((status) => status === 401)).toHaveLength(3);
    expect(statuses.filter((status) => status === 429)).toHaveLength(5);
  });

  it('filters statistics by date range and rejects malformed filters', async () => {
    const empty = await http().get('/interview/stats?from=2000-01-01&to=2000-01-02').set('Authorization', `Bearer ${token}`).expect(200);

    expect(empty.body).toMatchObject({ count: 0, sessions: [], rubricVersions: [] });

    await http().get('/interview/stats?from=01-01-2026').set('Authorization', `Bearer ${token}`).expect(400);
    await http().get('/interview/stats?topicId=not-a-uuid').set('Authorization', `Bearer ${token}`).expect(400);
    await http().get('/interview/stats?from=2026-13-45').set('Authorization', `Bearer ${token}`).expect(400);
  });

  it('refuses a final submit that carries code without a language instead of dropping the code', async () => {
    const res = await http()
      .post(`/interview/sessions/${randomUUID()}/submit`)
      .set('Authorization', `Bearer ${token}`)
      .send({ sourceCode: 'print(1)' })
      .expect(400);

    expect(JSON.stringify(res.body.message)).toContain('ngôn ngữ');
  });
});
