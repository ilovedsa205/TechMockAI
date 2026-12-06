import { randomUUID } from 'node:crypto';

import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { diagnose } from '../src/problems/practice-diagnosis.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const runId = randomUUID().slice(0, 8);
const password = 'Practice-Passw0rd';

const ADD_JS = `const [a, b] = require('fs').readFileSync(0, 'utf8').trim().split(' ').map(Number);\nconsole.log(a + b);`;
const WRONG_JS = `console.log(0);`;

// The same "a + b" program in every supported language.
const ADD_BY_LANGUAGE: Record<string, string> = {
  javascript: ADD_JS,
  typescript: `import { readFileSync } from 'node:fs';\nconst [a, b]: number[] = readFileSync(0, 'utf8').trim().split(' ').map(Number);\nconsole.log(a + b);`,
  python: `a, b = map(int, input().split())\nprint(a + b)`,
  java: `import java.util.*;\npublic class Main {\n  public static void main(String[] args) {\n    Scanner in = new Scanner(System.in);\n    long a = in.nextLong(), b = in.nextLong();\n    System.out.println(a + b);\n  }\n}`,
  cpp: `#include <iostream>\nint main() { long long a, b; std::cin >> a >> b; std::cout << a + b << "\\n"; }`,
  c: `#include <stdio.h>\nint main(void) { long long a, b; scanf("%lld %lld", &a, &b); printf("%lld\\n", a + b); return 0; }`,
};

describe('Practice runs on the problem page', () => {
  let app: INestApplication;
  let db: PrismaService;
  let token = '';
  const ids: Record<string, string> = {};

  const http = () => request(app.getHttpServer());
  const auth = () => ({ Authorization: `Bearer ${token}` });
  const run = (body: object, problemId = ids['problem']) => http().post(`/problems/${problemId}/practice`).set(auth()).send(body);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    db = app.get(PrismaService);

    const passwordHash = await hashPassword(password);
    const admin = await db.account.create({
      data: { email: `pr-admin-${runId}@example.com`, passwordHash, role: 'ADMIN', adminProfile: { create: { fullName: 'PR admin' } } },
    });
    const user = await db.account.create({
      data: { email: `pr-user-${runId}@example.com`, passwordHash, role: 'USER', userProfile: { create: { fullName: 'PR user' } } },
    });
    const topic = await db.topic.create({ data: { name: `PR topic ${runId}`, description: 'x' } });
    const position = await db.jobPosition.create({ data: { name: `PR position ${runId}` } });
    const make = (title: string, status: 'PUBLISHED' | 'DRAFT') =>
      db.codingProblem.create({
        data: {
          topicId: topic.id,
          jobPositionId: position.id,
          title: `${title} ${runId}`,
          description: 'Cộng hai số.',
          difficulty: 'EASY',
          status,
          lastEditorId: admin.id,
          hints: ['Gợi ý một', 'Gợi ý hai', 'Gợi ý ba'],
          approach: 'Đọc hai số và in tổng.',
          solutions: { create: [{ language: 'python', sourceCode: 'print(1)' }, { language: 'javascript', sourceCode: 'console.log(1)' }] },
          testCases: {
            create: [
              { sequence: 1, visibility: 'SAMPLE', inputData: '1 2', expectedOutput: '3', timeLimitMs: 2000, memoryLimitKb: 262144 },
              { sequence: 2, visibility: 'HIDDEN', label: 'Dữ liệu lớn: kiểm tra độ phức tạp thuật toán', inputData: '40 2', expectedOutput: '42', timeLimitMs: 2000, memoryLimitKb: 262144 },
              { sequence: 3, visibility: 'HIDDEN', inputData: '5 5', expectedOutput: '10', timeLimitMs: 2000, memoryLimitKb: 262144, isActive: false },
            ],
          },
        },
      });
    const published = await make('PR add', 'PUBLISHED');
    const draft = await make('PR draft', 'DRAFT');

    Object.assign(ids, { admin: admin.id, user: user.id, topic: topic.id, position: position.id, problem: published.id, draft: draft.id });

    const login = await http().post('/auth/login').send({ email: user.email, password }).expect(200);

    token = login.body.accessToken as string;
  }, 60_000);

  afterAll(async () => {
    await db.codingProblem.updateMany({ where: { topicId: ids['topic'] }, data: { status: 'DRAFT' } });
    await db.problemSolution.deleteMany({ where: { problem: { topicId: ids['topic'] } } });
    await db.testCase.deleteMany({ where: { problem: { topicId: ids['topic'] } } });
    await db.codingProblem.deleteMany({ where: { topicId: ids['topic'] } });
    await db.topic.deleteMany({ where: { id: ids['topic'] } });
    await db.jobPosition.deleteMany({ where: { id: ids['position'] } });
    await db.authSession.deleteMany({ where: { accountId: { in: [ids['admin'], ids['user']] as string[] } } });
    await db.userProfile.deleteMany({ where: { id: ids['user'] } });
    await db.adminProfile.deleteMany({ where: { id: ids['admin'] } });
    await db.account.deleteMany({ where: { id: { in: [ids['admin'], ids['user']] as string[] } } });
    await app.close();
  }, 60_000);

  it('runs only the examples and shows their input, expected and actual output', async () => {
    const res = await run({ language: 'javascript', sourceCode: ADD_JS, scope: 'SAMPLE' }).expect(200);

    expect(res.body).toMatchObject({ status: 'READY', passed: 1, total: 1, hints: [] });
    expect(res.body.results).toEqual([expect.objectContaining({ sequence: 1, visibility: 'SAMPLE', status: 'PASS', input: '1 2', expectedOutput: '3', diagnosis: null })]);
    expect(res.body.results[0].actualOutput.trim()).toBe('3');
  });

  it('runs every active test and keeps the data of hidden tests private', async () => {
    const res = await run({ language: 'javascript', sourceCode: ADD_JS, scope: 'ALL' }).expect(200);

    // The retired third test is not run.
    expect(res.body).toMatchObject({ passed: 2, total: 2, hints: [] });
    expect(res.body.results[1]).toMatchObject({
      visibility: 'HIDDEN',
      status: 'PASS',
      label: 'Dữ liệu lớn: kiểm tra độ phức tạp thuật toán',
      input: null,
      expectedOutput: null,
      actualOutput: null,
    });
    expect(JSON.stringify(res.body)).not.toContain('40 2');
  });

  it('explains wrong answers and offers the hints, without leaking hidden data', async () => {
    const wrong = await run({ language: 'javascript', sourceCode: WRONG_JS, scope: 'ALL' }).expect(200);

    expect(wrong.body.passed).toBe(0);
    expect(wrong.body.hints).toEqual(['Gợi ý một', 'Gợi ý hai', 'Gợi ý ba']);
    expect(wrong.body.results.map((result: { status: string }) => result.status)).toEqual(['FAIL', 'FAIL']);
    expect(wrong.body.results[0].diagnosis).toContain('Dòng 1 khác nhau');
    expect(wrong.body.results[1].diagnosis).toContain('Dữ liệu lớn');
    expect(wrong.body.results[1].diagnosis).not.toContain('42');

    const silent = await run({ language: 'python', sourceCode: 'pass', scope: 'SAMPLE' }).expect(200);

    expect(silent.body.results[0].diagnosis).toContain('không in gì');
  });

  it('reports runtime errors and time limits', async () => {
    const broken = await run({ language: 'python', sourceCode: 'raise ValueError("boom")', scope: 'ALL' }).expect(200);

    expect(broken.body.results.map((result: { status: string }) => result.status)).toEqual(['ERROR', 'ERROR']);
    expect(broken.body.results[0].actualOutput).toContain('boom');
    expect(broken.body.results[0].diagnosis).toContain('boom');
    expect(broken.body.results[1].actualOutput).toBeNull();

    const slow = await run({ language: 'python', sourceCode: 'while True:\n    pass', scope: 'SAMPLE' }).expect(200);

    expect(slow.body.results[0]).toMatchObject({ status: 'TIMEOUT' });
    expect(slow.body.results[0].diagnosis).toContain('quá 2 giây');
  }, 30_000);

  it.each(Object.entries(ADD_BY_LANGUAGE))('runs a %s program', async (language, sourceCode) => {
    const res = await run({ language, sourceCode, scope: 'ALL' }).expect(200);

    expect(res.body, JSON.stringify(res.body.results)).toMatchObject({ status: 'READY', passed: 2, total: 2 });
  }, 60_000);

  it('reports a compile error once, on the example, without running anything', async () => {
    const res = await run({ language: 'cpp', sourceCode: 'int main( {', scope: 'ALL' }).expect(200);

    expect(res.body.results.map((result: { status: string }) => result.status)).toEqual(['ERROR', 'ERROR']);
    expect(res.body.results[0].actualOutput).toContain('Lỗi biên dịch');
    expect(res.body.results[0].diagnosis).toContain('biên dịch');
    expect(res.body.results[1].actualOutput).toBeNull();
  }, 60_000);

  it('allows one run per user at a time', async () => {
    const [first, second] = await Promise.all([
      run({ language: 'javascript', sourceCode: ADD_JS, scope: 'ALL' }),
      run({ language: 'javascript', sourceCode: ADD_JS, scope: 'ALL' }),
    ]);

    expect([first.status, second.status].sort((a, b) => a - b)).toEqual([200, 409]);
  });

  it('shows the idea and the sample solutions of a published problem only', async () => {
    const res = await http().get(`/problems/${ids['problem']}/solutions`).set(auth()).expect(200);

    expect(res.body).toEqual({
      approach: 'Đọc hai số và in tổng.',
      solutions: [
        { language: 'javascript', sourceCode: 'console.log(1)' },
        { language: 'python', sourceCode: 'print(1)' },
      ],
    });
    await http().get(`/problems/${ids['draft']}/solutions`).set(auth()).expect(404);
  });

  it('rejects bad input and problems that are not published', async () => {
    await run({ language: 'javascript', sourceCode: '', scope: 'SAMPLE' }).expect(400);
    await run({ language: 'cobol', sourceCode: 'x', scope: 'SAMPLE' }).expect(400);
    await run({ language: 'javascript', sourceCode: 'x', scope: 'EVERYTHING' }).expect(400);
    await run({ language: 'javascript', sourceCode: ADD_JS, scope: 'SAMPLE' }, ids['draft']).expect(404);
    await http().post(`/problems/${ids['problem']}/practice`).send({ language: 'javascript', sourceCode: ADD_JS, scope: 'SAMPLE' }).expect(401);
  });
});

describe('Failure diagnosis', () => {
  const base = { isSample: true, label: null, limitMs: 2000, expected: '1 2 3', stdout: '', stderr: '' } as const;

  it('tells a formatting problem from a wrong value', () => {
    expect(diagnose({ ...base, status: 'FAIL', stdout: '1\n2\n3' })).toContain('định dạng');
    expect(diagnose({ ...base, status: 'FAIL', expected: 'YES', stdout: 'yes' })).toContain('chữ hoa');
    expect(diagnose({ ...base, status: 'FAIL', stdout: '1 2 4' })).toBe('Dòng 1 khác nhau: chương trình in "1 2 4" nhưng cần "1 2 3".');
    expect(diagnose({ ...base, status: 'FAIL', expected: 'a\nb', stdout: 'a' })).toContain('Số dòng in ra là 1, cần 2');
  });

  it('points at an off-by-one when a number is out by exactly one, and not when it is further off', () => {
    expect(diagnose({ ...base, status: 'FAIL', expected: '3', stdout: '2' })).toContain('lệch đúng 1 đơn vị');
    expect(diagnose({ ...base, status: 'FAIL', expected: '3', stdout: '5' })).not.toContain('lệch đúng 1 đơn vị');
    expect(diagnose({ ...base, status: 'FAIL', expected: 'abc', stdout: 'abd' })).not.toContain('lệch đúng 1 đơn vị');
  });

  it('never quotes the expected output of a hidden test', () => {
    const text = diagnose({ ...base, isSample: false, label: 'Dữ liệu lớn', status: 'FAIL', expected: 'SECRET-42', stdout: 'SECRET-43' });

    expect(text).toContain('Dữ liệu lớn');
    expect(text).not.toContain('SECRET');
    expect(diagnose({ ...base, isSample: false, status: 'ERROR', stderr: 'Traceback\nKeyError: SECRET' })).not.toContain('SECRET');
  });

  it('says nothing for a passing test', () => {
    expect(diagnose({ ...base, status: 'PASS' })).toBeNull();
  });
});
