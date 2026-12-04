import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';

import { asText } from '../ai/ai-output.js';
import { AiError } from '../ai/ai.error.js';
import { AiService } from '../ai/ai.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { SubmitQuestionnaireDto } from './questionnaires.dto.js';

/** What the user reviews and confirms; also what the interview prompt receives. */
export interface QuestionnaireData {
  summary: string;
  skills: string[];
  interviewFocus: string[];
}

const strings = (value: unknown, maxItems: number, maxLength: number): string[] =>
  (Array.isArray(value) ? value : [])
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .slice(0, maxItems)
    .map((item) => item.trim().slice(0, maxLength));

/** Coerce untrusted JSON (AI output or user edits) into the QuestionnaireData shape, bounding every field. */
export function parseQuestionnaireData(input: unknown): QuestionnaireData {
  const source = typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};

  return {
    summary: asText(source['summary']).slice(0, 2000),
    skills: strings(source['skills'], 50, 80),
    interviewFocus: strings(source['interviewFocus'], 20, 200),
  };
}

@Injectable()
export class QuestionnairesService {
  private readonly logger = new Logger(QuestionnairesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
  ) {}

  /** Store the answers, then analyse them. The same requestKey returns the stored row without calling the AI again. */
  async submit(userId: string, dto: SubmitQuestionnaireDto) {
    const existing = await this.prisma.questionnaireSubmission.findFirst({
      where: { userProfileId: userId, requestKey: dto.requestKey },
      select: { id: true },
    });

    if (existing) {
      return this.get(userId, existing.id);
    }

    // consent_at must not be later than created_at, so both come from the same clock reading.
    const now = new Date();
    let id: string;

    try {
      const created = await this.prisma.questionnaireSubmission.create({
        data: {
          userProfileId: userId,
          questionnaireVersion: dto.questionnaireVersion,
          requestKey: dto.requestKey,
          answers: {
            level: dto.answers.level,
            yearsExperience: dto.answers.yearsExperience,
            languages: dto.answers.languages,
            strengths: dto.answers.strengths,
            goals: dto.answers.goals,
            weeklyHours: dto.answers.weeklyHours,
          },
          consentedAt: now,
          createdAt: now,
        },
        select: { id: true },
      });

      id = created.id;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const duplicate = await this.prisma.questionnaireSubmission.findFirst({
          where: { userProfileId: userId, requestKey: dto.requestKey },
          select: { id: true },
        });

        if (duplicate) {
          return this.get(userId, duplicate.id);
        }
      }

      throw error;
    }

    return this.analyze(userId, id);
  }

  /** Ask the AI for a structured summary (outside any transaction). Safe to retry until the survey is confirmed. */
  async analyze(userId: string, submissionId: string) {
    const submission = await this.owned(userId, submissionId);

    if (submission.status === 'CONFIRMED') {
      throw new ConflictException('Phiếu khảo sát đã được xác nhận nên không phân tích lại.');
    }

    try {
      const { data, promptVersionId } = await this.ai.runJson('QUESTIONNAIRE_ANALYSIS', {
        answers: JSON.stringify(submission.answers),
      });

      await this.prisma.questionnaireSubmission.updateMany({
        where: { id: submissionId, status: { not: 'CONFIRMED' } },
        data: {
          status: 'ANALYZED',
          aiData: parseQuestionnaireData(data) as unknown as Prisma.InputJsonObject,
          promptVersionId,
          analyzedAt: new Date(),
          errorCode: null,
        },
      });
    } catch (error) {
      this.logger.warn(`Questionnaire ${submissionId} failed: ${String(error)}`);

      await this.prisma.questionnaireSubmission.updateMany({
        where: { id: submissionId, status: { not: 'CONFIRMED' } },
        data: { status: 'FAILED', errorCode: error instanceof AiError ? error.code : 'ANALYZE_ERROR' },
      });
    }

    return this.get(userId, submissionId);
  }

  async list(userId: string) {
    const rows = await this.prisma.questionnaireSubmission.findMany({
      where: { userProfileId: userId },
      orderBy: { createdAt: 'desc' },
      include: { confirmation: { select: { id: true } } },
    });

    return rows.map((row) => ({ ...this.present(row), confirmationId: row.confirmation?.id ?? null }));
  }

  async get(userId: string, submissionId: string) {
    const row = await this.prisma.questionnaireSubmission.findFirst({
      where: { id: submissionId, userProfileId: userId },
      include: { confirmation: true },
    });

    if (!row) {
      throw new NotFoundException('Không tìm thấy phiếu khảo sát.');
    }

    return {
      ...this.present(row),
      confirmationId: row.confirmation?.id ?? null,
      confirmation: row.confirmation
        ? { id: row.confirmation.id, confirmedAt: row.confirmation.confirmedAt, data: row.confirmation.confirmedData }
        : null,
    };
  }

  /** The user reviews and edits the AI result, then confirms it; only confirmed data may personalise a session. */
  async confirm(userId: string, submissionId: string, data: unknown) {
    const submission = await this.owned(userId, submissionId);
    const already = await this.prisma.questionnaireConfirmation.count({ where: { questionnaireSubmissionId: submissionId } });

    if (already > 0) {
      throw new ConflictException('Phiếu khảo sát này đã được xác nhận.');
    }

    if (submission.status !== 'ANALYZED') {
      throw new ConflictException('Phiếu khảo sát chưa được phân tích thành công.');
    }

    const parsed = parseQuestionnaireData(data);

    if (!parsed.summary && parsed.skills.length === 0) {
      throw new BadRequestException(['Cần ít nhất tóm tắt hoặc kỹ năng.']);
    }

    try {
      const row = await this.prisma.$transaction(async (tx) => {
        const created = await tx.questionnaireConfirmation.create({
          data: { questionnaireSubmissionId: submissionId, confirmedData: parsed as unknown as Prisma.InputJsonObject },
        });

        await tx.questionnaireSubmission.update({ where: { id: submissionId }, data: { status: 'CONFIRMED' } });

        return created;
      });

      return { id: row.id, confirmedAt: row.confirmedAt, data: parsed };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Phiếu khảo sát này đã được xác nhận.');
      }

      throw error;
    }
  }

  private async owned(userId: string, submissionId: string) {
    const submission = await this.prisma.questionnaireSubmission.findFirst({ where: { id: submissionId, userProfileId: userId } });

    if (!submission) {
      throw new NotFoundException('Không tìm thấy phiếu khảo sát.');
    }

    return submission;
  }

  private present(row: {
    id: string;
    questionnaireVersion: string;
    answers: Prisma.JsonValue;
    status: string;
    aiData: Prisma.JsonValue | null;
    errorCode: string | null;
    createdAt: Date;
    analyzedAt: Date | null;
  }) {
    return {
      id: row.id,
      questionnaireVersion: row.questionnaireVersion,
      answers: row.answers,
      status: row.status,
      analysis: row.aiData,
      errorCode: row.errorCode,
      createdAt: row.createdAt,
      analyzedAt: row.analyzedAt,
    };
  }
}
