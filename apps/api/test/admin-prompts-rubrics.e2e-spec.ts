import { randomUUID } from 'node:crypto';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const runId = randomUUID().slice(0, 8);
const password = 'Prompt-test-Passw0rd';
const prefix = `T_${runId}`;
const providerPrefix = `test-${runId}`;

describe('Prompt templates and rubrics: immutability, numbering and exact totals', () => {
  let app: INestApplication;
  let db: PrismaService;
  let adminId: string;
  let userId: string;
  let adminToken: string;
  let userToken: string;
  let configId: string;

  const http = () => request(app.getHttpServer());
  const asAdmin = (req: request.Test) => req.set('Authorization', `Bearer ${adminToken}`);

  function createTemplate(suffix: string, purpose: string, content?: string) {
    const body: Record<string, unknown> = { code: `${prefix}_${suffix}`, name: `Mẫu ${suffix}`, purpose };

    if (content !== undefined) {
      body.content = content;
      body.aiConfigurationId = configId;
    }

    return asAdmin(http().post('/admin/prompts')).send(body);
  }

  const publish = (templateId: string, content: string, aiConfigurationId = configId) =>
    asAdmin(http().post(`/admin/prompts/${templateId}/versions`)).send({ content, aiConfigurationId });

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    db = app.get(PrismaService);
    const passwordHash = await hashPassword(password);
    const admin = await db.account.create({ data: {
      email: `prompts-admin-${runId}@example.com`, passwordHash, role: 'ADMIN',
      adminProfile: { create: { fullName: 'Prompt test admin' } },
    } });
    const user = await db.account.create({ data: {
      email: `prompts-user-${runId}@example.com`, passwordHash, role: 'USER',
      userProfile: { create: { fullName: 'Prompt test user' } },
    } });
    adminId = admin.id;
    userId = user.id;
    adminToken = (await http().post('/auth/login').send({ email: admin.email, password }).expect(200)).body.accessToken;
    userToken = (await http().post('/auth/login').send({ email: user.email, password }).expect(200)).body.accessToken;
    const config = await asAdmin(http().post('/admin/prompts/configurations'))
      .send({ providerName: `${providerPrefix}-a`, modelName: 'test-model', parameters: { temperature: 0.2 } }).expect(201);
    configId = config.body.id;
  });

  afterAll(async () => {
    if (db && adminId && userId) {
      await db.rubricCriterion.deleteMany({ where: { rubricVersion: { rubric: { code: { startsWith: prefix } } } } });
      await db.rubricVersion.deleteMany({ where: { rubric: { code: { startsWith: prefix } } } });
      await db.rubric.deleteMany({ where: { code: { startsWith: prefix } } });
      await db.promptVersion.deleteMany({ where: { promptTemplate: { code: { startsWith: prefix } } } });
      await db.promptTemplate.deleteMany({ where: { code: { startsWith: prefix } } });
      await db.aiConfiguration.deleteMany({ where: { providerName: { startsWith: providerPrefix } } });
      await db.authSession.deleteMany({ where: { accountId: { in: [adminId, userId] } } });
      await db.userProfile.deleteMany({ where: { id: userId } });
      await db.adminProfile.deleteMany({ where: { id: adminId } });
      await db.account.deleteMany({ where: { id: { in: [adminId, userId] } } });
    }
    await app?.close();
  });

  it('requires ADMIN on every prompt and rubric route', async () => {
    for (const path of ['/admin/prompts', '/admin/prompts/configurations', '/admin/rubrics']) {
      await http().get(path).expect(401);
      await http().get(path).set('Authorization', `Bearer ${userToken}`).expect(403);
    }
    await http().post('/admin/prompts').set('Authorization', `Bearer ${userToken}`)
      .send({ code: `${prefix}_x`, name: 'x', purpose: 'CV' }).expect(403);
    await http().post('/admin/rubrics').set('Authorization', `Bearer ${userToken}`).send({ code: `${prefix}_x`, name: 'x' }).expect(403);
  });

  it('rejects AI configurations with secrets or non-object parameters', async () => {
    const base = { providerName: `${providerPrefix}-bad`, modelName: 'm' };
    await asAdmin(http().post('/admin/prompts/configurations')).send({ ...base, parameters: { api_key: 'abc' } }).expect(400);
    await asAdmin(http().post('/admin/prompts/configurations')).send({ ...base, parameters: { note: 'sk-abcdefghijklmnopqrstuvwx' } }).expect(400);
    await asAdmin(http().post('/admin/prompts/configurations')).send({ ...base, parameters: ['x'] }).expect(400);
    await asAdmin(http().post('/admin/prompts/configurations')).send({ ...base, parameters: { model: 'other' } }).expect(400);
    expect(await db.aiConfiguration.count({ where: { providerName: `${providerPrefix}-bad` } })).toBe(0);
  });

  it('numbers versions 1..n, keeps old versions untouched and exposes no way to edit them', async () => {
    const created = await createTemplate('numbering', 'CV', 'Phân tích {{cv}} bản một.').expect(201);
    const id: string = created.body.id;
    expect(created.body.versions.map((v: { versionNumber: number }) => v.versionNumber)).toEqual([1]);

    await publish(id, 'Phân tích {{cv}} bản hai.').expect(201);
    const detail = await asAdmin(http().get(`/admin/prompts/${id}`)).expect(200);
    expect(detail.body.versions.map((v: { versionNumber: number }) => v.versionNumber)).toEqual([2, 1]);

    const first = await db.promptVersion.findFirstOrThrow({ where: { promptTemplateId: id, versionNumber: 1 } });
    for (const method of ['put', 'patch', 'delete'] as const) {
      await asAdmin(http()[method](`/admin/prompts/${id}/versions/${first.id}`)).send({ content: 'đổi' }).expect(404);
    }
    expect((await db.promptVersion.findUniqueOrThrow({ where: { id: first.id } })).content).toBe('Phân tích {{cv}} bản một.');

    // The template row lock makes concurrent publishes take distinct consecutive numbers.
    const results = await Promise.all(Array.from({ length: 5 }, (_, index) => publish(id, `Bản song song ${index} {{cv}}`)));
    expect(results.map((r) => r.status)).toEqual([201, 201, 201, 201, 201]);
    const numbers = (await db.promptVersion.findMany({ where: { promptTemplateId: id }, orderBy: { versionNumber: 'asc' } }))
      .map((v) => v.versionNumber);
    expect(numbers).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('rejects unknown variables, bad syntax, secrets and empty content without creating a version', async () => {
    const created = await createTemplate('validation', 'FEEDBACK', 'Câu hỏi {{question}}, trả lời {{answer}}.').expect(201);
    const id: string = created.body.id;
    const unknown = await publish(id, 'Xin chào {{position}} và {{salary}}').expect(400);
    expect(JSON.stringify(unknown.body.message)).toContain('salary');
    await publish(id, 'Xin chào {{ answer }}').expect(400);
    // `transcript` is valid for EVALUATION only: allow-lists are per purpose.
    await publish(id, 'Lịch sử {{transcript}}').expect(400);
    await publish(id, 'Dùng khóa sk-abcdefghijklmnopqrstuvwx để gọi').expect(400);
    await publish(id, 'Thêm API_KEY vào đây').expect(400);
    await publish(id, 'authorization: Bearer abc').expect(400);
    await publish(id, '   \n ').expect(400);
    const inactive = await asAdmin(http().post('/admin/prompts/configurations'))
      .send({ providerName: `${providerPrefix}-off`, modelName: 'm', parameters: {} }).expect(201);
    await asAdmin(http().patch(`/admin/prompts/configurations/${inactive.body.id}/status`)).send({ isActive: false }).expect(200);
    await publish(id, 'Hợp lệ {{question}}', inactive.body.id).expect(409);
    expect(await db.promptVersion.count({ where: { promptTemplateId: id } })).toBe(1);
    // Unique code.
    await createTemplate('validation', 'FEEDBACK').expect(409);
  });

  it('previews with sample data without calling any AI and reports problems', async () => {
    const ok = await asAdmin(http().post('/admin/prompts/preview')).send({ purpose: 'HINT', content: 'Gợi ý số {{hintNumber}} cho {{position}}' }).expect(201);
    expect(ok.body.rendered).not.toContain('{{');
    expect(ok.body.problems).toEqual([]);
    const bad = await asAdmin(http().post('/admin/prompts/preview')).send({ purpose: 'HINT', content: '{{transcript}}' }).expect(201);
    expect(bad.body.problems.length).toBe(1);
  });

  it('blocks deactivating the last active template of a required purpose, and publishing to an inactive one', async () => {
    const a = (await createTemplate('hint-a', 'HINT', 'Gợi ý {{question}}').expect(201)).body.id as string;
    const others = await db.promptTemplate.count({ where: { purpose: 'HINT', isActive: true, id: { not: a }, versions: { some: {} } } });
    await asAdmin(http().patch(`/admin/prompts/${a}/status`)).send({ isActive: false }).expect(others === 0 ? 409 : 200);
    await asAdmin(http().patch(`/admin/prompts/${a}/status`)).send({ isActive: true }).expect(200);

    const b = (await createTemplate('hint-b', 'HINT', 'Gợi ý khác {{question}}').expect(201)).body.id as string;
    await asAdmin(http().patch(`/admin/prompts/${a}/status`)).send({ isActive: false }).expect(200);
    await publish(a, 'Không được phát hành {{question}}').expect(409);
    expect((await db.promptTemplate.findUniqueOrThrow({ where: { id: b } })).isActive).toBe(true);
  });

  const criterion = (n: number, weight: string, maxScore = '10') => ({
    code: `c${n}`, name: `Tiêu chí ${n}`, description: `Mô tả mức điểm ${n}`, weight, maxScore, sequence: n,
  });
  const saveCriteria = (versionId: string, criteria: unknown[]) =>
    asAdmin(http().put(`/admin/rubrics/versions/${versionId}/criteria`)).send({ criteria });
  const publishRubric = (versionId: string) => asAdmin(http().post(`/admin/rubrics/versions/${versionId}/publish`));

  async function newRubric(suffix: string) {
    const created = await asAdmin(http().post('/admin/rubrics')).send({ code: `${prefix}_${suffix}`, name: `Rubric ${suffix}` }).expect(201);

    return { rubricId: created.body.rubric.id as string, versionId: created.body.id as string };
  }

  it('creates a draft v1 and validates criteria rows', async () => {
    const { versionId } = await newRubric('rows');
    const version = await asAdmin(http().get(`/admin/rubrics/versions/${versionId}`)).expect(200);
    expect(version.body).toMatchObject({ status: 'DRAFT', versionNumber: 1, criteria: [] });
    await asAdmin(http().post('/admin/rubrics')).send({ code: `${prefix}_rows`, name: 'again' }).expect(409);

    for (const bad of [
      [criterion(1, '0')], [criterion(1, '100.001')], [criterion(1, '12.3456')], [criterion(1, '-5')],
      [criterion(1, '50', '0')], [criterion(1, '50', '-1')],
      [criterion(1, '50'), { ...criterion(2, '50'), code: 'c1' }],
      [criterion(1, '50'), { ...criterion(2, '50'), sequence: 1 }],
      [{ ...criterion(1, '50'), description: '  ' }], [{ ...criterion(1, '50'), sequence: 0 }],
    ]) {
      await saveCriteria(versionId, bad).expect(400);
    }
    // A draft may be saved incomplete: total not 100 is only a publish error.
    await saveCriteria(versionId, [criterion(1, '40'), criterion(2, '30')]).expect(200);
    const publishAttempt = await publishRubric(versionId).expect(400);
    expect(JSON.stringify(publishAttempt.body.message)).toContain('70%');
    expect((await db.rubricVersion.findUniqueOrThrow({ where: { id: versionId } })).status).toBe('DRAFT');
    await saveCriteria(versionId, []).expect(200);
    await publishRubric(versionId).expect(400);
  });

  it('publishes only when the percent total is exactly 100, using integer arithmetic', async () => {
    const { versionId } = await newRubric('total');
    await saveCriteria(versionId, [criterion(1, '33.333'), criterion(2, '33.333'), criterion(3, '33.333')]).expect(200);
    const short = await publishRubric(versionId).expect(400);
    expect(JSON.stringify(short.body.message)).toContain('99.999');
    await saveCriteria(versionId, [criterion(1, '33.333'), criterion(2, '33.333'), criterion(3, '33.335')]).expect(200);
    await publishRubric(versionId).expect(400);
    // Floats make 0.1 + 0.2 + 99.7 drift; scaled integers do not.
    await saveCriteria(versionId, [criterion(1, '0.1'), criterion(2, '0.2'), criterion(3, '99.7')]).expect(200);
    await publishRubric(versionId).expect(200);
    const stored = await db.rubricCriterion.findMany({ where: { rubricVersionId: versionId }, orderBy: { sequence: 'asc' } });
    expect(stored.map((row) => row.weight.toString())).toEqual(['0.001', '0.002', '0.997']);
  });

  it('makes a published version immutable and clones it into a single new draft', async () => {
    const { rubricId, versionId } = await newRubric('immutable');
    await saveCriteria(versionId, [criterion(1, '60', '5'), criterion(2, '40', '10')]).expect(200);
    const published = await publishRubric(versionId).expect(200);
    expect(published.body).toMatchObject({ status: 'PUBLISHED', weightTotalPercent: '100' });

    await saveCriteria(versionId, [criterion(1, '100')]).expect(409);
    await publishRubric(versionId).expect(409);
    await asAdmin(http().delete(`/admin/rubrics/versions/${versionId}`)).send({ confirmed: true }).expect(409);
    const afterAttempts = await db.rubricCriterion.findMany({ where: { rubricVersionId: versionId }, orderBy: { sequence: 'asc' } });
    expect(afterAttempts.map((row) => row.weight.toString())).toEqual(['0.6', '0.4']);

    const draft = await asAdmin(http().post(`/admin/rubrics/${rubricId}/versions`)).expect(201);
    expect(draft.body).toMatchObject({ status: 'DRAFT', versionNumber: 2 });
    expect(draft.body.criteria.map((row: { weightPercent: string; code: string }) => `${row.code}:${row.weightPercent}`)).toEqual(['c1:60', 'c2:40']);
    await asAdmin(http().post(`/admin/rubrics/${rubricId}/versions`)).expect(409);

    // Editing the clone never touches the published original.
    await saveCriteria(draft.body.id, [criterion(1, '100', '20')]).expect(200);
    expect(await db.rubricCriterion.count({ where: { rubricVersionId: versionId } })).toBe(2);

    await asAdmin(http().delete(`/admin/rubrics/versions/${draft.body.id}`)).send({}).expect(400);
    await asAdmin(http().delete(`/admin/rubrics/versions/${draft.body.id}`)).send({ confirmed: true }).expect(204);
    expect(await db.rubricVersion.count({ where: { rubricId } })).toBe(1);
  });

  it('serializes concurrent publish and save so a published version never changes', async () => {
    const { versionId } = await newRubric('race');
    await saveCriteria(versionId, [criterion(1, '100')]).expect(200);
    const [published, saved] = await Promise.all([
      publishRubric(versionId),
      saveCriteria(versionId, [criterion(1, '50'), criterion(2, '50')]),
    ]);
    const version = await db.rubricVersion.findUniqueOrThrow({ where: { id: versionId }, include: { criteria: true } });
    expect(version.status).toBe(published.status === 200 ? 'PUBLISHED' : 'DRAFT');
    const total = version.criteria.reduce((sum, row) => sum + Math.round(row.weight.mul(100000).toNumber()), 0);
    if (version.status === 'PUBLISHED') {
      expect(total).toBe(100000);
      expect([200, 409]).toContain(saved.status);
    }
  });

  it('deactivating a rubric stops new drafts but keeps its history', async () => {
    const { rubricId, versionId } = await newRubric('inactive');
    await saveCriteria(versionId, [criterion(1, '100')]).expect(200);
    await publishRubric(versionId).expect(200);
    await asAdmin(http().patch(`/admin/rubrics/${rubricId}/status`)).send({ isActive: false }).expect(200);
    await asAdmin(http().post(`/admin/rubrics/${rubricId}/versions`)).expect(409);
    const detail = await asAdmin(http().get(`/admin/rubrics/${rubricId}`)).expect(200);
    expect(detail.body).toMatchObject({ isActive: false });
    expect(detail.body.versions).toHaveLength(1);
  });

  it('refuses to delete the only version of a rubric and to publish into an inactive rubric', async () => {
    const sole = await newRubric('sole');
    await asAdmin(http().delete(`/admin/rubrics/versions/${sole.versionId}`)).send({ confirmed: true }).expect(409);
    expect(await db.rubricVersion.count({ where: { rubricId: sole.rubricId } })).toBe(1);

    const off = await newRubric('offpub');
    await saveCriteria(off.versionId, [criterion(1, '100')]).expect(200);
    await asAdmin(http().patch(`/admin/rubrics/${off.rubricId}/status`)).send({ isActive: false }).expect(200);
    await publishRubric(off.versionId).expect(409);
    expect((await db.rubricVersion.findUniqueOrThrow({ where: { id: off.versionId } })).status).toBe('DRAFT');
  });

  it('refuses to deactivate an AI configuration that an active prompt depends on', async () => {
    await createTemplate('cfgdep', 'CV', 'Phân tích {{cv}} cho cấu hình phụ thuộc.').expect(201);
    const refused = await asAdmin(http().patch(`/admin/prompts/configurations/${configId}/status`)).send({ isActive: false }).expect(409);

    expect(refused.body.message).toContain('Không thể tắt cấu hình này');
    expect((await db.aiConfiguration.findUniqueOrThrow({ where: { id: configId } })).isActive).toBe(true);
  });

  it('treats credential-looking text beyond API keys as secrets', async () => {
    const created = await createTemplate('secretx', 'CV', 'Phân tích {{cv}} bản sạch.').expect(201);

    for (const leak of ['password = hunter2hunter2', 'AKIAABCDEFGHIJKLMNOP', 'token: abcdefghijkl1234']) {
      await publish(created.body.id, `Phân tích {{cv}}. ${leak}`).expect(400);
    }
  });
});
