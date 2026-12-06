import { randomUUID } from 'node:crypto';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { vi } from 'vitest';
import { AdminDashboardModule } from '../src/admin/dashboard/admin-dashboard.module.js';
import { AdminDashboardService } from '../src/admin/dashboard/admin-dashboard.service.js';
import { AdminFeedbackModule } from '../src/admin/feedback/admin-feedback.module.js';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { FeedbackModule } from '../src/feedback/feedback.module.js';
import { Prisma } from '../src/generated/prisma/client.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const runId = randomUUID().slice(0, 8);
const password = 'Feedback-test-Passw0rd';
const marker = `[fb-${runId}]`;
// Far in the past so only this file's rows fall inside the dashboard range.
const PAST_NOON = new Date('2001-03-10T05:00:00Z');
const PAST_NEXT_DAY = new Date('2001-03-11T05:00:00Z');

describe('Feedback (UC19), handling (UC30) and dashboard (UC31)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let adminId: string;
  let adminTwoId: string;
  let userId: string;
  let otherId: string;
  let adminToken: string;
  let userToken: string;
  let otherToken: string;
  let publishedProblemId: string;
  let draftProblemId: string;
  let ownQuestionId: string;
  let foreignQuestionId: string;
  const created: {
    topicId?: string;
    positionId?: string;
    planId?: string;
    rubricId?: string;
    rubricVersionId?: string;
    entitlementId?: string;
    aiConfigId?: string;
    promptTemplateId?: string;
    promptVersionId?: string;
    evaluationTemplateId?: string;
    evaluationPromptVersionId?: string;
    criterionId?: string;
    sessionIds: string[];
    entryIds: string[];
    problemIds: string[];
  } = { sessionIds: [], entryIds: [], problemIds: [] };

  const http = () => request(app.getHttpServer());
  const asAdmin = (req: request.Test) => req.set('Authorization', `Bearer ${adminToken}`);
  const asUser = (req: request.Test) => req.set('Authorization', `Bearer ${userToken}`);
  // Every submit carries the client-generated request key unless the test sets its own.
  const submit = (body: Record<string, unknown>, token = userToken) =>
    http().post('/feedback').set('Authorization', `Bearer ${token}`).send({ requestKey: randomUUID(), ...body });
  const feedbackCount = (where: Prisma.UserFeedbackWhereInput) => db.userFeedback.count({ where });

  async function login(email: string) {
    const response = await http().post('/auth/login').send({ email, password }).expect(200);
    return response.body.accessToken as string;
  }

  async function makeSession(
    ownerId: string,
    shape: { status: 'READY' | 'ACTIVE' | 'COMPLETED'; createdAt?: Date },
  ) {
    const startedAt = shape.status === 'READY' ? null : (shape.createdAt ?? new Date());
    const expiresAt = startedAt ? new Date(startedAt.getTime() + 30 * 60_000) : null;
    const session = await db.interviewSession.create({
      data: {
        userProfileId: ownerId,
        topicId: created.topicId!,
        jobPositionId: created.positionId!,
        topicNameSnapshot: 'Chủ đề kiểm thử',
        jobPositionNameSnapshot: 'Vị trí kiểm thử',
        difficulty: 'EASY',
        durationMinutes: 30,
        userEntitlementId: created.entitlementId!,
        rubricVersionId: created.rubricVersionId!,
        status: shape.status,
        ...(shape.createdAt ? { createdAt: shape.createdAt } : {}),
        startedAt,
        expiresAt,
        ...(shape.status === 'COMPLETED'
          ? { completedAt: new Date(startedAt!.getTime() + 10 * 60_000), completionReason: 'SUBMIT' }
          : {}),
      },
    });
    created.sessionIds.push(session.id);
    return session;
  }

  async function makeQuestion(sessionId: string) {
    const entry = await db.conversationEntry.create({
      data: {
        sessionId,
        sequence: 1,
        type: 'QUESTION',
        requestKey: `q-${randomUUID()}`,
        question: { create: { questionType: 'TEXT', content: `Câu hỏi kiểm thử ${marker}`, promptVersionId: created.promptVersionId! } },
      },
    });
    created.entryIds.push(entry.id);
    return entry.id;
  }

  // Reports follow the real state machine: PENDING, then PROCESSING, then scores and READY (or FAILED).
  async function makeReport(sessionId: string, status: 'READY' | 'FAILED', score?: string) {
    const report = await db.evaluationReport.create({ data: { sessionId, promptVersionId: created.evaluationPromptVersionId!, createdAt: PAST_NOON } });

    if (status === 'FAILED') {
      await db.evaluationReport.update({ where: { id: report.id }, data: { status: 'FAILED', errorCode: 'AI_ERROR', completedAt: PAST_NEXT_DAY } });

      return;
    }

    await db.$transaction(async (tx) => {
      await tx.evaluationReport.update({ where: { id: report.id }, data: { status: 'PROCESSING' } });
      // One criterion, weight 1, max 10: a stored score of total/10 converts back to `total` on the 100 scale.
      await tx.criterionScore.create({
        data: { reportId: report.id, rubricCriterionId: created.criterionId!, score: new Prisma.Decimal(score!).div(10), comment: 'Nhận xét' },
      });
      await tx.evaluationReport.update({
        where: { id: report.id },
        data: {
          status: 'READY',
          totalScore: new Prisma.Decimal(score!),
          summaryComment: 'Nhận xét',
          strengths: 'Điểm mạnh',
          improvementAreas: 'Cần cải thiện',
          improvementRecommendations: 'Đề xuất',
          completedAt: PAST_NEXT_DAY,
        },
      });
    });
  }

  async function newFeedbackId() {
    const response = await submit({ type: 'GENERAL', content: `${marker} mới ${randomUUID()}` }).expect(201);
    return response.body.id as string;
  }

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule, FeedbackModule, AdminFeedbackModule, AdminDashboardModule],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    db = app.get(PrismaService);

    const passwordHash = await hashPassword(password);
    const makeAdmin = (label: string) =>
      db.account.create({
        data: { email: `fb-${label}-${runId}@example.com`, passwordHash, role: 'ADMIN', adminProfile: { create: { fullName: `Quản trị ${label}` } } },
      });
    const makeUser = (label: string) =>
      db.account.create({
        data: { email: `fb-${label}-${runId}@example.com`, passwordHash, role: 'USER', userProfile: { create: { fullName: `Người dùng ${label}` } } },
      });
    const [admin, adminTwo, user, other] = await Promise.all([makeAdmin('admin'), makeAdmin('admin2'), makeUser('user'), makeUser('other')]);
    adminId = admin.id;
    adminTwoId = adminTwo.id;
    userId = user.id;
    otherId = other.id;
    [adminToken, userToken, otherToken] = await Promise.all([login(admin.email), login(user.email), login(other.email)]);

    const topic = await db.topic.create({ data: { name: `FB topic ${runId}`, description: 'Chủ đề kiểm thử' } });
    const position = await db.jobPosition.create({ data: { name: `FB position ${runId}` } });
    created.topicId = topic.id;
    created.positionId = position.id;
    const problemData = { topicId: topic.id, jobPositionId: position.id, description: 'Mô tả', difficulty: 'EASY', lastEditorId: adminId };
    const published = await db.codingProblem.create({
      data: {
        ...problemData,
        title: `Bài công khai ${marker}`,
        status: 'PUBLISHED',
        testCases: { create: { sequence: 1, visibility: 'SAMPLE', inputData: '1', expectedOutput: '1', timeLimitMs: 1000, memoryLimitKb: 65536 } },
      },
    });
    const draft = await db.codingProblem.create({ data: { ...problemData, title: `Bài nháp ${marker}`, status: 'DRAFT' } });
    publishedProblemId = published.id;
    draftProblemId = draft.id;
    created.problemIds.push(published.id, draft.id);

    const plan = await db.servicePlan.create({
      data: { code: `FB_${runId}`, name: 'Gói kiểm thử', publishedPrice: '0', currencyCode: 'VND', benefits: 'Kiểm thử', adminId },
    });
    created.planId = plan.id;
    const entitlement = await db.userEntitlement.create({ data: { userProfileId: userId, servicePlanId: plan.id, startsAt: new Date() } });
    created.entitlementId = entitlement.id;
    const rubric = await db.rubric.create({ data: { code: `FB_RUBRIC_${runId}`, name: 'Rubric kiểm thử' } });
    created.rubricId = rubric.id;
    // A published rubric needs criteria that sum to 1: add them to the draft, then publish.
    const rubricVersion = await db.rubricVersion.create({ data: { rubricId: rubric.id, versionNumber: 1, status: 'DRAFT', adminId } });
    created.rubricVersionId = rubricVersion.id;
    created.criterionId = (
      await db.rubricCriterion.create({
        data: { rubricVersionId: rubricVersion.id, code: 'ONE', name: 'Tiêu chí', description: 'Tiêu chí duy nhất', weight: '1', maxScore: '10', sequence: 1 },
      })
    ).id;
    await db.rubricVersion.update({ where: { id: rubricVersion.id }, data: { status: 'PUBLISHED' } });
    const aiConfig = await db.aiConfiguration.create({ data: { providerName: 'test', modelName: 'test', parameters: {} } });
    created.aiConfigId = aiConfig.id;
    const template = await db.promptTemplate.create({ data: { code: `FB_PROMPT_${runId}`, name: 'Prompt kiểm thử', purpose: 'INTERVIEW' } });
    created.promptTemplateId = template.id;
    const promptVersion = await db.promptVersion.create({
      data: { promptTemplateId: template.id, versionNumber: 1, aiConfigurationId: aiConfig.id, content: 'Nội dung', adminId },
    });
    created.promptVersionId = promptVersion.id;
    const evaluationTemplate = await db.promptTemplate.create({ data: { code: `FB_EVAL_${runId}`, name: 'Prompt chấm kiểm thử', purpose: 'EVALUATION' } });
    created.evaluationTemplateId = evaluationTemplate.id;
    created.evaluationPromptVersionId = (
      await db.promptVersion.create({
        data: { promptTemplateId: evaluationTemplate.id, versionNumber: 1, aiConfigurationId: aiConfig.id, content: 'Chấm điểm', adminId },
      })
    ).id;

    // Transcript rows may only be written for an ACTIVE session that still has time.
    const ownSession = await makeSession(userId, { status: 'ACTIVE' });
    const foreignSession = await makeSession(otherId, { status: 'ACTIVE' });
    ownQuestionId = await makeQuestion(ownSession.id);
    foreignQuestionId = await makeQuestion(foreignSession.id);
  });

  afterAll(async () => {
    if (db) {
      const accountIds = [adminId, adminTwoId, userId, otherId].filter(Boolean);
      await db.userFeedback.deleteMany({ where: { userProfileId: { in: [userId, otherId].filter(Boolean) } } });
      await db.criterionScore.deleteMany({ where: { report: { sessionId: { in: created.sessionIds } } } });
      await db.evaluationReport.deleteMany({ where: { sessionId: { in: created.sessionIds } } });
      await db.interviewQuestion.deleteMany({ where: { id: { in: created.entryIds } } });
      await db.conversationEntry.deleteMany({ where: { id: { in: created.entryIds } } });
      await db.interviewSession.deleteMany({ where: { id: { in: created.sessionIds } } });
      await db.codingProblem.updateMany({ where: { id: { in: created.problemIds } }, data: { status: 'DRAFT' } });
      await db.testCase.deleteMany({ where: { problemId: { in: created.problemIds } } });
      await db.codingProblem.deleteMany({ where: { id: { in: created.problemIds } } });
      if (created.promptVersionId) await db.promptVersion.deleteMany({ where: { id: created.promptVersionId } });
      if (created.promptTemplateId) await db.promptTemplate.deleteMany({ where: { id: created.promptTemplateId } });
      if (created.evaluationPromptVersionId) await db.promptVersion.deleteMany({ where: { id: created.evaluationPromptVersionId } });
      if (created.evaluationTemplateId) await db.promptTemplate.deleteMany({ where: { id: created.evaluationTemplateId } });
      if (created.aiConfigId) await db.aiConfiguration.deleteMany({ where: { id: created.aiConfigId } });
      if (created.rubricVersionId) await db.rubricCriterion.deleteMany({ where: { rubricVersionId: created.rubricVersionId } });
      if (created.rubricVersionId) await db.rubricVersion.deleteMany({ where: { id: created.rubricVersionId } });
      if (created.rubricId) await db.rubric.deleteMany({ where: { id: created.rubricId } });
      if (created.entitlementId) await db.userEntitlement.deleteMany({ where: { id: created.entitlementId } });
      if (created.planId) await db.servicePlan.deleteMany({ where: { id: created.planId } });
      if (created.topicId) await db.topic.deleteMany({ where: { id: created.topicId } });
      if (created.positionId) await db.jobPosition.deleteMany({ where: { id: created.positionId } });
      await db.authSession.deleteMany({ where: { accountId: { in: accountIds } } });
      await db.userProfile.deleteMany({ where: { id: { in: [userId, otherId].filter(Boolean) } } });
      await db.adminProfile.deleteMany({ where: { id: { in: [adminId, adminTwoId].filter(Boolean) } } });
      await db.account.deleteMany({ where: { id: { in: accountIds } } });
    }
    await app?.close();
  });

  describe('authorization', () => {
    it('requires a session and the matching role on every endpoint', async () => {
      await http().post('/feedback').send({ type: 'GENERAL', content: 'x' }).expect(401);
      await http().get('/feedback/mine').expect(401);
      await http().get('/admin/feedback').expect(401);
      await http().get('/admin/dashboard').expect(401);

      await asAdmin(http().post('/feedback').send({ type: 'GENERAL', content: 'x' })).expect(403);
      await asAdmin(http().get('/feedback/mine')).expect(403);
      await asUser(http().get('/admin/feedback')).expect(403);
      await asUser(http().get(`/admin/feedback/${randomUUID()}`)).expect(403);
      await asUser(http().patch(`/admin/feedback/${randomUUID()}`).send({ status: 'IN_PROGRESS' })).expect(403);
      await asUser(http().get('/admin/dashboard')).expect(403);
    });

    it('lists only the caller\'s own feedback', async () => {
      const own = await submit({ type: 'GENERAL', content: `${marker} của tôi ${randomUUID()}` }).expect(201);
      const theirs = await submit({ type: 'GENERAL', content: `${marker} của người khác ${randomUUID()}` }, otherToken).expect(201);
      const mine = await asUser(http().get('/feedback/mine?pageSize=50')).expect(200);
      const ids = mine.body.items.map((row: { id: string }) => row.id);
      expect(ids).toContain(own.body.id);
      expect(ids).not.toContain(theirs.body.id);
    });
  });

  describe('creating feedback', () => {
    it('rejects blank, oversize and inconsistent submissions without creating rows', async () => {
      const before = await feedbackCount({ userProfileId: userId });
      for (const body of [
        { type: 'GENERAL', content: '   \n  ' },
        { type: 'GENERAL', content: 'a'.repeat(4001) },
        { type: 'BUG', content: 'x' },
        { type: 'PROBLEM', content: 'thiếu bài toán' },
        { type: 'QUESTION', content: 'thiếu câu hỏi' },
        { type: 'PROBLEM', content: 'sai ngữ cảnh', problemId: publishedProblemId, questionId: ownQuestionId },
        { type: 'GENERAL', content: 'chung nhưng có bài toán', problemId: publishedProblemId },
        { type: 'GENERAL', content: 'extra field', userProfileId: otherId },
      ]) {
        await submit(body).expect(400);
      }
      expect(await feedbackCount({ userProfileId: userId })).toBe(before);
    });

    it('accepts only published problems', async () => {
      const response = await submit({ type: 'PROBLEM', content: `${marker} bài nháp`, problemId: draftProblemId }).expect(400);
      expect(JSON.stringify(response.body.message)).toContain('problemId');
      expect(await feedbackCount({ problemId: draftProblemId })).toBe(0);
      const ok = await submit({ type: 'PROBLEM', content: `${marker} bài công khai`, problemId: publishedProblemId }).expect(201);
      expect(ok.body).toMatchObject({ type: 'PROBLEM', status: 'OPEN', duplicate: false });
      expect(ok.body.referenceCode).toMatch(/^PH-[0-9A-F]{8}$/);
    });

    it('never attaches a question from someone else\'s session', async () => {
      const content = `${marker} câu hỏi của người khác`;
      const refused = await submit({ type: 'QUESTION', content, questionId: foreignQuestionId }).expect(400);
      expect(JSON.stringify(refused.body.message)).toContain('questionId');
      await submit({ type: 'QUESTION', content, questionId: randomUUID() }).expect(400);
      await asUser(http().get(`/feedback/questions/${foreignQuestionId}`)).expect(404);
      expect(await feedbackCount({ questionId: foreignQuestionId })).toBe(0);

      const own = await submit({ type: 'QUESTION', content: `${marker} câu hỏi của tôi`, questionId: ownQuestionId }).expect(201);
      expect(own.body.status).toBe('OPEN');
      expect(await feedbackCount({ questionId: ownQuestionId, userProfileId: userId })).toBe(1);
      await asUser(http().get(`/feedback/questions/${ownQuestionId}`)).expect(200);
    });

    it('returns the existing row for repeated and concurrent submits with the same request key only', async () => {
      const content = `${marker} gửi trùng ${randomUUID()}`;
      const body = { requestKey: randomUUID(), type: 'PROBLEM', content, problemId: publishedProblemId };
      const first = await submit(body).expect(201);
      const again = await submit(body).expect(201);
      expect(again.body.id).toBe(first.body.id);
      expect(again.body.duplicate).toBe(true);

      const burstKey = randomUUID();
      const burstContent = `${marker} bấm nhiều lần ${randomUUID()}`;
      const burst = await Promise.all(Array.from({ length: 6 }, () => submit({ requestKey: burstKey, type: 'GENERAL', content: burstContent })));
      expect(new Set(burst.map((response) => response.body.id)).size).toBe(1);
      expect(await feedbackCount({ userProfileId: userId, content: burstContent })).toBe(1);

      // A new key is a new submission, even with identical content.
      const sameContentNewKey = await submit({ ...body, requestKey: randomUUID() }).expect(201);
      expect(sameContentNewKey.body.id).not.toBe(first.body.id);
      // The key is scoped to the sender.
      const otherUser = await submit(body, otherToken).expect(201);
      expect(otherUser.body.id).not.toBe(first.body.id);
    });
  });

  describe('handling feedback', () => {
    it('requires a resolution for final states and walks the allowed transitions', async () => {
      const id = await newFeedbackId();
      const original = await db.userFeedback.findUniqueOrThrow({ where: { id } });
      const patch = (body: Record<string, unknown>) => ({
        // The revision is read at call time, so each step sends the revision currently stored.
        expect: async (status: number) => {
          const { revision } = await db.userFeedback.findUniqueOrThrow({ where: { id } });

          return asAdmin(http().patch(`/admin/feedback/${id}`).send({ expectedRevision: revision, ...body })).expect(status);
        },
      });

      await patch({ status: 'RESOLVED' }).expect(400);
      await patch({ status: 'REJECTED', resolutionResult: '   ' }).expect(400);
      await patch({ status: 'DONE' }).expect(400);
      await patch({ status: 'OPEN' }).expect(400);
      await patch({ status: 'IN_PROGRESS', content: 'đổi nội dung' }).expect(400);
      expect((await db.userFeedback.findUniqueOrThrow({ where: { id } })).status).toBe('OPEN');

      const progress = await patch({ status: 'IN_PROGRESS' }).expect(200);
      expect(progress.body).toMatchObject({ status: 'IN_PROGRESS', resolvedAt: null, assignedAdmin: { id: adminId } });

      const resolved = await patch({ status: 'RESOLVED', resolutionResult: '  Đã sửa  ' }).expect(200);
      expect(resolved.body).toMatchObject({ status: 'RESOLVED', resolutionResult: 'Đã sửa' });
      expect(resolved.body.resolvedAt).not.toBeNull();

      // Finished items cannot jump straight back to "Mới tiếp nhận" or to the same final state.
      await patch({ status: 'OPEN' }).expect(400);
      await patch({ status: 'RESOLVED', resolutionResult: 'lại' }).expect(400);

      const reopened = await patch({ status: 'IN_PROGRESS' }).expect(200);
      expect(reopened.body).toMatchObject({ status: 'IN_PROGRESS', resolvedAt: null });

      const after = await db.userFeedback.findUniqueOrThrow({ where: { id } });
      expect(after).toMatchObject({ content: original.content, userProfileId: original.userProfileId, type: original.type });
      expect(after.assignedAdminProfileId).toBe(adminId);
    });

    it('refuses a stale revision with 409 even when the status is unchanged, keeping the other admin\'s update', async () => {
      const id = await newFeedbackId();
      const adminTwoToken = await login(`fb-admin2-${runId}@example.com`);
      await http()
        .patch(`/admin/feedback/${id}`)
        .set('Authorization', `Bearer ${adminTwoToken}`)
        .send({ status: 'IN_PROGRESS', expectedRevision: 1, resolutionResult: 'Đang kiểm tra bản của quản trị viên 2' })
        .expect(200);

      // Same status as the stored row, but the revision the first admin saw is out of date.
      const stale = await asAdmin(
        http().patch(`/admin/feedback/${id}`).send({ status: 'IN_PROGRESS', expectedRevision: 1, resolutionResult: 'Ghi đè' }),
      ).expect(409);
      expect(JSON.stringify(stale.body.message)).toContain('quản trị viên khác');
      const row = await db.userFeedback.findUniqueOrThrow({ where: { id } });
      expect(row).toMatchObject({ status: 'IN_PROGRESS', resolutionResult: 'Đang kiểm tra bản của quản trị viên 2', revision: 2, assignedAdminProfileId: adminTwoId });
    });

    it('lets exactly one of two simultaneous decisions win', async () => {
      const id = await newFeedbackId();
      const send = (status: 'RESOLVED' | 'REJECTED') =>
        asAdmin(http().patch(`/admin/feedback/${id}`).send({ status, expectedRevision: 1, resolutionResult: `kết luận ${status}` }));
      const [a, b] = await Promise.all([send('RESOLVED'), send('REJECTED')]);
      expect([a.status, b.status].sort((x, y) => x - y)).toEqual([200, 409]);
      const winner = a.status === 200 ? 'RESOLVED' : 'REJECTED';
      const row = await db.userFeedback.findUniqueOrThrow({ where: { id } });
      expect(row.status).toBe(winner);
      expect(row.revision).toBe(2);
      expect(row.resolutionResult).toBe(`kết luận ${winner}`);
    });

    it('shows sender, related problem and question to admins and filters the list', async () => {
      const problemItem = await submit({ type: 'PROBLEM', content: `${marker} chi tiết bài toán ${randomUUID()}`, problemId: publishedProblemId }).expect(201);
      const questionItem = await submit({ type: 'QUESTION', content: `${marker} chi tiết câu hỏi ${randomUUID()}`, questionId: ownQuestionId }).expect(201);

      const detail = await asAdmin(http().get(`/admin/feedback/${problemItem.body.id}`)).expect(200);
      expect(detail.body).toMatchObject({
        sender: { id: userId, fullName: 'Người dùng user', email: `fb-user-${runId}@example.com` },
        problem: { id: publishedProblemId },
        question: null,
      });
      const questionDetail = await asAdmin(http().get(`/admin/feedback/${questionItem.body.id}`)).expect(200);
      expect(questionDetail.body.question.content).toContain('Câu hỏi kiểm thử');
      await asAdmin(http().get(`/admin/feedback/${randomUUID()}`)).expect(404);

      const byType = await asAdmin(http().get(`/admin/feedback?type=QUESTION&q=${encodeURIComponent(marker)}&pageSize=100`)).expect(200);
      expect(byType.body.items.length).toBeGreaterThan(0);
      expect(byType.body.items.every((row: { type: string }) => row.type === 'QUESTION')).toBe(true);
      expect(byType.body.items.some((row: { id: string }) => row.id === questionItem.body.id)).toBe(true);

      const byReference = await asAdmin(http().get(`/admin/feedback?q=${problemItem.body.referenceCode}`)).expect(200);
      expect(byReference.body.items.some((row: { id: string }) => row.id === problemItem.body.id)).toBe(true);

      const today = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
      const inRange = await asAdmin(http().get(`/admin/feedback?from=${today}&to=${today}&q=${encodeURIComponent(marker)}`)).expect(200);
      expect(inRange.body.total).toBeGreaterThan(0);
      const past = await asAdmin(http().get(`/admin/feedback?from=2001-01-01&to=2001-01-02&q=${encodeURIComponent(marker)}`)).expect(200);
      expect(past.body.total).toBe(0);
      await asAdmin(http().get('/admin/feedback?from=2026-05-02&to=2026-05-01')).expect(400);
      await asAdmin(http().get('/admin/feedback?status=NOPE')).expect(400);
    });
  });

  describe('dashboard', () => {
    it('validates the date range', async () => {
      const get = (query: string) => asAdmin(http().get(`/admin/dashboard${query}`));
      await get('?from=2026-05-02&to=2026-05-01').expect(400);
      await get('?from=2026-02-30&to=2026-03-01').expect(400);
      await get('?from=hom-qua').expect(400);
      await get('?from=2001-01-01&to=2002-01-02').expect(400);
      const widest = await get('?from=2001-01-01&to=2002-01-01').expect(200);
      expect(widest.body.range.days).toBe(366);
      expect(widest.body.sessionsPerDay).toHaveLength(366);
      const single = await get('?from=2001-03-10&to=2001-03-10').expect(200);
      expect(single.body.range).toEqual({ from: '2001-03-10', to: '2001-03-10', days: 1 });
    });

    it('defaults to the last 30 days', async () => {
      const response = await asAdmin(http().get('/admin/dashboard')).expect(200);
      expect(response.body.range.days).toBe(30);
      expect(response.body.range.to).toBe(new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10));
      expect(response.body.users.total).toBeGreaterThanOrEqual(2);
      expect(response.body.feedback.awaiting).toBe(response.body.feedback.open + response.body.feedback.inProgress);
    });

    it('does not count READY sessions as taken and never averages FAILED reports as zero', async () => {
      await makeSession(userId, { status: 'READY', createdAt: PAST_NOON });
      await makeSession(userId, { status: 'ACTIVE', createdAt: PAST_NOON });
      const completedOne = await makeSession(userId, { status: 'COMPLETED', createdAt: PAST_NOON });
      const completedTwo = await makeSession(userId, { status: 'COMPLETED', createdAt: PAST_NOON });
      const failed = await makeSession(userId, { status: 'COMPLETED', createdAt: PAST_NEXT_DAY });
      await makeReport(completedOne.id, 'READY', '80');
      await makeReport(completedTwo.id, 'READY', '60');
      await makeReport(failed.id, 'FAILED');

      const response = await asAdmin(http().get('/admin/dashboard?from=2001-03-09&to=2001-03-11')).expect(200);
      expect(response.body.sessions).toEqual({ total: 5, taken: 4, byStatus: { READY: 1, ACTIVE: 1, COMPLETED: 3 } });
      expect(response.body.sessionsPerDay).toEqual([
        { date: '2001-03-09', count: 0 },
        { date: '2001-03-10', count: 3 },
        { date: '2001-03-11', count: 1 },
      ]);
      expect(response.body.reports).toEqual({
        total: 3,
        byStatus: { PENDING: 0, PROCESSING: 0, READY: 2, FAILED: 1 },
        scoredCount: 2,
        averageScore: 70,
      });

      const empty = await asAdmin(http().get('/admin/dashboard?from=2001-03-01&to=2001-03-02')).expect(200);
      expect(empty.body.sessions).toEqual({ total: 0, taken: 0, byStatus: { READY: 0, ACTIVE: 0, COMPLETED: 0 } });
      expect(empty.body.reports.averageScore).toBeNull();
    });

    it('reports a failing region as an error without blanking the others', async () => {
      const service = app.get(AdminDashboardService);
      const spy = vi.spyOn(service, 'usersRegion').mockRejectedValueOnce(new Error('simulated outage'));
      const response = await asAdmin(http().get('/admin/dashboard?from=2001-03-09&to=2001-03-11')).expect(200);
      spy.mockRestore();
      expect(response.body.users).toEqual({ error: true });
      expect(response.body.sessions.total).toBe(5);
      expect(response.body.problems.published).toBeGreaterThanOrEqual(1);
    });
  });
});
