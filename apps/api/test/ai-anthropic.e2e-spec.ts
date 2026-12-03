import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';

import { Test } from '@nestjs/testing';

import { AiError } from '../src/ai/ai.error.js';
import { AiService } from '../src/ai/ai.service.js';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const runId = randomUUID().slice(0, 8);

interface Captured {
  url: string;
  headers: Record<string, string | string[] | undefined>;
  body: Record<string, unknown>;
}

// A stand-in for api.anthropic.com: what the real API would receive is checked, no network is used.
describe('Native Anthropic (Claude) provider', () => {
  let service: AiService;
  let db: PrismaService;
  let close: () => Promise<void>;
  let server: Server;
  const captured: Captured[] = [];
  let status = 200;
  const ids: Record<string, string> = {};

  const versionWith = async (parameters: object, label: string) => {
    const config = await db.aiConfiguration.create({ data: { providerName: 'Anthropic', modelName: `claude-test-${label}-${runId}`, parameters } });
    const version = await db.promptVersion.create({
      data: { promptTemplateId: ids['template']!, versionNumber: Object.keys(ids).length + 10, aiConfigurationId: config.id, content: 'Chủ đề: {{cv}}. Trả lời ngắn.', adminId: ids['admin']! },
    });

    ids[`config-${label}`] = config.id;
    ids[`version-${label}`] = version.id;

    return version.id;
  };

  beforeAll(async () => {
    const { promise, resolve } = Promise.withResolvers<string>();

    server = createServer((req, res) => {
      let raw = '';

      req.on('data', (chunk: Buffer) => (raw += chunk.toString()));
      req.on('end', () => {
        captured.push({ url: req.url ?? '', headers: req.headers, body: JSON.parse(raw) as Record<string, unknown> });
        res.writeHead(status, { 'Content-Type': 'application/json' });
        res.end(
          status === 200
            ? JSON.stringify({ content: [{ type: 'thinking', thinking: 'suy nghĩ riêng' }, { type: 'text', text: 'Xin ' }, { type: 'text', text: 'chào' }], stop_reason: 'end_turn' })
            : JSON.stringify({ type: 'error', error: { type: 'invalid_request_error', message: 'credit balance is too low' } }),
        );
      });
    });
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();

      resolve(`http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`);
    });
    process.env['AI_BASE_URL'] = await promise;
    process.env['AI_API_KEY'] = 'test-key-not-real';

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    await moduleRef.init();
    service = moduleRef.get(AiService);
    db = moduleRef.get(PrismaService);
    close = () => moduleRef.close();

    const admin = await db.account.create({
      data: { email: `an-admin-${runId}@example.com`, passwordHash: await hashPassword('Anthropic-Passw0rd'), role: 'ADMIN', adminProfile: { create: { fullName: 'AN admin' } } },
    });
    const template = await db.promptTemplate.create({ data: { code: `AN_${runId}`, name: 'AN template', purpose: 'CV' } });

    Object.assign(ids, { admin: admin.id, template: template.id });
  }, 60_000);

  afterAll(async () => {
    await db.promptVersion.deleteMany({ where: { promptTemplateId: ids['template'] } });
    await db.aiConfiguration.deleteMany({ where: { id: { in: Object.entries(ids).filter(([key]) => key.startsWith('config-')).map(([, id]) => id) } } });
    await db.promptTemplate.deleteMany({ where: { id: ids['template'] } });
    await db.adminProfile.deleteMany({ where: { id: ids['admin'] } });
    await db.account.deleteMany({ where: { id: ids['admin'] } });
    await close();
    const closed = Promise.withResolvers<void>();

    server.close(() => closed.resolve());
    await closed.promise;
  }, 60_000);

  it('calls the Messages API with the key, version header, system prompt and a mandatory max_tokens', async () => {
    const versionId = await versionWith({ temperature: 0.4 }, 'plain');
    const result = await service.run('CV', { cv: 'hồ sơ thử' }, versionId);

    expect(result.content).toBe('Xin chào');

    const call = captured.at(-1)!;

    expect(call.url).toBe('/v1/messages');
    expect(call.headers['x-api-key']).toBe('test-key-not-real');
    expect(call.headers['anthropic-version']).toBe('2026-10-21');
    expect(call.headers['anthropic-workspace-id']).toBeUndefined();
    expect(call.headers['authorization']).toBeUndefined();
    expect(call.body).toMatchObject({ model: `claude-test-plain-${runId}`, max_tokens: 8192, temperature: 0.4, messages: [{ role: 'user', content: expect.any(String) }] });
    expect(String(call.body['system'])).toContain('<<<DU_LIEU\nhồ sơ thử\nDU_LIEU>>>');
    expect(call.body['messages']).toHaveLength(1);
  });

  it('names the workspace only when AI_WORKSPACE_ID is set', async () => {
    const versionId = await versionWith({}, 'workspace');

    process.env['AI_WORKSPACE_ID'] = 'wrkspc_test';

    try {
      await service.run('CV', { cv: 'x' }, versionId);
      expect(captured.at(-1)!.headers['anthropic-workspace-id']).toBe('wrkspc_test');
    } finally {
      delete process.env['AI_WORKSPACE_ID'];
    }
  });

  it('drops temperature and raises max_tokens above the budget when extended thinking is on', async () => {
    const versionId = await versionWith({ temperature: 0.4, max_tokens: 1000, thinking: { type: 'enabled', budget_tokens: 3000 } }, 'thinking');

    await service.run('CV', { cv: 'x' }, versionId);

    const body = captured.at(-1)!.body;

    expect(body['temperature']).toBeUndefined();
    expect(body['thinking']).toEqual({ type: 'enabled', budget_tokens: 3000 });
    expect(body['max_tokens']).toBeGreaterThan(3000);
  });

  it('reports a missing key and an API error as AI errors without calling out when unconfigured', async () => {
    const versionId = await versionWith({}, 'errors');

    status = 400;
    await expect(service.run('CV', { cv: 'x' }, versionId)).rejects.toMatchObject({ code: 'AI_ERROR', message: 'Dịch vụ AI trả về lỗi 400.' });
    status = 200;

    const before = captured.length;

    delete process.env['AI_API_KEY'];
    await expect(service.run('CV', { cv: 'x' }, versionId)).rejects.toBeInstanceOf(AiError);
    await expect(service.run('CV', { cv: 'x' }, versionId)).rejects.toMatchObject({ code: 'AI_NOT_CONFIGURED' });
    expect(captured).toHaveLength(before);
    process.env['AI_API_KEY'] = 'test-key-not-real';
  });
});
