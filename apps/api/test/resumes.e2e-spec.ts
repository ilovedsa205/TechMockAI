import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { useAiProvider } from './ai-fixtures.js';

const runId = randomUUID().slice(0, 8);
const password = 'Resume-Passw0rd';
const storageDir = join(tmpdir(), `tm-cv-test-${runId}`);

// A tiny but valid single-page PDF whose text layer says "Nguyen Van A TypeScript NestJS".
const PDF = Buffer.from(
  `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 66>>stream
BT /F1 12 Tf 20 100 Td (Nguyen Van A TypeScript NestJS) Tj ET
endstream
endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R/Size 6>>
%%EOF`,
  'latin1',
);

describe('CV upload, analysis and confirmation', () => {
  let app: INestApplication;
  let db: PrismaService;
  let restoreAi: () => Promise<void>;
  let ai: Server;
  let failAi = false;
  const ids: Record<string, string> = {};
  let token = '';
  let otherToken = '';

  const http = () => request(app.getHttpServer());
  const as = (value: string) => ({ Authorization: `Bearer ${value}` });

  beforeAll(async () => {
    ai = createServer((req, res) => {
      req.resume();
      req.on('end', () => {
        if (failAi) {
          res.writeHead(500).end('{}');

          return;
        }

        const content = JSON.stringify({
          summary: 'Lập trình viên backend.',
          skills: ['TypeScript', 'NestJS'],
          experience: [{ role: 'Backend', detail: 'API' }],
          education: [],
          interviewFocus: ['NestJS'],
        });

        res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ choices: [{ message: { content } }] }));
      });
    });

    const { promise, resolve } = Promise.withResolvers<void>();

    ai.listen(0, '127.0.0.1', resolve);
    await promise;

    const address = ai.address();

    process.env['AI_BASE_URL'] = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;
    process.env['CV_STORAGE_DIR'] = storageDir;

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    db = app.get(PrismaService);
    restoreAi = await useAiProvider(db, 'openai-compatible');

    const passwordHash = await hashPassword(password);

    for (const name of ['user', 'other']) {
      const account = await db.account.create({
        data: { email: `cv-${name}-${runId}@example.com`, passwordHash, role: 'USER', userProfile: { create: { fullName: `CV ${name}` } } },
      });

      ids[name] = account.id;
      ids[`${name}Email`] = account.email;
    }

    token = (await http().post('/auth/login').send({ email: ids['userEmail'], password }).expect(200)).body.accessToken;
    otherToken = (await http().post('/auth/login').send({ email: ids['otherEmail'], password }).expect(200)).body.accessToken;
  }, 60_000);

  afterAll(async () => {
    const accounts = [ids['user'], ids['other']].filter(Boolean) as string[];
    const resumes = await db.resume.findMany({ where: { userProfileId: { in: accounts } }, select: { id: true } });

    await db.resumeConfirmation.deleteMany({ where: { resumeId: { in: resumes.map((row) => row.id) } } });
    await db.resume.deleteMany({ where: { userProfileId: { in: accounts } } });
    await db.authSession.deleteMany({ where: { accountId: { in: accounts } } });
    await db.userProfile.deleteMany({ where: { id: { in: accounts } } });
    await db.account.deleteMany({ where: { id: { in: accounts } } });
    await restoreAi();
    await app.close();
    await new Promise((resolve) => ai.close(resolve));
    await rm(storageDir, { recursive: true, force: true });
  }, 60_000);

  it('requires explicit consent and trusts the file signature, not the extension', async () => {
    await http().post('/resumes').set(as(token)).attach('file', PDF, 'cv.pdf').expect(400);
    await http().post('/resumes').set(as(token)).field('consent', 'true').expect(400);
    await http().post('/resumes').set(as(token)).field('consent', 'true').attach('file', Buffer.from('MZ not a document'), 'cv.pdf').expect(415);
    await http().post('/resumes').set(as(token)).field('consent', 'true').attach('file', Buffer.from('PK\u0003\u0004 fake zip'), 'cv.pdf').expect(415);
    await http().post('/resumes').set(as(token)).field('consent', 'false').attach('file', PDF, 'cv.pdf').expect(400);
  });

  it('extracts, analyses and only lets the owner see and confirm the result', async () => {
    const uploaded = await http().post('/resumes').set(as(token)).field('consent', 'true').attach('file', PDF, '../../etc/cv.pdf').expect(201);

    expect(uploaded.body).toMatchObject({ status: 'ANALYZED', format: 'PDF', originalName: 'cv.pdf' });
    expect(uploaded.body.analysis.skills).toContain('NestJS');

    const id = uploaded.body.id as string;

    await http().get(`/resumes/${id}`).set(as(otherToken)).expect(404);
    await http().post(`/resumes/${id}/confirmations`).set(as(otherToken)).send({ data: { summary: 'x' } }).expect(404);

    await http().post(`/resumes/${id}/confirmations`).set(as(token)).send({ data: {} }).expect(400);

    const confirmed = await http()
      .post(`/resumes/${id}/confirmations`)
      .set(as(token))
      .send({ data: { summary: 'Đã sửa', skills: ['  TypeScript  ', 42, ''], extra: 'dropped' } })
      .expect(201);

    expect(confirmed.body.data).toEqual({ summary: 'Đã sửa', skills: ['TypeScript'], experience: [], education: [], interviewFocus: [] });

    // Confirming the same data again (a second click) returns the same confirmation; changed data makes a new one.
    const again = await http().post(`/resumes/${id}/confirmations`).set(as(token)).send({ data: { summary: 'Đã sửa', skills: ['TypeScript'] } }).expect(201);
    const changed = await http().post(`/resumes/${id}/confirmations`).set(as(token)).send({ data: { summary: 'Đã sửa lần hai', skills: ['TypeScript'] } }).expect(201);

    expect(again.body.id).toBe(confirmed.body.id);
    expect(changed.body.id).not.toBe(confirmed.body.id);
  });

  it('records an AI failure as FAILED (never a fake analysis) and can retry', async () => {
    failAi = true;

    const uploaded = await http().post('/resumes').set(as(token)).field('consent', 'true').attach('file', PDF, 'second.pdf').expect(201);

    expect(uploaded.body).toMatchObject({ status: 'FAILED', analysis: null, errorCode: 'AI_ERROR' });

    failAi = false;

    const retried = await http().post(`/resumes/${uploaded.body.id}/analyze`).set(as(token)).expect(200);

    expect(retried.body.status).toBe('ANALYZED');
  });

  it('deletes the stored file; a resume with a confirmation keeps its row', async () => {
    const list = await http().get('/resumes').set(as(token)).expect(200);
    const confirmed = list.body.find((row: { latestConfirmationId: string | null }) => row.latestConfirmationId);
    const unconfirmed = list.body.find((row: { latestConfirmationId: string | null }) => !row.latestConfirmationId);

    await http().delete(`/resumes/${confirmed.id}`).set(as(otherToken)).expect(404);
    await http().delete(`/resumes/${confirmed.id}`).set(as(token)).expect(204);
    await http().delete(`/resumes/${unconfirmed.id}`).set(as(token)).expect(204);

    const kept = await http().get(`/resumes/${confirmed.id}`).set(as(token)).expect(200);

    expect(kept.body.fileDeleted).toBe(true);
    // The raw text and the unconfirmed analysis are purged with the file; only the user-confirmed snapshot remains.
    const row = await db.resume.findUniqueOrThrow({ where: { id: confirmed.id } });

    expect(row.extractedText).toBeNull();
    expect(row.aiData).toBeNull();
    expect(kept.body.confirmations).toHaveLength(2);
    await http().get(`/resumes/${unconfirmed.id}`).set(as(token)).expect(404);
    await http().post(`/resumes/${confirmed.id}/analyze`).set(as(token)).expect(409);
  });
});
