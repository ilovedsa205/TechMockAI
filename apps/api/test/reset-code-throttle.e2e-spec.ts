import { randomUUID } from 'node:crypto';

import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const runId = randomUUID().slice(0, 8);

describe('Giới hạn thử mã xác nhận đặt lại mật khẩu', () => {
  let app: INestApplication;
  let db: PrismaService;
  let startedAt = new Date();
  const http = () => request(app.getHttpServer());
  const guess = (email: string, code: string) => http().post('/auth/reset-password/code')
    .send({ email, code, password: 'Passw0rd-new1', confirmPassword: 'Passw0rd-new1' });

  beforeAll(async () => {
    startedAt = new Date();
    process.env['AUTH_RATE_LIMIT_FORCE'] = 'true';

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    db = app.get(PrismaService);
  });

  afterAll(async () => {
    delete process.env['AUTH_RATE_LIMIT_FORCE'];
    await db.authAttempt.deleteMany({ where: { attemptedAt: { gte: startedAt }, key: { startsWith: 'otp:' } } });
    await app.close();
  }, 30_000);

  it('chặn đoán mã sau 5 lần cho một email, dù đổi mã, và trả 429 kèm Retry-After', async () => {
    const email = `throttle-${runId}@example.com`;

    for (let index = 0; index < 5; index += 1) {
      await guess(email, String(index).padStart(6, '0')).expect(400);
    }

    const blocked = await guess(email, '999999').expect(429);

    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
    expect(JSON.stringify(blocked.body)).toContain('Quá nhiều lần thử');
    // A different address is not affected by that address being blocked.
    await guess(`other-${runId}@example.com`, '000000').expect(400);
  });
});
