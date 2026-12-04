import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Admin catalogue (database-backed)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let adminToken: string;
  let userToken: string;
  const run = randomUUID();
  const accounts: string[] = [];
  const topics: string[] = [];
  const positions: string[] = [];
  const problems: string[] = [];
  let adminId: string;
  let userId: string;
  const password = 'Catalog-Passw0rd!';

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
    prisma = app.get(PrismaService);
    for (const role of ['ADMIN', 'USER']) {
      const email = `catalog-${role.toLowerCase()}-${run}@example.com`;
      const account = await prisma.account.create({ data: { email, passwordHash: await hashPassword(password), role, ...(role === 'ADMIN' ? { adminProfile: { create: { fullName: 'Catalogue test admin' } } } : { userProfile: { create: { fullName: 'Catalogue test user' } } }) } });
      accounts.push(account.id);
      const login = await request(app.getHttpServer()).post('/auth/login').send({ email, password }).expect(200);
      if (role === 'ADMIN') { adminToken = login.body.accessToken; adminId = account.id; }
      else { userToken = login.body.accessToken; userId = account.id; }
    }
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.codingProblem.deleteMany({ where: { id: { in: problems } } });
      await prisma.topic.deleteMany({ where: { id: { in: topics } } });
      await prisma.userProfile.deleteMany({ where: { id: { in: accounts } } });
      await prisma.jobPosition.deleteMany({ where: { id: { in: positions } } });
      await prisma.authSession.deleteMany({ where: { accountId: { in: accounts } } });
      await prisma.adminProfile.deleteMany({ where: { id: { in: accounts } } });
      await prisma.account.deleteMany({ where: { id: { in: accounts } } });
    }
    await app?.close();
  });

  it('requires an administrator on every catalogue operation', async () => {
    for (const kind of ['topics', 'positions']) {
      const path = `/admin/catalog/${kind}`;
      const id = randomUUID();
      for (const token of [undefined, userToken]) {
        const status = token ? 403 : 401;
        for (const req of [request(app.getHttpServer()).get(path), request(app.getHttpServer()).post(path), request(app.getHttpServer()).put(`${path}/${id}`), request(app.getHttpServer()).patch(`${path}/${id}/status`), request(app.getHttpServer()).delete(`${path}/${id}`)]) {
          if (token) req.auth(token, { type: 'bearer' });
          await req.expect(status);
        }
      }
    }
  });

  it('validates full edits, protects references, and hides without modifying existing records', async () => {
    const http = request(app.getHttpServer());
    const positionData = { name: `Position ${run}`, description: 'Original position', isActive: true };
    const position = await http.post('/admin/catalog/positions').auth(adminToken, { type: 'bearer' }).send({ ...positionData, name: `  ${positionData.name}  ` }).expect(201);
    positions.push(position.body.id);
    expect(position.body.name).toBe(positionData.name);
    await http.post('/admin/catalog/positions').auth(adminToken, { type: 'bearer' }).send(positionData).expect(409);
    const otherPosition = await http.post('/admin/catalog/positions').auth(adminToken, { type: 'bearer' }).send({ ...positionData, name: `Other ${run}` }).expect(201);
    positions.push(otherPosition.body.id);
    await http.put(`/admin/catalog/positions/${otherPosition.body.id}`).auth(adminToken, { type: 'bearer' }).send(positionData).expect(409);
    const topicData = { name: `Topic ${run}`, description: 'Original description', sampleContent: 'Public sample', samplePositionId: position.body.id, isActive: true, isPublicSample: true };
    for (const invalid of [{ ...topicData, name: ' ' }, { ...topicData, name: 'x'.repeat(151) }, { ...topicData, description: ' ' }, { ...topicData, unknown: true }, { ...topicData, samplePositionId: 'invalid' }, { ...topicData, samplePositionId: randomUUID() }]) {
      await http.post('/admin/catalog/topics').auth(adminToken, { type: 'bearer' }).send(invalid).expect(400);
    }
    const topic = await http.post('/admin/catalog/topics').auth(adminToken, { type: 'bearer' }).send(topicData).expect(201);
    topics.push(topic.body.id);
    await http.post('/admin/catalog/topics').auth(adminToken, { type: 'bearer' }).send(topicData).expect(409);
    const otherTopic = await http.post('/admin/catalog/topics').auth(adminToken, { type: 'bearer' }).send({ ...topicData, name: `Other topic ${run}`, samplePositionId: null }).expect(201);
    topics.push(otherTopic.body.id);
    await http.put(`/admin/catalog/topics/${otherTopic.body.id}`).auth(adminToken, { type: 'bearer' }).send(topicData).expect(409);
    await http.put(`/admin/catalog/topics/${otherTopic.body.id}`).auth(adminToken, { type: 'bearer' }).send({ ...topicData, name: `Edited ${run}`, sampleContent: null, samplePositionId: null, isPublicSample: false }).expect(200);
    await prisma.userProfile.update({ where: { id: userId }, data: { desiredPositionId: position.body.id } });
    const problem = await prisma.codingProblem.create({ data: { topicId: topic.body.id, jobPositionId: position.body.id, title: `Problem ${run}`, description: 'History must remain unchanged', difficulty: 'EASY', lastEditorId: adminId } });
    problems.push(problem.id);
    await http.delete(`/admin/catalog/topics/${topic.body.id}`).auth(adminToken, { type: 'bearer' }).expect(409);
    await http.delete(`/admin/catalog/positions/${position.body.id}`).auth(adminToken, { type: 'bearer' }).expect(409);
    const listed = await http.get(`/admin/catalog/positions?q=${encodeURIComponent(run.toUpperCase())}`).auth(adminToken, { type: 'bearer' }).expect(200);
    expect(listed.body.find((row: { id: string }) => row.id === position.body.id)._count).toMatchObject({ codingProblems: 1, userProfiles: 1, sampleTopics: 1, interviewSessions: 0 });
    await http.get(`/public/topics/${topic.body.id}`).expect(200);
    const beforePositions = await http.get('/public/positions').expect(200);
    expect(beforePositions.body.some((row: { id: string }) => row.id === position.body.id)).toBe(true);
    for (const [kind, id] of [['topics', topic.body.id], ['positions', position.body.id]]) {
      await http.patch(`/admin/catalog/${kind}/${id}/status`).auth(adminToken, { type: 'bearer' }).send({ isActive: false }).expect(200);
      const visible = await http.get(`/admin/catalog/${kind}?isActive=true&q=${run}`).auth(adminToken, { type: 'bearer' }).expect(200);
      expect(visible.body.some((row: { id: string }) => row.id === id)).toBe(false);
      const publicRows = await http.get(`/public/${kind}`).expect(200);
      expect(publicRows.body.some((row: { id: string }) => row.id === id)).toBe(false);
    }
    await http.get(`/public/topics/${topic.body.id}`).expect(404);
    await http.put(`/admin/catalog/topics/${otherTopic.body.id}`).auth(adminToken, { type: 'bearer' }).send({ ...topicData, name: `Edited ${run}` }).expect(400);
    expect(await prisma.codingProblem.findUnique({ where: { id: problem.id } })).toEqual(problem);
    expect((await prisma.userProfile.findUniqueOrThrow({ where: { id: userId } })).desiredPositionId).toBe(position.body.id);
    await http.delete(`/admin/catalog/topics/${otherTopic.body.id}`).auth(adminToken, { type: 'bearer' }).expect(204);
    await http.delete(`/admin/catalog/positions/${otherPosition.body.id}`).auth(adminToken, { type: 'bearer' }).expect(204);
  });
});
