import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { preview, referenceCode } from '../../feedback/feedback.constants.js';
import type { FeedbackStatus } from '../../feedback/feedback.constants.js';
import { dayBounds } from '../dashboard/date-range.js';
import type { HandleFeedbackDto, ListAdminFeedbackDto } from './admin-feedback.dto.js';

const STATUS_LABEL: Record<FeedbackStatus, string> = {
  OPEN: 'Mới tiếp nhận',
  IN_PROGRESS: 'Đang xử lý',
  RESOLVED: 'Đã xử lý',
  REJECTED: 'Không phù hợp',
};

/** A finished item can only be reopened as "Đang xử lý"; nothing returns to "Mới tiếp nhận". */
const TRANSITIONS: Record<FeedbackStatus, readonly FeedbackStatus[]> = {
  OPEN: ['IN_PROGRESS', 'RESOLVED', 'REJECTED'],
  IN_PROGRESS: ['IN_PROGRESS', 'RESOLVED', 'REJECTED'],
  RESOLVED: ['IN_PROGRESS'],
  REJECTED: ['IN_PROGRESS'],
};

const REFERENCE = /^PH-([0-9A-F]{8})$/i;

@Injectable()
export class AdminFeedbackService {
  private readonly logger = new Logger(AdminFeedbackService.name);

  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListAdminFeedbackDto) {
    const bounds = dayBounds(query.from, query.to);
    const reference = query.q ? REFERENCE.exec(query.q) : null;
    const referenceIds = reference
      ? (
          await this.prisma.$queryRaw<{ id: string }[]>`SELECT id::text AS id FROM phan_hoi WHERE id::text LIKE ${`${reference[1].toLowerCase()}%`}`
        ).map((row) => row.id)
      : [];

    const where: Prisma.UserFeedbackWhereInput = {
      type: query.type,
      status: query.status,
      ...(bounds.gte || bounds.lt ? { createdAt: bounds } : {}),
      ...(query.q
        ? {
            OR: [
              { content: { contains: query.q, mode: 'insensitive' } },
              { userProfile: { is: { fullName: { contains: query.q, mode: 'insensitive' } } } },
              { userProfile: { is: { account: { is: { email: { contains: query.q, mode: 'insensitive' } } } } } },
              ...(referenceIds.length > 0 ? [{ id: { in: referenceIds } }] : []),
            ],
          }
        : {}),
    };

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
          createdAt: true,
          resolvedAt: true,
          userProfile: { select: { id: true, fullName: true, account: { select: { email: true } } } },
        },
      }),
    ]);

    return {
      total,
      page: query.page,
      pageSize: query.pageSize,
      items: rows.map((row) => ({
        id: row.id,
        referenceCode: referenceCode(row.id),
        type: row.type,
        status: row.status,
        preview: preview(row.content, 160),
        createdAt: row.createdAt,
        resolvedAt: row.resolvedAt,
        sender: { id: row.userProfile.id, fullName: row.userProfile.fullName, email: row.userProfile.account.email },
      })),
    };
  }

  async get(id: string) {
    return this.detail(this.prisma, id);
  }

  /** UC30 - record handling; content and sender stay untouched, the revision shown to the admin must still be current. */
  async handle(adminId: string, id: string, dto: HandleFeedbackDto) {
    const note = dto.resolutionResult?.trim() ?? '';
    const final = dto.status === 'RESOLVED' || dto.status === 'REJECTED';

    if (final && note.length === 0) {
      throw new BadRequestException('resolutionResult: Vui lòng nhập nội dung xử lý khi chọn “Đã xử lý” hoặc “Không phù hợp”.');
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM phan_hoi WHERE id = ${id}::uuid FOR UPDATE`;
        const row = await tx.userFeedback.findUnique({
          where: { id },
          select: { status: true, createdAt: true, resolutionResult: true, revision: true },
        });

        if (!row) {
          throw new NotFoundException('Phản hồi không còn tồn tại. Vui lòng trở về danh sách.');
        }

        if (row.revision !== dto.expectedRevision) {
          throw new ConflictException(
            'Phản hồi vừa được quản trị viên khác cập nhật. Dữ liệu đã được làm mới, vui lòng kiểm tra rồi xử lý lại; thay đổi của bạn chưa được ghi.',
          );
        }

        if (!TRANSITIONS[row.status as FeedbackStatus]?.includes(dto.status)) {
          throw new BadRequestException(
            `status: Không thể chuyển phản hồi từ “${STATUS_LABEL[row.status as FeedbackStatus] ?? row.status}” sang “${STATUS_LABEL[dto.status]}”.`,
          );
        }

        const now = new Date();
        await tx.userFeedback.update({
          where: { id },
          data: {
            status: dto.status,
            assignedAdminProfileId: adminId,
            resolutionResult: note.length > 0 ? note : row.resolutionResult,
            resolvedAt: final ? (now > row.createdAt ? now : row.createdAt) : null,
            revision: { increment: 1 },
          },
        });

        return this.detail(tx, id);
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error('Could not save feedback handling', error instanceof Error ? error.stack : String(error));
      throw new InternalServerErrorException('Không thể lưu xử lý. Dữ liệu trước đó được giữ nguyên, vui lòng thử lại.');
    }
  }

  private async detail(client: Prisma.TransactionClient, id: string) {
    const row = await client.userFeedback.findUnique({
      where: { id },
      select: {
        id: true,
        type: true,
        status: true,
        content: true,
        resolutionResult: true,
        revision: true,
        createdAt: true,
        resolvedAt: true,
        userProfile: { select: { id: true, fullName: true, account: { select: { email: true } } } },
        assignedAdmin: { select: { id: true, fullName: true } },
        problem: { select: { id: true, title: true, status: true } },
        question: { select: { id: true, content: true, problem: { select: { id: true, title: true, status: true } } } },
      },
    });

    if (!row) {
      throw new NotFoundException('Phản hồi không còn tồn tại. Vui lòng trở về danh sách.');
    }

    return {
      id: row.id,
      referenceCode: referenceCode(row.id),
      type: row.type,
      status: row.status,
      content: row.content,
      resolutionResult: row.resolutionResult,
      revision: row.revision,
      createdAt: row.createdAt,
      resolvedAt: row.resolvedAt,
      sender: { id: row.userProfile.id, fullName: row.userProfile.fullName, email: row.userProfile.account.email },
      assignedAdmin: row.assignedAdmin,
      problem: row.problem ?? row.question?.problem ?? null,
      question: row.question ? { id: row.question.id, content: preview(row.question.content, 800) } : null,
    };
  }
}
