import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { AiError } from '../../ai/ai.error.js';
import { AiService } from '../../ai/ai.service.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { ApproveDraftDto, CreateDraftDto, ListDraftsDto } from './admin-ai-drafts.dto.js';
import { type DraftProposal, type DraftRequestMeta, parseMeta, parseProposal } from './ai-draft-proposal.js';

const DEFAULT_TIME_LIMIT_MS = 2000;
const DEFAULT_MEMORY_LIMIT_KB = 262144;
// A PENDING row older than this lost its worker (restart, crash): it can never finish, so surface it as failed.
const STALE_PENDING_MS = 5 * 60 * 1000;
const NOT_FOUND = 'Bản nháp AI không còn tồn tại. Vui lòng trở về danh sách.';

function errorCode(error: unknown): string | undefined {
  return error && typeof error === 'object' && 'code' in error ? String(error.code) : undefined;
}

interface ParsedCase {
  visibility: 'SAMPLE' | 'HIDDEN';
  inputData: string;
  expectedOutput: string;
  timeLimitMs: number;
  memoryLimitKb: number;
}

function parseCases(rows: unknown[]): { cases: ParsedCase[]; errors: string[] } {
  const cases: ParsedCase[] = [];
  const errors: string[] = [];

  rows.forEach((row, index) => {
    const label = `Test Case ${index + 1}`;

    if (typeof row !== 'object' || row === null || Array.isArray(row)) {
      errors.push(`${label}: Dữ liệu không hợp lệ.`);

      return;
    }

    const input = row as Record<string, unknown>;
    const { visibility, inputData, expectedOutput } = input;
    const timeLimitMs = input.timeLimitMs ?? DEFAULT_TIME_LIMIT_MS;
    const memoryLimitKb = input.memoryLimitKb ?? DEFAULT_MEMORY_LIMIT_KB;
    let valid = true;

    if (visibility !== 'SAMPLE' && visibility !== 'HIDDEN') {
      errors.push(`${label}: Loại phải là Mẫu hoặc Ẩn.`);
      valid = false;
    }

    if (typeof inputData !== 'string' || !inputData.trim() || inputData.length > 100000) {
      errors.push(`${label}: Dữ liệu vào không được trống (tối đa 100.000 ký tự).`);
      valid = false;
    }

    if (typeof expectedOutput !== 'string' || !expectedOutput.trim() || expectedOutput.length > 100000) {
      errors.push(`${label}: Kết quả mong đợi không được trống (tối đa 100.000 ký tự).`);
      valid = false;
    }

    if (typeof timeLimitMs !== 'number' || !Number.isInteger(timeLimitMs) || timeLimitMs < 1 || timeLimitMs > 300000) {
      errors.push(`${label}: Giới hạn thời gian phải là số nguyên từ 1 đến 300000 ms.`);
      valid = false;
    }

    if (typeof memoryLimitKb !== 'number' || !Number.isInteger(memoryLimitKb) || memoryLimitKb < 1 || memoryLimitKb > 2097152) {
      errors.push(`${label}: Giới hạn bộ nhớ phải là số nguyên từ 1 đến 2097152 KB.`);
      valid = false;
    }

    if (
      valid &&
      (visibility === 'SAMPLE' || visibility === 'HIDDEN') &&
      typeof inputData === 'string' &&
      typeof expectedOutput === 'string' &&
      typeof timeLimitMs === 'number' &&
      typeof memoryLimitKb === 'number'
    ) {
      cases.push({ visibility, inputData, expectedOutput, timeLimitMs, memoryLimitKb });
    }
  });

  return { cases, errors };
}

@Injectable()
export class AdminAiDraftsService {
  private readonly logger = new Logger(AdminAiDraftsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
  ) {}

  private async transaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    try {
      return await this.prisma.$transaction(work);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      const code = errorCode(error);

      if (code === 'P2002' || code === 'P2003' || code === 'P2025') {
        throw new ConflictException('Dữ liệu liên quan vừa thay đổi. Bản nháp được giữ nguyên, vui lòng tải lại và thử lại.');
      }

      this.logger.error(`AI draft transaction failed: ${String(error)}`);

      throw new InternalServerErrorException('Không thể lưu. Bản nháp AI được giữ nguyên để duyệt lại. Vui lòng thử lại.');
    }
  }

  private async expireStale() {
    await this.prisma.aiDraft.updateMany({
      where: { status: 'PENDING', createdAt: { lt: new Date(Date.now() - STALE_PENDING_MS) } },
      data: { status: 'FAILED', errorCode: 'AI_TIMEOUT' },
    });
  }

  private present(draft: {
    id: string;
    status: string;
    request: string;
    errorCode: string | null;
    problemId: string | null;
    kind: string;
    targetProblemId: string | null;
    createdAt: Date;
    reviewedAt: Date | null;
    adminProfile: { fullName: string };
  }) {
    const meta = parseMeta(draft.request);

    return {
      id: draft.id,
      status: draft.status,
      kind: draft.kind === 'TEST_CASE' ? 'TESTCASES' : 'PROBLEM',
      topic: meta?.topic ?? '',
      position: meta?.position ?? '',
      difficulty: meta?.difficulty ?? '',
      request: meta?.request ?? '',
      errorCode: draft.errorCode,
      problemId: draft.problemId,
      targetProblemId: draft.targetProblemId,
      createdAt: draft.createdAt,
      reviewedAt: draft.reviewedAt,
      adminName: draft.adminProfile.fullName,
    };
  }

  async list(query: ListDraftsDto) {
    await this.expireStale();

    const where: Prisma.AiDraftWhereInput = query.status ? { status: query.status } : {};
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.aiDraft.count({ where }),
      this.prisma.aiDraft.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        select: {
          id: true,
          status: true,
          request: true,
          errorCode: true,
          problemId: true,
          kind: true,
          targetProblemId: true,
          createdAt: true,
          reviewedAt: true,
          adminProfile: { select: { fullName: true } },
        },
      }),
    ]);

    return { items: rows.map((row) => this.present(row)), total, page: query.page, pageSize: query.pageSize };
  }

  async get(id: string) {
    await this.expireStale();

    const draft = await this.prisma.aiDraft.findUnique({
      where: { id },
      include: {
        adminProfile: { select: { fullName: true } },
        promptVersion: { select: { versionNumber: true, promptTemplate: { select: { code: true, name: true } } } },
        problem: { select: { id: true, title: true, status: true } },
      },
    });

    if (!draft) {
      throw new NotFoundException(NOT_FOUND);
    }

    const meta = parseMeta(draft.request);
    let target: { id: string; title: string; status: string; testCaseCount: number } | null = null;

    if (draft.kind === 'TEST_CASE' && draft.targetProblemId) {
      const problem = await this.prisma.codingProblem.findUnique({
        where: { id: draft.targetProblemId },
        select: { id: true, title: true, status: true, _count: { select: { testCases: { where: { isActive: true } } } } },
      });

      target = problem
        ? { id: problem.id, title: problem.title, status: problem.status, testCaseCount: problem._count.testCases }
        : null;
    }

    return {
      ...this.present(draft),
      meta,
      proposal: draft.proposal,
      promptVersion: {
        versionNumber: draft.promptVersion.versionNumber,
        code: draft.promptVersion.promptTemplate.code,
        name: draft.promptVersion.promptTemplate.name,
      },
      resultProblem: draft.problem,
      target,
      defaults: { timeLimitMs: DEFAULT_TIME_LIMIT_MS, memoryLimitKb: DEFAULT_MEMORY_LIMIT_KB },
    };
  }

  /** Validate references and build the stored request plus the template variables (business data only). */
  private async buildRequest(dto: CreateDraftDto): Promise<{ meta: DraftRequestMeta; problemText: string }> {
    const base = { constraints: dto.constraints?.trim() ?? '', request: dto.request?.trim() ?? '' };

    if (dto.kind === 'PROBLEM') {
      if (!dto.topicId || !dto.jobPositionId) {
        throw new BadRequestException('topicId: Vui lòng chọn chủ đề và vị trí.');
      }

      const [topic, position] = await Promise.all([
        this.prisma.topic.findFirst({ where: { id: dto.topicId, isActive: true }, select: { id: true, name: true } }),
        this.prisma.jobPosition.findFirst({ where: { id: dto.jobPositionId, isActive: true }, select: { id: true, name: true } }),
      ]);
      const errors: string[] = [];

      if (!topic) {
        errors.push('topicId: Chủ đề không tồn tại hoặc đã ngừng hiệu lực.');
      }

      if (!position) {
        errors.push('jobPositionId: Vị trí không tồn tại hoặc đã ngừng hiệu lực.');
      }

      if (errors.length || !topic || !position) {
        throw new BadRequestException(errors);
      }

      return {
        meta: {
          kind: 'PROBLEM',
          topicId: topic.id,
          topic: topic.name,
          jobPositionId: position.id,
          position: position.name,
          difficulty: dto.difficulty ?? 'MEDIUM',
          problemId: null,
          ...base,
        },
        problemText: '',
      };
    }

    if (!dto.problemId) {
      throw new BadRequestException('problemId: Vui lòng chọn bài toán cần thêm Test Case.');
    }

    const problem = await this.prisma.codingProblem.findUnique({
      where: { id: dto.problemId },
      include: {
        topic: { select: { id: true, name: true } },
        jobPosition: { select: { id: true, name: true } },
        testCases: { where: { isActive: true }, orderBy: { sequence: 'asc' }, select: { visibility: true, inputData: true, expectedOutput: true } },
      },
    });

    if (!problem) {
      throw new BadRequestException('problemId: Bài toán không tồn tại.');
    }

    const samples = problem.testCases.filter((testCase) => testCase.visibility === 'SAMPLE').slice(0, 5);
    const problemText = [
      `Tiêu đề: ${problem.title}`,
      `Đề bài: ${problem.description.slice(0, 6000)}`,
      `Ràng buộc: ${problem.constraints ?? ''}`,
      `Số Test Case hiện có: ${problem.testCases.length}`,
      ...samples.map((testCase) => `Mẫu: vào=${testCase.inputData.slice(0, 300)} ra=${testCase.expectedOutput.slice(0, 300)}`),
    ].join('\n');

    return {
      meta: {
        kind: 'TESTCASES',
        topicId: problem.topic.id,
        topic: problem.topic.name,
        jobPositionId: problem.jobPosition.id,
        position: problem.jobPosition.name,
        difficulty: problem.difficulty,
        problemId: problem.id,
        ...base,
      },
      problemText,
    };
  }

  /**
   * Create a draft request. The same requestKey returns the existing draft without touching the AI again.
   * The AI call runs outside any DB transaction; its outcome is recorded as READY or FAILED.
   */
  async create(adminId: string, dto: CreateDraftDto) {
    await this.expireStale();

    const existing = await this.prisma.aiDraft.findUnique({
      where: { adminProfileId_requestKey: { adminProfileId: adminId, requestKey: dto.requestKey } },
      select: { id: true },
    });

    if (existing) {
      return this.get(existing.id);
    }

    const { meta, problemText } = await this.buildRequest(dto);
    let promptVersionId: string;

    try {
      promptVersionId = (await this.ai.getPromptVersion('CONTENT')).id;
    } catch (error) {
      if (error instanceof AiError) {
        // No prompt means no row can be created (it must reference a version) and the AI is not called.
        throw new ConflictException('Chưa có mẫu prompt sinh nội dung còn hiệu lực gắn với cấu hình AI đang bật. Hãy phát hành mẫu ở mục Prompt trước.');
      }

      throw error;
    }

    let id: string;

    try {
      const row = await this.prisma.aiDraft.create({
        data: {
          adminProfileId: adminId,
          promptVersionId,
          requestKey: dto.requestKey,
          request: JSON.stringify(meta),
          kind: meta.kind === 'TESTCASES' ? 'TEST_CASE' : 'PROBLEM',
          targetProblemId: meta.kind === 'TESTCASES' ? meta.problemId : null,
        },
        select: { id: true },
      });

      id = row.id;
    } catch (error) {
      if (errorCode(error) === 'P2002') {
        // A concurrent request with the same key won the insert.
        const winner = await this.prisma.aiDraft.findUnique({
          where: { adminProfileId_requestKey: { adminProfileId: adminId, requestKey: dto.requestKey } },
          select: { id: true },
        });

        if (winner) {
          return this.get(winner.id);
        }
      }

      this.logger.error(`AI draft insert failed: ${String(error)}`);

      throw new InternalServerErrorException('Không thể tạo yêu cầu. Vui lòng thử lại.');
    }

    await this.generate(id, meta, problemText, promptVersionId);

    return this.get(id);
  }

  /** Runs the prompt version recorded on the draft, so a prompt published meanwhile cannot change what the row says it used. */
  private async generate(id: string, meta: DraftRequestMeta, problemText: string, pinnedVersionId: string) {
    let outcome: { proposal: Prisma.InputJsonObject; promptVersionId: string } | { code: string };

    try {
      const { data, promptVersionId } = await this.ai.runJson(
        'CONTENT',
        {
          kind: meta.kind,
          topic: meta.topic,
          position: meta.position,
          difficulty: meta.difficulty,
          constraints: meta.constraints,
          request: meta.request,
          problem: problemText,
        },
        pinnedVersionId,
      );
      const proposal: DraftProposal | null = parseProposal(meta.kind, data);

      if (!proposal) {
        throw new AiError('AI_BAD_OUTPUT', 'Đầu ra của AI không đúng cấu trúc đề bài hoặc Test Case.');
      }

      outcome = { proposal: proposal as unknown as Prisma.InputJsonObject, promptVersionId };
    } catch (error) {
      if (!(error instanceof AiError)) {
        this.logger.error(`AI draft generation crashed: ${String(error)}`);
      }

      outcome = { code: error instanceof AiError ? error.code : 'AI_ERROR' };
    }

    // Only a still-PENDING row may be settled, so a stale-expired row is never overwritten.
    await this.prisma.aiDraft.updateMany({
      where: { id, status: 'PENDING' },
      data:
        'proposal' in outcome
          ? { status: 'READY', proposal: outcome.proposal, promptVersionId: outcome.promptVersionId, errorCode: null }
          : { status: 'FAILED', errorCode: outcome.code },
    });
  }

  async approve(adminId: string, id: string, dto: ApproveDraftDto) {
    const problemId = await this.transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ status: string; request: string; kind: string; targetId: string | null }[]>`
        SELECT trang_thai AS status, yeu_cau AS request, loai AS kind, bai_toan_dich_id AS "targetId" FROM ban_nhap_ai WHERE id = ${id}::uuid FOR UPDATE`;
      const draft = rows[0];

      if (!draft) {
        throw new NotFoundException(NOT_FOUND);
      }

      if (draft.status !== 'READY') {
        throw new ConflictException('Bản nháp không ở trạng thái Sẵn sàng (có thể đã được duyệt hoặc từ chối). Vui lòng tải lại.');
      }

      const meta = parseMeta(draft.request);

      if (!meta) {
        throw new InternalServerErrorException('Bản nháp có dữ liệu yêu cầu không đọc được.');
      }

      const { cases, errors } = parseCases(dto.testCases);

      if (draft.kind === 'PROBLEM' && !dto.problem) {
        errors.push('problem: Thiếu nội dung đề bài.');
      }

      if (draft.kind === 'TEST_CASE' && dto.testCases.length === 0) {
        errors.push('testCases: Cần giữ lại ít nhất một Test Case để thêm vào bài toán.');
      }

      if (errors.length) {
        throw new BadRequestException(errors);
      }

      let target: string;

      if (draft.kind === 'PROBLEM' && dto.problem) {
        const { topicId, jobPositionId } = meta;

        if (!topicId || !jobPositionId) {
          throw new InternalServerErrorException('Bản nháp đề bài không ghi chủ đề hoặc vị trí.');
        }

        const [topics, positions] = await Promise.all([
          tx.$queryRaw<{ isActive: boolean }[]>`SELECT con_hieu_luc AS "isActive" FROM chu_de WHERE id = ${topicId}::uuid FOR SHARE`,
          tx.$queryRaw<{ isActive: boolean }[]>`SELECT con_hieu_luc AS "isActive" FROM vi_tri WHERE id = ${jobPositionId}::uuid FOR SHARE`,
        ]);

        if (!topics[0]?.isActive || !positions[0]?.isActive) {
          throw new ConflictException('Chủ đề hoặc vị trí của bản nháp đã ngừng hiệu lực nên chưa thể lưu bài toán.');
        }

        // The catalogue shows problems by title: a second one with the same title in the same topic and position is refused.
        const duplicate = await tx.codingProblem.findFirst({
          where: { topicId, jobPositionId, title: { equals: dto.problem.title.trim(), mode: 'insensitive' } },
          select: { id: true },
        });

        if (duplicate) {
          throw new ConflictException('Đã có bài toán trùng tiêu đề trong chủ đề và vị trí này. Hãy đổi tiêu đề trước khi lưu.');
        }

        // Always DRAFT: AI output is never published automatically.
        const problem = await tx.codingProblem.create({
          data: {
            topicId,
            jobPositionId,
            title: dto.problem.title,
            description: dto.problem.description,
            constraints: dto.problem.constraints?.trim() ? dto.problem.constraints : null,
            difficulty: dto.problem.difficulty,
            status: 'DRAFT',
            lastEditorId: adminId,
            updatedAt: new Date(),
          },
        });

        if (cases.length) {
          await tx.testCase.createMany({
            data: cases.map((testCase, index) => ({ ...testCase, problemId: problem.id, sequence: index + 1 })),
          });
        }

        target = problem.id;
      } else {
        const targetId = draft.targetId;

        if (!targetId) {
          throw new InternalServerErrorException('Bản nháp Test Case không ghi bài toán đích.');
        }

        const locked = await tx.$queryRaw<{ updatedAt: Date; status: string }[]>`
          SELECT updated_at AS "updatedAt", trang_thai AS status FROM bai_toan WHERE id = ${targetId}::uuid FOR UPDATE`;

        if (locked[0] && locked[0].status === 'HIDDEN') {
          throw new ConflictException('Bài toán đích đang bị ẩn nên không thể thêm Test Case. Hãy bật lại bài toán trước.');
        }

        if (!locked[0]) {
          throw new ConflictException('Bài toán đích không còn tồn tại nên không thể thêm Test Case.');
        }

        const last = await tx.testCase.aggregate({ where: { problemId: targetId }, _max: { sequence: true } });
        const start = last._max.sequence ?? 0;

        await tx.testCase.createMany({
          data: cases.map((testCase, index) => ({ ...testCase, problemId: targetId, sequence: start + index + 1 })),
        });
        // Bump the version so a stale editor of the problem gets a conflict instead of overwriting.
        await tx.codingProblem.update({
          where: { id: targetId },
          data: { lastEditorId: adminId, updatedAt: new Date(Math.max(Date.now(), locked[0].updatedAt.getTime() + 1)) },
        });
        target = targetId;
      }

      // The output problem is recorded only for PROBLEM drafts; a TEST_CASE draft keeps its input target in targetProblemId.
      await tx.aiDraft.update({
        where: { id },
        data: { status: 'APPROVED', problemId: draft.kind === 'PROBLEM' ? target : null, reviewedAt: new Date() },
      });

      return target;
    });

    return { ...(await this.get(id)), approvedProblemId: problemId };
  }

  async reject(id: string) {
    await this.transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ status: string }[]>`
        SELECT trang_thai AS status FROM ban_nhap_ai WHERE id = ${id}::uuid FOR UPDATE`;

      if (!rows[0]) {
        throw new NotFoundException(NOT_FOUND);
      }

      if (rows[0].status !== 'READY') {
        throw new ConflictException('Chỉ bản nháp ở trạng thái Sẵn sàng mới có thể từ chối. Vui lòng tải lại.');
      }

      await tx.aiDraft.update({ where: { id }, data: { status: 'REJECTED', reviewedAt: new Date() } });
    });

    return this.get(id);
  }
}
