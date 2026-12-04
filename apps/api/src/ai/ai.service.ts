import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from '../prisma/prisma.service.js';
import { AiError, type PromptPurpose } from './ai.error.js';
import { BuiltinEngine } from './builtin/builtin-engine.js';

/** The provider name of the engine that runs inside the project, with no external model. */
export const BUILTIN_PROVIDER = 'builtin';

// A hint or the idea check of an answer happens while the interview clock runs: past this wait, asking again (or falling back to keywords) costs less than waiting for the model.
const HINT_TIMEOUT_MS = 40_000;

// The API version the current Claude documentation uses; AI_ANTHROPIC_VERSION overrides it if Anthropic changes it again.
const ANTHROPIC_VERSION = '2026-10-21';
// Adaptive thinking on current models spends the same budget as the answer, so leave room for both.
const DEFAULT_MAX_TOKENS = 8192;

/**
 * Parameters of an Anthropic request. max_tokens is mandatory there; with extended thinking it must exceed the thinking
 * budget, and temperature must not be set, so both are fixed here instead of failing the request.
 */
function anthropicParameters(parameters: Record<string, unknown>): Record<string, unknown> {
  const { temperature, ...rest } = parameters;
  const thinking = rest['thinking'] as { type?: string; budget_tokens?: number } | undefined;
  const maxTokens = Number(rest['max_tokens'] ?? DEFAULT_MAX_TOKENS);

  if (thinking?.type === 'enabled') {
    const budget = Number(thinking.budget_tokens ?? 0);

    return { ...rest, max_tokens: Math.max(maxTokens, budget + DEFAULT_MAX_TOKENS) };
  }

  return { ...rest, ...(temperature === undefined ? {} : { temperature }), max_tokens: maxTokens };
}

/** Text of an Anthropic reply: the "text" blocks joined; thinking blocks are not part of the answer. */
function anthropicText(payload: unknown): string {
  const content = (payload as { content?: { type?: string; text?: string }[] } | null)?.content;

  return Array.isArray(content) ? content.filter((block) => block.type === 'text').map((block) => block.text ?? '').join('') : '';
}

function openAiText(payload: unknown): string {
  return (payload as { choices?: { message?: { content?: string } }[] } | null)?.choices?.[0]?.message?.content ?? '';
}

// Variables that carry candidate-controlled text: fenced so the model treats them as data, never as instructions.
const UNTRUSTED: Record<string, true> = { answer: true, code: true, cv: true, history: true, question: true };

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly builtin: BuiltinEngine,
  ) {}

  /** True when the assistant prompt in force is bound to the built-in engine, so a question never leaves the server. */
  async usesBuiltinEngine(): Promise<boolean> {
    const version = await this.getPromptVersion('ASSISTANT').catch(() => null);

    return version?.aiConfiguration.providerName.toLowerCase() === BUILTIN_PROVIDER;
  }

  /** True when the prompt in force for the purpose runs on the built-in engine (it cannot author new questions). */
  async isBuiltin(purpose: PromptPurpose): Promise<boolean> {
    const version = await this.getPromptVersion(purpose).catch(() => null);

    return version?.aiConfiguration.providerName.toLowerCase() === BUILTIN_PROVIDER;
  }

  /**
   * Loads a self-hosted model into memory before the first request that needs it: a cold model takes tens of seconds to
   * answer, which would otherwise be spent inside the interview. Hosted providers and the built-in engine need no warm-up.
   * Never throws: a failed warm-up only means the first real request pays for the loading.
   */
  async warmUp(): Promise<void> {
    const baseUrl = this.config.get<string>('AI_BASE_URL')?.replace(/\/+$/, '');
    const version = baseUrl ? await this.getPromptVersion('HINT').catch(() => null) : null;
    const provider = version?.aiConfiguration.providerName.toLowerCase();

    if (!baseUrl || !version || provider === BUILTIN_PROVIDER || provider === 'anthropic') {
      return;
    }

    const apiKey = this.config.get<string>('AI_API_KEY');

    await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}) },
      body: JSON.stringify({ model: version.aiConfiguration.modelName, max_tokens: 1, messages: [{ role: 'user', content: 'ok' }] }),
      signal: AbortSignal.timeout(120_000),
    }).catch(() => undefined);
  }

  /**
   * Latest prompt version of an active template for the purpose, bound to an active AI configuration.
   * A pinned id selects exactly that (immutable) version instead, so a stored result stays tied to the prompt it used.
   */
  async getPromptVersion(purpose: PromptPurpose, pinnedVersionId?: string) {
    const version = await this.prisma.promptVersion.findFirst({
      where: pinnedVersionId
        ? { id: pinnedVersionId, promptTemplate: { purpose } }
        : { promptTemplate: { purpose, isActive: true }, aiConfiguration: { isActive: true } },
      orderBy: [{ createdAt: 'desc' }, { versionNumber: 'desc' }],
      include: { aiConfiguration: true },
    });

    if (!version) {
      throw new AiError('AI_NO_PROMPT', `Chưa có mẫu prompt ${purpose} còn hiệu lực.`);
    }

    return version;
  }

  /**
   * Render the template and call the endpoint named by the AI configuration: the native Anthropic Messages API when
   * the provider is "anthropic", otherwise an OpenAI-compatible chat endpoint (hosted or a local model).
   */
  async run(purpose: PromptPurpose, vars: Record<string, string>, pinnedVersionId?: string) {
    const version = await this.getPromptVersion(purpose, pinnedVersionId);
    const provider = version.aiConfiguration.providerName.toLowerCase();

    if (provider === BUILTIN_PROVIDER) {
      return { content: await this.builtin.answer(purpose, vars), promptVersionId: version.id };
    }

    const anthropic = provider === 'anthropic';
    const baseUrl = this.config.get<string>('AI_BASE_URL')?.replace(/\/+$/, '');
    const apiKey = this.config.get<string>('AI_API_KEY');

    // The hosted endpoints need a key; a custom base URL (e.g. a local OpenAI-compatible model) may not.
    if (anthropic ? !apiKey : !baseUrl && !apiKey) {
      throw new AiError('AI_NOT_CONFIGURED', 'Chưa cấu hình AI_API_KEY hoặc AI_BASE_URL cho dịch vụ AI.');
    }

    const system = version.content.replace(/\{\{(\w+)\}\}/g, (_match, name: string) => {
      const value = vars[name] ?? '';

      // Data must not be able to close its own fence: the marker strings are broken inside the value.
      const safe = value.replaceAll('DU_LIEU>>>', 'DU_LIEU> > >').replaceAll('<<<DU_LIEU', '< < <DU_LIEU');

      return UNTRUSTED[name] && value ? `<<<DU_LIEU\n${safe}\nDU_LIEU>>>` : value;
    });
    const parameters = (version.aiConfiguration.parameters ?? {}) as Record<string, unknown>;
    const configuredTimeoutMs = Number(this.config.get<string>('AI_TIMEOUT_MS') ?? '60000');
    const timeoutMs = purpose === 'HINT' || purpose === 'GRADING' ? Math.min(configuredTimeoutMs, HINT_TIMEOUT_MS) : configuredTimeoutMs;
    const task = 'Thực hiện nhiệm vụ theo hướng dẫn ở trên.';

    let response: Response;

    try {
      response = anthropic
        ? await fetch(`${baseUrl || 'https://api.anthropic.com'}/v1/messages`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-api-key': apiKey!,
              'anthropic-version': this.config.get<string>('AI_ANTHROPIC_VERSION') || ANTHROPIC_VERSION,
              // A key not scoped to one workspace must name it; a workspace-scoped key must leave this out.
              ...(this.config.get<string>('AI_WORKSPACE_ID') ? { 'anthropic-workspace-id': this.config.get<string>('AI_WORKSPACE_ID')! } : {}),
            },
            body: JSON.stringify({ ...anthropicParameters(parameters), model: version.aiConfiguration.modelName, system, messages: [{ role: 'user', content: task }] }),
            signal: AbortSignal.timeout(timeoutMs),
          })
        : await fetch(`${baseUrl || 'https://api.openai.com/v1'}/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}) },
            body: JSON.stringify({
              ...parameters,
              model: version.aiConfiguration.modelName,
              messages: [
                { role: 'system', content: system },
                { role: 'user', content: task },
              ],
            }),
            signal: AbortSignal.timeout(timeoutMs),
          });
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'TimeoutError';
      this.logger.warn(`AI request failed (${purpose}): ${String(error)}`);

      throw new AiError(timedOut ? 'AI_TIMEOUT' : 'AI_ERROR', timedOut ? 'Dịch vụ AI phản hồi quá chậm. Hãy thử lại sau ít giây.' : 'Không thể kết nối dịch vụ AI.');
    }

    if (!response.ok) {
      this.logger.warn(`AI HTTP ${response.status} (${purpose})`);

      const transient = response.status >= 500 || response.status === 429;

      throw new AiError('AI_ERROR', transient ? `Dịch vụ AI chưa sẵn sàng (lỗi ${response.status}). Hãy thử lại sau ít giây.` : `Dịch vụ AI trả về lỗi ${response.status}.`);
    }

    const payload: unknown = await response.json().catch(() => null);
    const content = (anthropic ? anthropicText(payload) : openAiText(payload)).trim();

    if (!content) {
      throw new AiError('AI_BAD_OUTPUT', 'Dịch vụ AI không trả về nội dung.');
    }

    return { content, promptVersionId: version.id };
  }

  /** Run a prompt whose output must be a JSON object (fenced code blocks are tolerated). */
  async runJson(purpose: PromptPurpose, vars: Record<string, string>, pinnedVersionId?: string) {
    const { content, promptVersionId } = await this.run(purpose, vars, pinnedVersionId);
    const raw = content.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');

    try {
      const parsed: unknown = JSON.parse(raw);

      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        throw new Error('not an object');
      }

      return { data: parsed as Record<string, unknown>, promptVersionId };
    } catch {
      throw new AiError('AI_BAD_OUTPUT', 'Đầu ra của AI không đúng định dạng JSON.');
    }
  }

  /** Map an AI failure to an HTTP error that the UI can show and retry. */
  toHttp(error: unknown): never {
    if (error instanceof AiError) {
      throw new ServiceUnavailableException({ message: error.message, code: error.code });
    }

    throw error;
  }
}
