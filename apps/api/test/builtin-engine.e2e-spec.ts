import { randomUUID } from 'node:crypto';

import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { analyzeCv, analyzeQuestionnaire } from '../src/ai/builtin/profiles.js';
import { builtinEvaluation, discussionHint, missingPoints, parseRubric } from '../src/ai/builtin/coaching.js';
import { LocalKnowledgeService } from '../src/ai/builtin/local-knowledge.service.js';
import { knowledgeByTopic } from '../prisma/knowledge/index.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { useAiProvider } from './ai-fixtures.js';

const runId = randomUUID().slice(0, 8);
const password = 'Builtin-Passw0rd';
const SOLUTION = 'a, b = map(int, input().split())\nprint(a + b)\n';

const QUESTIONS = [0, 1, 2].map((index) => ({
  question: `BE ${runId} câu ${index}: nêu đặc điểm của stack và queue?`,
  keyPoints: ['Stack là LIFO', 'Queue là FIFO'],
  keyPointTerms: [['lifo', 'vào sau ra trước'], ['fifo', 'vào trước ra trước']],
  referenceAnswer: 'Stack vào sau ra trước, queue vào trước ra trước.',
}));

describe('Built-in engine: no external AI at all', () => {
  let app: INestApplication;
  let db: PrismaService;
  let restoreAi: () => Promise<void>;
  let token = '';
  let sessionId = '';
  const ids: Record<string, string> = {};

  const http = () => request(app.getHttpServer());
  const as = () => ({ Authorization: `Bearer ${token}` });
  const state = async () => (await http().get(`/interview/sessions/${sessionId}`).set(as()).expect(200)).body;
  const answer = (questionId: string, body: Record<string, unknown>) =>
    http().post(`/interview/sessions/${sessionId}/answers`).set(as()).send({ questionId, requestKey: randomUUID(), ...body }).expect(200);
  const hint = async (questionId: string) => {
    const result = await http().post(`/interview/sessions/${sessionId}/hints`).set(as()).send({ questionId, requestKey: randomUUID(), draft: '' }).expect(200);

    return (result.body.entries as { type: string; hint?: { content: string } }[]).filter((entry) => entry.type === 'HINT').at(-1)!.hint!.content;
  };

  beforeAll(async () => {
    // Nothing is configured to reach an AI: any call that left the server would fail.
    delete process.env['AI_BASE_URL'];
    delete process.env['AI_API_KEY'];

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    db = app.get(PrismaService);
    restoreAi = await useAiProvider(db, 'builtin');

    const passwordHash = await hashPassword(password);
    const admin = await db.account.create({
      data: { email: `kb-admin-${runId}@example.com`, passwordHash, role: 'ADMIN', adminProfile: { create: { fullName: 'BE admin' } } },
    });
    const user = await db.account.create({
      data: { email: `kb-user-${runId}@example.com`, passwordHash, role: 'USER', userProfile: { create: { fullName: 'BE user' } } },
    });
    const topic = await db.topic.create({ data: { name: `BE topic ${runId}`, description: 'x' } });
    const position = await db.jobPosition.create({ data: { name: `BE position ${runId}` } });
    const problem = await db.codingProblem.create({
      data: {
        topicId: topic.id,
        jobPositionId: position.id,
        title: `BE sum ${runId}`,
        description: 'Đọc hai số và in tổng.',
        difficulty: 'EASY',
        status: 'PUBLISHED',
        lastEditorId: admin.id,
        hints: ['Gợi ý một của bài', 'Gợi ý hai của bài', 'Gợi ý ba của bài'],
        approach: 'Tách hai số rồi cộng.',
        solutions: { create: [{ language: 'python', sourceCode: SOLUTION }] },
        testCases: {
          create: [
            { sequence: 1, visibility: 'SAMPLE', inputData: '1 2', expectedOutput: '3', timeLimitMs: 2000, memoryLimitKb: 262144 },
            { sequence: 2, visibility: 'HIDDEN', inputData: '5 7', expectedOutput: '12', timeLimitMs: 2000, memoryLimitKb: 262144 },
          ],
        },
      },
    });
    const plan = await db.servicePlan.create({
      data: { code: `BE_${runId}`, name: 'BE plan', publishedPrice: 0, currencyCode: 'VND', benefits: 'x', adminId: admin.id },
    });

    await db.userEntitlement.create({ data: { userProfileId: user.id, servicePlanId: plan.id, startsAt: new Date(Date.now() - 1000), sessionLimit: 1, hintLimit: 3 } });

    for (const item of QUESTIONS) {
      await db.knowledgeQuestion.create({ data: { topicId: topic.id, difficulty: 'EASY', ...item } });
    }

    Object.assign(ids, { admin: admin.id, user: user.id, topic: topic.id, position: position.id, problem: problem.id, plan: plan.id });
    token = (await http().post('/auth/login').send({ email: user.email, password }).expect(200)).body.accessToken as string;
  }, 60_000);

  afterAll(async () => {
    const accounts = [ids['admin'], ids['user']].filter(Boolean) as string[];
    const sessions = await db.interviewSession.findMany({ where: { userProfileId: { in: accounts } }, select: { id: true } });
    const sessionIds = sessions.map((row) => row.id);
    const entries = await db.conversationEntry.findMany({ where: { sessionId: { in: sessionIds } }, select: { id: true } });
    const entryIds = entries.map((row) => row.id);
    const reports = await db.evaluationReport.findMany({ where: { sessionId: { in: sessionIds } }, select: { id: true } });
    const runs = await db.codeExecutionRun.findMany({ where: { answerId: { in: entryIds } }, select: { id: true } });

    await db.optimizationSuggestion.deleteMany({ where: { answerId: { in: entryIds } } });
    await db.codeExecutionTestResult.deleteMany({ where: { executionRunId: { in: runs.map((row) => row.id) } } });
    await db.codeExecutionRun.deleteMany({ where: { id: { in: runs.map((row) => row.id) } } });
    await db.criterionScore.deleteMany({ where: { reportId: { in: reports.map((row) => row.id) } } });
    await db.evaluationReport.deleteMany({ where: { id: { in: reports.map((row) => row.id) } } });
    await db.interviewFeedback.deleteMany({ where: { id: { in: entryIds } } });
    await db.interviewHint.deleteMany({ where: { id: { in: entryIds } } });
    await db.interviewAnswer.deleteMany({ where: { id: { in: entryIds } } });
    await db.interviewQuestion.deleteMany({ where: { id: { in: entryIds } } });
    await db.conversationEntry.deleteMany({ where: { id: { in: entryIds } } });
    await db.interviewUsage.deleteMany({ where: { sessionId: { in: sessionIds } } });
    await db.interviewSession.deleteMany({ where: { id: { in: sessionIds } } });
    await db.knowledgeQuestion.deleteMany({ where: { topicId: ids['topic'] } });
    await db.userEntitlement.deleteMany({ where: { userProfileId: { in: accounts } } });
    await db.problemSolution.deleteMany({ where: { problemId: ids['problem'] } });
    await db.codingProblem.updateMany({ where: { id: ids['problem'] }, data: { status: 'DRAFT' } });
    await db.testCase.deleteMany({ where: { problemId: ids['problem'] } });
    await db.codingProblem.deleteMany({ where: { id: ids['problem'] } });
    await db.servicePlan.deleteMany({ where: { id: ids['plan'] } });
    await db.topic.deleteMany({ where: { id: ids['topic'] } });
    await db.jobPosition.deleteMany({ where: { id: ids['position'] } });
    await db.authSession.deleteMany({ where: { accountId: { in: accounts } } });
    await db.userProfile.deleteMany({ where: { id: { in: accounts } } });
    await db.adminProfile.deleteMany({ where: { id: { in: accounts } } });
    await db.account.deleteMany({ where: { id: { in: accounts } } });
    await restoreAi();
    await app.close();
  }, 90_000);

  it('runs a whole interview and writes the report with no AI configured', async () => {
    const created = await http()
      .post('/interview/sessions')
      .set(as())
      .send({ topicId: ids['topic'], positionId: ids['position'], difficulty: 'EASY', durationMinutes: 30 })
      .expect(201);

    sessionId = created.body.id;

    const started = await http().post(`/interview/sessions/${sessionId}/start`).set(as()).expect(200);

    expect(started.body.aiError).toBeNull();

    const first = (await state()).pendingQuestionId as string;

    // Discussion hint with nothing written: an outline of how to answer, naming no idea.
    expect(await hint(first)).toContain('phác dàn ý');

    await answer(first, { content: 'Stack hoạt động kiểu LIFO.' });

    const afterFirst = await http().post(`/interview/sessions/${sessionId}/advance`).set(as()).expect(200);
    const code = afterFirst.body.entries.findLast((entry: { type: string }) => entry.type === 'QUESTION');

    expect(code.question.type).toBe('CODE');
    // Coding hint: the stored hints of the problem, in order; the second request gets the second hint.
    expect(await hint(code.id)).toBe('Gợi ý hai của bài');

    await answer(code.id, { content: 'Tách hai số rồi cộng.', language: 'python', sourceCode: SOLUTION });

    const third = (await http().post(`/interview/sessions/${sessionId}/advance`).set(as()).expect(200)).body.pendingQuestionId as string;

    await answer(third, { content: 'Stack là LIFO còn queue là FIFO.' });
    await http().post(`/interview/sessions/${sessionId}/advance`).set(as()).expect(200);
    await http().post(`/interview/sessions/${sessionId}/submit`).set(as()).expect(200);

    let body: {
      report: { status: string; totalScore: number; summary: string; improvements: string };
      codeResults: { answerId: string; counts: { passed: number; total: number } }[];
      criteria: unknown[];
    } | null = null;

    for (let attempt = 0; attempt < 60; attempt += 1) {
      body = (await http().get(`/interview/sessions/${sessionId}/report`).set(as()).expect(200)).body;

      if (body?.report && ['READY', 'FAILED'].includes(body.report.status)) break;

      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    expect(body?.report.status).toBe('READY');
    expect(body?.report.summary).toContain('bộ chấm tích hợp');
    expect(body?.codeResults[0]?.counts).toMatchObject({ passed: 2, total: 2 });
    expect(body?.criteria).toHaveLength(5);
    // Every test passed (correctness 100%) and 3 of 4 key points were stated, so the score is high but not full.
    expect(body!.report.totalScore).toBeGreaterThan(60);
    expect(body!.report.totalScore).toBeLessThan(100);
    expect(body!.report.improvements).toContain('Các ý chính chưa nêu');

    const optimization = await http()
      .post(`/interview/sessions/${sessionId}/optimizations`)
      .set(as())
      .send({ answerId: body!.codeResults[0]!.answerId, requestKey: randomUUID() })
      .expect(200);

    expect(optimization.body).toMatchObject({ status: 'READY', suggestedSourceCode: SOLUTION });
    expect(optimization.body.explanation).toContain('Tách hai số rồi cộng.');
  }, 180_000);

  it('answers programming and system questions from the knowledge bank and the project document', async () => {
    const ask = async (question: string) => (await http().post('/assistant/ask').set(as()).send({ question }).expect(200)).body as { answer: string; source: string; aiError: string | null };

    const closure = await ask('Closure trong JavaScript là gì?');

    expect(closure).toMatchObject({ source: 'LOCAL', aiError: null });
    expect(closure.answer).toContain('Theo ngân hàng kiến thức');
    expect(closure.answer.toLowerCase()).toContain('closure');

    const expiry = await ask('Hết lượt phỏng vấn thì có phải đăng ký lại không?');

    expect(expiry.answer).toContain('không cần đăng ký lại tài khoản');

    const none = await ask('Thời tiết hôm nay ở Hà Nội thế nào?');

    expect(none.answer).toContain('chưa tìm thấy');
  });
});

describe('Built-in engine: retrieval quality', () => {
  let app: INestApplication;
  let local: LocalKnowledgeService;

  beforeAll(async () => {
    app = (await Test.createTestingModule({ imports: [AppModule] }).compile()).createNestApplication();
    await app.init();
    local = app.get(LocalKnowledgeService);
  }, 60_000);

  afterAll(async () => {
    await app.close();
  });

  it('finds every curated question when it is asked in its own words', async () => {
    const bank = await app.get(PrismaService).knowledgeQuestion.findMany({ where: { isActive: true, topic: { name: { in: Object.keys(knowledgeByTopic) } } }, select: { question: true } });
    const misses: string[] = [];

    for (const { question } of bank) {
      const result = await local.answer(question);

      if (result.kind !== 'KNOWLEDGE' || !result.text.includes(`"${question}"`)) misses.push(question);
    }

    expect(bank.length).toBeGreaterThanOrEqual(135);
    expect(misses).toEqual([]);
  }, 120_000);

  it('sends each system question to the section that answers it, with or without diacritics', async () => {
    const cases: [string, string][] = [
      ['Một phiên phỏng vấn gồm mấy câu?', 'Một phiên phỏng vấn diễn ra thế nào'],
      ['Điểm được tính như thế nào?', 'Chấm điểm và báo cáo'],
      ['Gợi ý được dùng tối đa mấy lần?', 'Gợi ý trong phiên'],
      ['Hết lượt phỏng vấn thì có phải đăng ký lại không?', 'Gói dịch vụ, lượt phỏng vấn và hết hạn'],
      ['Hỗ trợ những ngôn ngữ lập trình nào?', 'Chạy mã và ngôn ngữ hỗ trợ'],
      ['Tải CV lên được những định dạng nào?', 'CV và phiếu khảo sát'],
      ['mat khau duoc luu nhu the nao', 'Tài khoản và bảo mật'],
      ['Khi AI hết tiền thì hệ thống làm sao?', 'Khi AI lỗi, hết tiền hoặc chưa cấu hình'],
      ['Quản trị viên duyệt bản nháp AI ở đâu?', 'Khu vực quản trị'],
    ];
    const wrong: string[] = [];

    for (const [question, title] of cases) {
      const result = await local.answer(question);

      if (result.kind !== 'PROJECT' || !result.text.startsWith(title)) wrong.push(`${question} -> ${result.text.slice(0, 60)}`);
    }

    expect(wrong).toEqual([]);
  });

  it('says so instead of guessing when the question is outside what it knows', async () => {
    for (const question of ['Thời tiết hôm nay thế nào?', 'xin chào', 'Giá vàng hôm nay bao nhiêu?']) {
      expect((await local.answer(question)).kind, question).toBe('NONE');
    }
  });
});

describe('Built-in engine: rules', () => {
  it('reads skills, schools and roles from a CV and states that it is keyword extraction', () => {
    const cv = [
      'Nguyen Van A',
      'Kỹ năng: TypeScript, Node.js, NestJS, PostgreSQL, Docker, C++, Git',
      '2022 - nay Backend Developer tại Công ty X',
      'Xây dựng API cho hệ thống thanh toán',
      'Đại học Công nghệ Thông tin, GPA 3.4',
    ].join('\n');
    const result = analyzeCv(cv) as { skills: string[]; education: string[]; experience: { role: string; detail: string }[]; interviewFocus: string[]; summary: string };

    expect(result.skills).toEqual(expect.arrayContaining(['TypeScript', 'Node.js', 'NestJS', 'PostgreSQL', 'Docker', 'Git', 'C++']));
    expect(result.skills).not.toContain('Java');
    expect(result.education[0]).toContain('Đại học');
    expect(result.experience[0]).toMatchObject({ role: expect.stringContaining('Backend Developer'), detail: 'Xây dựng API cho hệ thống thanh toán' });
    expect(result.interviewFocus.join(' ')).toContain('Cơ sở dữ liệu và SQL');
    expect(result.summary).toContain('trích tự động');
  });

  it('summarises only what the questionnaire states', () => {
    const result = analyzeQuestionnaire(JSON.stringify({ level: 'JUNIOR', yearsExperience: 1, languages: ['Python', 'JavaScript'], strengths: 'Làm việc nhóm', goals: 'Đậu phỏng vấn backend', weeklyHours: 10 })) as {
      summary: string;
      skills: string[];
      interviewFocus: string[];
    };

    expect(result.skills).toEqual(['Python', 'JavaScript']);
    expect(result.summary).toContain('1 năm kinh nghiệm');
    expect(result.summary).toContain('10 giờ mỗi tuần');
    expect(result.interviewFocus[0]).toContain('Mảng và chuỗi');
  });

  it('gives more away with each hint and never claims a point that was already made', () => {
    const missing = ['Stack là LIFO, vào sau ra trước', 'Queue là FIFO'];

    expect(discussionHint(missing, 1, '', 'Stack dùng để lưu lịch sử.')).toContain('Bạn còn 2 ý chính');
    expect(discussionHint(missing, 1, '', 'Stack dùng để lưu lịch sử.')).not.toContain('vào sau ra trước');
    expect(discussionHint(missing, 2)).toContain('Stack là LIFO');
    expect(discussionHint(missing, 3)).toContain('Stack là LIFO, vào sau ra trước');
    expect(discussionHint([], 1)).toContain('đã nêu đủ');
  });

  it('opens a discussion hint with how the question is answered, part by part, without naming an idea', () => {
    const missing = ['Stack là LIFO, vào sau ra trước'];
    const question = 'Stack khác queue thế nào? Khi nào nên dùng từng loại?';
    const outline = discussionHint(missing, 1, question, '');
    const steered = discussionHint(missing, 1, question, 'Stack lưu lịch sử.');

    expect(outline).toContain('phác dàn ý');
    expect(outline).toContain('Câu hỏi có 2 phần');
    expect(steered).toContain('Đây là câu so sánh');
    expect(`${outline} ${steered}`).not.toContain('LIFO');
    expect(discussionHint(missing, 1, 'Stack là gì?', 'Là một cấu trúc.')).toContain('Đây là câu định nghĩa');
  });

  it('scores from measurements: full tests but partial coverage keeps communication below full', () => {
    const rubric = '- CORRECTNESS | Đúng | d | điểm tối đa 10\n- COMMUNICATION | Giao tiếp | d | điểm tối đa 10\n- PROBLEM_SOLVING | Tư duy | d | điểm tối đa 10';
    const reference = ['Câu thảo luận 1: q', 'Đã nêu 1/2 ý chính (đối chiếu tự động, đáng tin cậy):', '- a', 'Chưa nêu:', '- Ý còn thiếu một', '- Ý còn thiếu hai', 'Đáp án tham chiếu: x'].join('\n');
    const result = builtinEvaluation(parseRubric(rubric), { testRatio: 1, coverageRatio: 0.5, hintsUsed: 2 }, reference) as {
      criteria: { code: string; score: number }[];
      improvements: string;
      recommendations: string;
    };
    const score = (code: string) => result.criteria.find((row) => row.code === code)!.score;

    expect(score('CORRECTNESS')).toBe(10);
    expect(score('COMMUNICATION')).toBeLessThan(5);
    expect(score('PROBLEM_SOLVING')).toBeLessThan(score('CORRECTNESS'));
    expect(missingPoints(reference)).toEqual(['Ý còn thiếu một', 'Ý còn thiếu hai']);
    expect(result.improvements).toContain('Ý còn thiếu một');
    expect(result.recommendations).toContain('Ôn lại: Ý còn thiếu hai');
  });
});
