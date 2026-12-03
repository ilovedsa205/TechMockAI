import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { preview, referenceCode } from './feedback.constants.js';
import type { CreateFeedbackDto, ListMyFeedbackDto } from './feedback.dto.js';

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** UC19 - save feedback of the caller. Context the caller may not attach is refused, never silently dropped. */
  async create(userId: string, dto: CreateFeedbackDto) {
    const problemId = dto.problemId ?? null;
    const questionId = dto.questionId ?? null;

    if (dto.type === 'QUESTION') {
      if (!questionId) {
        throw new BadRequestException('questionId: Báo lỗi câu hỏi cần gắn với một câu hỏi trong phiên phỏng vấn của bạn.');
      }
      if (problemId) {
        throw new BadRequestException('problemId: Báo lỗi câu hỏi không gắn bài toán. Hãy bỏ bài toán hoặc chọn loại “Lỗi bài toán”.');
      }
    } else if (dto.type === 'PROBLEM') {
      if (!problemId) {
        throw new BadRequestException('problemId: Báo lỗi bài toán cần gắn với một bài toán.');
      }
      if (questionId) {
        throw new BadRequestException('questionId: Báo lỗi bài toán không gắn câu hỏi. Hãy bỏ câu hỏi hoặc chọn loại “Lỗi câu hỏi”.');
      }
    } else if (problemId || questionId) {
      throw new BadRequestException('type: Phản hồi chung không gắn bài toán hoặc câu hỏi. Hãy bỏ ngữ cảnh rồi gửi lại.');
    }

    if (questionId) {
      const own = await this.prisma.interviewQuestion.findFirst({
        where: { id: questionId, entry: { is: { session: { is: { userProfileId: userId } } } } },
        select: { id: true },
      });
      if (!own) {
        throw new BadRequestException(
          'questionId: Câu hỏi không tồn tại hoặc không thuộc phiên phỏng vấn của bạn nên không thể gắn vào phản hồi. Phản hồi chưa được gửi; bạn có thể gửi phản hồi chung.',
        );
      }
    }

    if (problemId) {
      const published = await this.prisma.codingProblem.findFirst({
        where: { id: problemId, status: 'PUBLISHED' },
        select: { id: true },
      });
      if (!published) {
        throw new BadRequestException(
          'problemId: Bài toán không tồn tại hoặc đã ngừng công khai nên không thể gắn vào phản hồi. Phản hồi chưa được gửi; bạn có thể gửi phản hồi chung.',
        );
      }
    }

    const select = { id: true, type: true, status: true, createdAt: true } as const;

    try {
      // The sender-scoped request key makes a repeated submit return the stored row instead of a second one.
      const existing = await this.prisma.userFeedback.findUnique({
        where: { userProfileId_requestKey: { userProfileId: userId, requestKey: dto.requestKey } },
        select,
      });

      if (existing) {
        return { ...existing, referenceCode: referenceCode(existing.id), duplicate: true };
      }

      try {
        const created = await this.prisma.userFeedback.create({
          data: { userProfileId: userId, requestKey: dto.requestKey, type: dto.type, content: dto.content, problemId, questionId },
          select,
        });

        return { ...created, referenceCode: referenceCode(created.id), duplicate: false };
      } catch (error) {
        // A concurrent submit with the same key won the unique index: return its row.
        if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
          const winner = await this.prisma.userFeedback.findUniqueOrThrow({
            where: { userProfileId_requestKey: { userProfileId: userId, requestKey: dto.requestKey } },
            select,
          });

          return { ...winner, referenceCode: referenceCode(winner.id), duplicate: true };
        }

        throw error;
      }
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error('Could not save feedback', error instanceof Error ? error.stack : String(error));
      throw new InternalServerErrorException('Chưa gửi được phản hồi do lỗi hệ thống. Nội dung của bạn chưa được lưu, vui lòng thử lại.');
    }
  }

  async listMine(userId: string, query: ListMyFeedbackDto) {
    const where = { userProfileId: userId };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.userFeedback.count({ where }),
      this.prisma.userFeedback.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        select: {
          id: true,
          type: true,
          status: true,
          content: true,
          resolutionResult: true,
          createdAt: true,
          resolvedAt: true,
          problem: { select: { id: true, title: true } },
          question: { select: { content: true } },
        },
      }),
    ]);

    return {
      total,
      page: query.page,
      pageSize: query.pageSize,
      items: rows.map((row) => {
        const final = row.status === 'RESOLVED' || row.status === 'REJECTED';
        return {
          id: row.id,
          referenceCode: referenceCode(row.id),
          type: row.type,
          status: row.status,
          content: row.content,
          resolutionResult: final ? row.resolutionResult : null,
          createdAt: row.createdAt,
          resolvedAt: row.resolvedAt,
          problem: row.problem,
          questionPreview: row.question ? preview(row.question.content, 200) : null,
        };
      }),
    };
  }

  /** Text of one of the caller's own interview questions, so the form can show what is being reported. */
  async questionContext(userId: string, questionId: string) {
    const question = await this.prisma.interviewQuestion.findFirst({
      where: { id: questionId, entry: { is: { session: { is: { userProfileId: userId } } } } },
      select: { id: true, content: true },
    });

    if (!question) {
      throw new NotFoundException('Câu hỏi không tồn tại hoặc không thuộc phiên phỏng vấn của bạn.');
    }

    return { id: question.id, content: preview(question.content, 600) };
  }
}
