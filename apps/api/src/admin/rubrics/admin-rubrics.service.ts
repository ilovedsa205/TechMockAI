import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateRubricDto, RubricStatusDto, SaveCriteriaDto } from './admin-rubrics.dto.js';
import { formatScaled, parseCriteria, publishErrors } from './rubric-criteria.js';

const NOT_FOUND = 'Rubric hoặc phiên bản không còn tồn tại. Vui lòng trở về danh sách.';

function errorCode(error: unknown): string | undefined {
  return error && typeof error === 'object' && 'code' in error ? String(error.code) : undefined;
}

type CriterionRow = { code: string; name: string; description: string; weight: Prisma.Decimal; maxScore: Prisma.Decimal; sequence: number };

/** Decimal(6,5) fraction -> integer units of 0.001 percent, without floats. */
function scaledOf(weight: Prisma.Decimal): number {
  return Math.round(weight.mul(100000).toNumber());
}

function present(row: CriterionRow) {
  return {
    code: row.code,
    name: row.name,
    description: row.description,
    weightPercent: formatScaled(scaledOf(row.weight)),
    maxScore: row.maxScore.toString(),
    sequence: row.sequence,
  };
}

@Injectable()
export class AdminRubricsService {
  constructor(private readonly prisma: PrismaService) {}

  private async transaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    try {
      return await this.prisma.$transaction(work);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      const code = errorCode(error);

      if (code === 'P2002') {
        throw new ConflictException('code: Mã rubric đã tồn tại. Hãy chọn mã khác.');
      }

      if (code === 'P2003') {
        throw new ConflictException('Phiên bản đã được dùng bởi phiên phỏng vấn nên không thể xóa.');
      }

      if (code === 'P2025') {
        throw new NotFoundException(NOT_FOUND);
      }

      throw new InternalServerErrorException('Không thể lưu thay đổi. Dữ liệu trước đó được giữ nguyên. Vui lòng thử lại.');
    }
  }

  private summarize(version: {
    id: string;
    versionNumber: number;
    status: string;
    createdAt: Date;
    criteria: { weight: Prisma.Decimal }[];
  }) {
    const total = version.criteria.reduce((sum, criterion) => sum + scaledOf(criterion.weight), 0);

    return {
      id: version.id,
      versionNumber: version.versionNumber,
      status: version.status,
      createdAt: version.createdAt,
      criteriaCount: version.criteria.length,
      weightTotalPercent: formatScaled(total),
      weightTotalExact: total === 100000,
    };
  }

  private readonly versionSummarySelect = {
    id: true,
    versionNumber: true,
    status: true,
    createdAt: true,
    criteria: { select: { weight: true } },
  } as const;

  async list() {
    const rubrics = await this.prisma.rubric.findMany({
      orderBy: [{ code: 'asc' }],
      include: { versions: { orderBy: { versionNumber: 'desc' }, select: this.versionSummarySelect } },
    });

    return rubrics.map(({ versions, ...rubric }) => ({ ...rubric, versions: versions.map((version) => this.summarize(version)) }));
  }

  async get(id: string) {
    const rubric = await this.prisma.rubric.findUnique({
      where: { id },
      include: { versions: { orderBy: { versionNumber: 'desc' }, select: this.versionSummarySelect } },
    });

    if (!rubric) {
      throw new NotFoundException(NOT_FOUND);
    }

    const { versions, ...rest } = rubric;

    return { ...rest, versions: versions.map((version) => this.summarize(version)) };
  }

  async getVersion(versionId: string) {
    const version = await this.prisma.rubricVersion.findUnique({
      where: { id: versionId },
      include: {
        rubric: { select: { id: true, code: true, name: true, isActive: true } },
        admin: { select: { fullName: true } },
        criteria: { orderBy: { sequence: 'asc' } },
      },
    });

    if (!version) {
      throw new NotFoundException(NOT_FOUND);
    }

    const { criteria, ...rest } = version;
    const total = criteria.reduce((sum, criterion) => sum + scaledOf(criterion.weight), 0);

    return { ...rest, criteria: criteria.map(present), weightTotalPercent: formatScaled(total) };
  }

  async create(adminId: string, dto: CreateRubricDto) {
    const versionId = await this.transaction(async (tx) => {
      const rubric = await tx.rubric.create({
        data: { code: dto.code, name: dto.name, versions: { create: { versionNumber: 1, status: 'DRAFT', adminId } } },
        include: { versions: { select: { id: true } } },
      });

      return rubric.versions[0]?.id ?? '';
    });

    return this.getVersion(versionId);
  }

  /** Draft cloned from the latest version; the rubric row lock serializes numbering and the one-draft rule. */
  async createDraft(adminId: string, rubricId: string) {
    const versionId = await this.transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ isActive: boolean }[]>`
        SELECT con_hieu_luc AS "isActive" FROM rubric WHERE id = ${rubricId}::uuid FOR UPDATE`;

      if (!rows[0]) {
        throw new NotFoundException(NOT_FOUND);
      }

      if (!rows[0].isActive) {
        throw new ConflictException('Rubric đã ngừng dùng. Hãy bật lại rubric trước khi tạo phiên bản mới.');
      }

      const versions = await tx.rubricVersion.findMany({
        where: { rubricId },
        orderBy: { versionNumber: 'desc' },
        include: { criteria: { orderBy: { sequence: 'asc' } } },
      });

      if (versions.some((version) => version.status === 'DRAFT')) {
        throw new ConflictException('Rubric đã có một bản nháp. Hãy chỉnh sửa hoặc hủy bản nháp đó trước.');
      }

      const latest = versions[0];
      const created = await tx.rubricVersion.create({
        data: { rubricId, versionNumber: (latest?.versionNumber ?? 0) + 1, status: 'DRAFT', adminId },
      });

      if (latest?.criteria.length) {
        await tx.rubricCriterion.createMany({
          data: latest.criteria.map((criterion) => ({
            rubricVersionId: created.id,
            code: criterion.code,
            name: criterion.name,
            description: criterion.description,
            weight: criterion.weight,
            maxScore: criterion.maxScore,
            sequence: criterion.sequence,
          })),
        });
      }

      return created.id;
    });

    return this.getVersion(versionId);
  }

  /** Lock the version row; every mutation of a version goes through this to serialize with publish. */
  private async lockVersion(tx: Prisma.TransactionClient, versionId: string) {
    const rows = await tx.$queryRaw<{ status: string }[]>`
      SELECT trang_thai AS status FROM phien_ban_rubric WHERE id = ${versionId}::uuid FOR UPDATE`;

    if (!rows[0]) {
      throw new NotFoundException(NOT_FOUND);
    }

    return rows[0].status;
  }

  private requireDraft(status: string) {
    if (status !== 'DRAFT') {
      throw new ConflictException('Phiên bản đã công bố nên không thể sửa hay xóa. Hãy tạo phiên bản mới để thay đổi.');
    }
  }

  async saveCriteria(versionId: string, dto: SaveCriteriaDto) {
    await this.transaction(async (tx) => {
      this.requireDraft(await this.lockVersion(tx, versionId));

      const { criteria, errors } = parseCriteria(dto.criteria);

      if (errors.length) {
        throw new BadRequestException(errors);
      }

      await tx.rubricCriterion.deleteMany({ where: { rubricVersionId: versionId } });
      await tx.rubricCriterion.createMany({
        data: criteria.map((criterion) => ({
          rubricVersionId: versionId,
          code: criterion.code,
          name: criterion.name,
          description: criterion.description,
          weight: criterion.weightFraction,
          maxScore: criterion.maxScore,
          sequence: criterion.sequence,
        })),
      });
    });

    return this.getVersion(versionId);
  }

  async publish(versionId: string) {
    await this.transaction(async (tx) => {
      this.requireDraft(await this.lockVersion(tx, versionId));

      // An inactive rubric is not offered to new sessions, so a version published into it would never be used.
      const owner = await tx.rubricVersion.findUniqueOrThrow({ where: { id: versionId }, select: { rubric: { select: { isActive: true } } } });

      if (!owner.rubric.isActive) {
        throw new ConflictException('Rubric đang tắt nên không thể phát hành phiên bản. Hãy bật lại rubric trước.');
      }

      const rows = await tx.rubricCriterion.findMany({ where: { rubricVersionId: versionId }, orderBy: { sequence: 'asc' } });
      // Re-run the row rules against what is actually stored, then the total on exact integers.
      const { criteria, errors } = parseCriteria(
        rows.map((row) => ({ ...row, weight: formatScaled(scaledOf(row.weight)), maxScore: row.maxScore.toString() })),
      );
      const problems = [...errors, ...(errors.length ? [] : publishErrors(criteria))];

      if (problems.length) {
        throw new BadRequestException(problems);
      }

      await tx.rubricVersion.update({ where: { id: versionId }, data: { status: 'PUBLISHED' } });
    });

    return this.getVersion(versionId);
  }

  async deleteDraft(versionId: string) {
    await this.transaction(async (tx) => {
      this.requireDraft(await this.lockVersion(tx, versionId));

      const version = await tx.rubricVersion.findUniqueOrThrow({ where: { id: versionId }, select: { rubricId: true } });

      if ((await tx.rubricVersion.count({ where: { rubricId: version.rubricId } })) <= 1) {
        throw new ConflictException('Không thể xóa phiên bản duy nhất của rubric. Hãy chỉnh sửa bản nháp này hoặc tắt rubric.');
      }

      await tx.rubricCriterion.deleteMany({ where: { rubricVersionId: versionId } });
      await tx.rubricVersion.delete({ where: { id: versionId } });
    });
  }

  async setStatus(id: string, dto: RubricStatusDto) {
    await this.transaction(async (tx) => {
      const existing = await tx.rubric.findUnique({ where: { id }, select: { id: true } });

      if (!existing) {
        throw new NotFoundException(NOT_FOUND);
      }

      await tx.rubric.update({ where: { id }, data: { isActive: dto.isActive } });
    });

    return this.get(id);
  }
}
