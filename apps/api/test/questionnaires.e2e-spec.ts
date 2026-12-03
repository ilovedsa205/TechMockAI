import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';

import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { useAiProvider } from './ai-fixtures.js';

const runId = randomUUID().slice(0, 8);
const password = 'Survey-Passw0rd';
const MARKER = `Điểm nhấn xác nhận ${runId}`;

const answers = {
  level: 'JUNIOR',
  yearsExperience: 2,
  languages: ['  TypeScript ', 'Go'],
  strengths: 'Làm việc nhóm tốt, quen REST API.',
  goals: 'Trở thành backend engineer.',
  weeklyHours: 10,
};

describe('Questionnaire: CV-free personalisation', () => {
  let app: INestApplication;
  let db: PrismaService;
  let restoreAi: () => Promise<void>;
  let ai: Server;
  let aiCalls = 0;
  let failAi = false;
  const prompts: string[] = [];
  const ids: Record<string, string> = {};
  let token = '';
  let otherToken = '';
  let submissionId = '';
  let confirmationId = '';

  const http = () => request(app.getHttpServer());
  const as = (value: string) => ({ Authorization: `Bearer ${value}` });
  const submit = (bearer: string, body: Record<string, unknown>) => http().post('/questionnaires').set(as(bearer)).send(body);
  const valid = (requestKey: string = randomUUID()) => ({ questionnaireVersion: 'v1', requestKey, consent: true, answers });
  const sessionBody = (extra: Record<string, unknown> = {}) => ({
    topicId: ids['topic'],
    positionId: ids['position'],
    difficulty: 'EASY',
    durationMinutes: 30,
    ...extra,
  });

  beforeAll(async () => {
    ai = createServer((req, res) => {
      let body = '';
      req.on('data', (chunk: Buffer) => (body += chunk.toString()));
      req.on('end', () => {
        aiCalls += 1;

        if (failAi) {
          res.writeHead(500).end('{}');

          return;
        }

        const payload: { messages: { content: string }[] } = JSON.parse(body);

        prompts.push(payload.messages[0]!.content);

        const content = JSON.stringify({
          summary: 'Lập trình viên backend mới đi làm.',
          skills: ['TypeScript', 'Go'],
          interviewFocus: ['REST API'],
        });

        res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ choices: [{ message: { content } }] }));
      });
    });

    const { promise, resolve } = Promise.withResolvers<void>();

    ai.listen(0, '127.0.0.1', resolve);
    await promise;

    const address = ai.address();

    process.env['AI_BASE_URL'] = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    db = app.get(PrismaService);
    restoreAi = await useAiProvider(db, 'openai-compatible');

    const passwordHash = await hashPassword(password);
    const admin = await db.account.create({
      data: { email: `qs-admin-${runId}@example.com`, passwordHash, role: 'ADMIN', adminProfile: { create: { fullName: 'QS admin' } } },
    });
    const user = await db.account.create({
      data: { email: `qs-user-${runId}@example.com`, passwordHash, role: 'USER', userProfile: { create: { fullName: 'QS user' } } },
    });
    const other = await db.account.create({
      data: { email: `qs-other-${runId}@example.com`, passwordHash, role: 'USER', userProfile: { create: { fullName: 'QS other' } } },
    });

    Object.assign(ids, { admin: admin.id, user: user.id, other: other.id, userEmail: user.email, otherEmail: other.email });

    // Own prompt so the test never depends on a re-seeded database; it is the newest, so it is the one used.
    const config = await db.aiConfiguration.create({ data: { providerName: `qs-${runId}`, modelName: 'fake', parameters: {} } });
    const template = await db.promptTemplate.create({
      data: { code: `QS_${runId}`, name: 'QS analysis', purpose: 'QUESTIONNAIRE_ANALYSIS' },
    });

    await db.promptVersion.create({
      data: { promptTemplateId: template.id, versionNumber: 1, aiConfigurationId: config.id, content: 'Phân tích phiếu: {{answers}}', adminId: admin.id },
    });

    const topic = await db.topic.create({ data: { name: `QS topic ${runId}`, description: 'x' } });
    const position = await db.jobPosition.create({ data: { name: `QS position ${runId}` } });

    await db.codingProblem.create({
      data: {
        topicId: topic.id,
        jobPositionId: position.id,
        title: `QS problem ${runId}`,
        description: 'Đề bài.',
        difficulty: 'EASY',
        status: 'PUBLISHED',
        lastEditorId: admin.id,
        testCases: {
          create: [
            { sequence: 1, visibility: 'SAMPLE', inputData: '1', expectedOutput: '1', timeLimitMs: 2000, memoryLimitKb: 262144 },
            { sequence: 2, visibility: 'HIDDEN', inputData: '2', expectedOutput: '2', timeLimitMs: 2000, memoryLimitKb: 262144 },
          ],
        },
      },
    });

    const plan = await db.servicePlan.create({
      data: { code: `QS_${runId}`, name: 'QS plan', publishedPrice: 0, currencyCode: 'VND', benefits: 'x', adminId: admin.id },
    });

    await db.userEntitlement.create({ data: { userProfileId: user.id, servicePlanId: plan.id, startsAt: new Date(Date.now() - 1000), sessionLimit: null, hintLimit: 1 } });

    Object.assign(ids, { config: config.id, template: template.id, topic: topic.id, position: position.id, plan: plan.id });

    token = (await http().post('/auth/login').send({ email: user.email, password }).expect(200)).body.accessToken;
    otherToken = (await http().post('/auth/login').send({ email: other.email, password }).expect(200)).body.accessToken;
  }, 60_000);

  afterAll(async () => {
    const accounts = [ids['admin'], ids['user'], ids['other']].filter(Boolean) as string[];
    const sessions = await db.interviewSession.findMany({ where: { userProfileId: { in: accounts } }, select: { id: true } });
    const sessionIds = sessions.map((row) => row.id);
    const entries = await db.conversationEntry.findMany({ where: { sessionId: { in: sessionIds } }, select: { id: true } });
    const entryIds = entries.map((row) => row.id);
    const submissions = await db.questionnaireSubmission.findMany({ where: { userProfileId: { in: accounts } }, select: { id: true } });
    const submissionIds = submissions.map((row) => row.id);

    // Children first: every foreign key is RESTRICT.
    await db.interviewQuestion.deleteMany({ where: { id: { in: entryIds } } });
    await db.conversationEntry.deleteMany({ where: { id: { in: entryIds } } });
    await db.interviewUsage.deleteMany({ where: { sessionId: { in: sessionIds } } });
    await db.interviewSession.deleteMany({ where: { id: { in: sessionIds } } });
    await db.questionnaireConfirmation.deleteMany({ where: { questionnaireSubmissionId: { in: submissionIds } } });
    await db.questionnaireSubmission.deleteMany({ where: { id: { in: submissionIds } } });
    await db.userEntitlement.deleteMany({ where: { userProfileId: { in: accounts } } });
    await db.codingProblem.updateMany({ where: { topicId: ids['topic'] }, data: { status: 'DRAFT' } });
    await db.testCase.deleteMany({ where: { problem: { topicId: ids['topic'] } } });
    await db.codingProblem.deleteMany({ where: { topicId: ids['topic'] } });
    await db.servicePlan.deleteMany({ where: { id: ids['plan'] } });
    await db.topic.deleteMany({ where: { id: ids['topic'] } });
    await db.jobPosition.deleteMany({ where: { id: ids['position'] } });
    await db.promptVersion.deleteMany({ where: { promptTemplateId: ids['template'] } });
    await db.promptTemplate.deleteMany({ where: { id: ids['template'] } });
    await db.aiConfiguration.deleteMany({ where: { id: ids['config'] } });
    await db.authSession.deleteMany({ where: { accountId: { in: accounts } } });
    await db.userProfile.deleteMany({ where: { id: { in: accounts } } });
    await db.adminProfile.deleteMany({ where: { id: { in: accounts } } });
    await db.account.deleteMany({ where: { id: { in: accounts } } });
    await restoreAi();
    await app.close();
    await new Promise((resolve) => ai.close(resolve));
  }, 60_000);

  it('requires explicit consent and valid answers before anything is stored or sent to the AI', async () => {
    const withoutConsent: Record<string, unknown> = valid();

    delete withoutConsent['consent'];

    await submit(token, withoutConsent).expect(400);
    await submit(token, { ...valid(), consent: false }).expect(400);
    await submit(token, { ...valid(), consent: 'true' }).expect(400);
    await submit(token, { ...valid(), answers: { ...answers, level: 'GOD' } }).expect(400);
    await submit(token, { ...valid(), answers: { ...answers, yearsExperience: 41 } }).expect(400);
    await submit(token, { ...valid(), answers: { ...answers, weeklyHours: 0 } }).expect(400);
    await submit(token, { ...valid(), answers: { ...answers, languages: Array.from({ length: 11 }, (_, i) => `L${i}`) } }).expect(400);
    await submit(token, { ...valid(), answers: { ...answers, strengths: 'x'.repeat(1001) } }).expect(400);
    await submit(token, { ...valid(), answers: { ...answers, extra: 'no' } }).expect(400);
    await submit(token, { ...valid(), questionnaireVersion: 'v2' }).expect(400);
    await submit(token, { ...valid('not-a-uuid') }).expect(400);

    expect(aiCalls).toBe(0);
    expect(await db.questionnaireSubmission.count({ where: { userProfileId: ids['user'] } })).toBe(0);
  });

  it('analyses once per requestKey and stores the bounded AI result', async () => {
    const key = randomUUID();
    const first = await submit(token, valid(key)).expect(201);

    submissionId = first.body.id;

    expect(first.body).toMatchObject({ status: 'ANALYZED', questionnaireVersion: 'v1', errorCode: null, confirmationId: null });
    expect(first.body.analysis).toEqual({ summary: 'Lập trình viên backend mới đi làm.', skills: ['TypeScript', 'Go'], interviewFocus: ['REST API'] });
    expect(first.body.answers.languages).toEqual(['TypeScript', 'Go']);
    expect(aiCalls).toBe(1);
    expect(prompts.at(-1)).toContain('"level":"JUNIOR"');

    const replay = await submit(token, valid(key)).expect(201);

    expect(replay.body.id).toBe(submissionId);
    expect(aiCalls).toBe(1);
    expect(await db.questionnaireSubmission.count({ where: { userProfileId: ids['user'], requestKey: key } })).toBe(1);

    const row = await db.questionnaireSubmission.findUniqueOrThrow({ where: { id: submissionId } });

    expect(row.promptVersionId).not.toBeNull();
    expect(row.analyzedAt).not.toBeNull();
  });

  it('stores FAILED with an error code when the AI fails, never a fabricated analysis, and can be retried', async () => {
    failAi = true;

    const failed = await submit(token, valid()).expect(201);

    failAi = false;

    expect(failed.body).toMatchObject({ status: 'FAILED', errorCode: 'AI_ERROR', analysis: null });

    const stored = await db.questionnaireSubmission.findUniqueOrThrow({ where: { id: failed.body.id } });

    expect(stored.aiData).toBeNull();
    expect(stored.promptVersionId).toBeNull();

    await http().post(`/questionnaires/${failed.body.id}/confirmations`).set(as(token)).send({ data: { summary: 'bịa' } }).expect(409);

    const retried = await http().post(`/questionnaires/${failed.body.id}/analyze`).set(as(token)).expect(200);

    expect(retried.body).toMatchObject({ status: 'ANALYZED', errorCode: null });
    expect(retried.body.analysis.skills).toContain('Go');
  });

  it('shows a survey only to its owner', async () => {
    await http().get(`/questionnaires/${submissionId}`).set(as(otherToken)).expect(404);
    await http().post(`/questionnaires/${submissionId}/analyze`).set(as(otherToken)).expect(404);
    await http().post(`/questionnaires/${submissionId}/confirmations`).set(as(otherToken)).send({ data: { summary: 'x' } }).expect(404);
    await http().get('/questionnaires/not-a-uuid').set(as(token)).expect(400);

    expect((await http().get('/questionnaires').set(as(otherToken)).expect(200)).body).toEqual([]);

    const mine = await http().get('/questionnaires').set(as(token)).expect(200);

    expect(mine.body.length).toBeGreaterThanOrEqual(2);
    expect(mine.body.map((row: { id: string }) => row.id)).toContain(submissionId);

    // The same key from another user is a different survey (keys are unique per user).
    const key = randomUUID();
    const a = await submit(token, valid(key)).expect(201);
    const b = await submit(otherToken, valid(key)).expect(201);

    expect(a.body.id).not.toBe(b.body.id);
  });

  it('confirms once with coerced, bounded data', async () => {
    await http().post(`/questionnaires/${submissionId}/confirmations`).set(as(token)).send({ data: {} }).expect(400);
    await http().post(`/questionnaires/${submissionId}/confirmations`).set(as(token)).send({}).expect(400);

    const confirmed = await http()
      .post(`/questionnaires/${submissionId}/confirmations`)
      .set(as(token))
      .send({ data: { summary: `  ${MARKER}  `, skills: ['  TypeScript  ', 42, ''], interviewFocus: ['REST API'], extra: 'dropped' } })
      .expect(201);

    confirmationId = confirmed.body.id;

    expect(confirmed.body.data).toEqual({ summary: MARKER, skills: ['TypeScript'], interviewFocus: ['REST API'] });

    await http().post(`/questionnaires/${submissionId}/confirmations`).set(as(token)).send({ data: { summary: 'lại' } }).expect(409);
    await http().post(`/questionnaires/${submissionId}/analyze`).set(as(token)).expect(409);

    const detail = await http().get(`/questionnaires/${submissionId}`).set(as(token)).expect(200);

    expect(detail.body).toMatchObject({ status: 'CONFIRMED', confirmationId, confirmation: { id: confirmationId } });
    expect(await db.questionnaireConfirmation.count({ where: { questionnaireSubmissionId: submissionId } })).toBe(1);
  });

  it('rejects both personalisation sources and confirmations that are not yours', async () => {
    const both = await http()
      .post('/interview/sessions')
      .set(as(token))
      .send(sessionBody({ resumeConfirmationId: randomUUID(), questionnaireConfirmationId: confirmationId }))
      .expect(400);

    expect(both.body.message).toEqual(['Chỉ được chọn một nguồn cá nhân hóa: CV hoặc phiếu khảo sát.']);

    await http().post('/interview/sessions').set(as(otherToken)).send(sessionBody({ questionnaireConfirmationId: confirmationId })).expect(400);
    await http().post('/interview/sessions').set(as(token)).send(sessionBody({ questionnaireConfirmationId: randomUUID() })).expect(400);
    await http().post('/interview/sessions').set(as(token)).send(sessionBody({ questionnaireConfirmationId: 'nope' })).expect(400);

    expect(await db.interviewSession.count({ where: { userProfileId: { in: [ids['user']!, ids['other']!] } } })).toBe(0);
  });

  it('stores the questionnaire confirmation on the session and gives it to the interview prompt', async () => {
    const created = await http().post('/interview/sessions').set(as(token)).send(sessionBody({ questionnaireConfirmationId: confirmationId })).expect(201);
    const row = await db.interviewSession.findUniqueOrThrow({ where: { id: created.body.id } });

    expect(row.questionnaireConfirmationId).toBe(confirmationId);
    expect(row.resumeConfirmationId).toBeNull();

    const before = prompts.length;
    const started = await http().post(`/interview/sessions/${created.body.id}/start`).set(as(token)).expect(200);

    expect(started.body.session.status).toBe('ACTIVE');

    const interviewPrompts = prompts.slice(before);

    expect(interviewPrompts.some((prompt) => prompt.includes(MARKER) && prompt.includes('JUNIOR'))).toBe(true);
  });
});
