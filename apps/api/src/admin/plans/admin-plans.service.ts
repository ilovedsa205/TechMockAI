import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { SavePlanDto } from './plan.dto.js';

@Injectable()
export class AdminPlansService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.servicePlan.findMany({
      orderBy: [{ isDefault: 'desc' }, { name: 'asc' }, { id: 'asc' }],
      include: { _count: { select: { entitlements: true } } },
    });
  }

  async get(id: string) {
    const plan = await this.prisma.servicePlan.findUnique({
      where: { id }, include: { _count: { select: { entitlements: true } } },
    });
    if (!plan) throw new NotFoundException('Gói dịch vụ không tồn tại.');
    return plan;
  }

  async save(adminId: string, dto: SavePlanDto, id?: string) {
    if (dto.isDefault && !dto.isActive) {
      throw new BadRequestException('Gói mặc định phải còn hiệu lực.');
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        // Serialize catalogue mutations, including switching the singleton default.
        // Plain SELECTs (pricing/registration) are not blocked by this lock.
        await tx.$executeRaw`LOCK TABLE "goi_dich_vu" IN SHARE ROW EXCLUSIVE MODE`;
        if (id) {
          const existing = await tx.servicePlan.findUnique({ where: { id } });
          if (!existing) throw new NotFoundException('Gói dịch vụ không tồn tại.');
          if (existing.isDefault && (!dto.isDefault || !dto.isActive)) {
            throw new ConflictException('Hãy chọn gói mặc định khác trước khi ngừng áp dụng gói này.');
          }
          // A granted plan keeps its code: entitlements and the pricing page refer to it.
          if (existing.code !== dto.code && (await tx.userEntitlement.count({ where: { servicePlanId: id } })) > 0) {
            throw new ConflictException('Gói đã được cấp cho người dùng nên không thể đổi mã gói.');
          }
        }
        if (dto.isDefault) {
          const current = await tx.servicePlan.findFirst({ where: { isDefault: true, ...(id ? { id: { not: id } } : {}) }, select: { name: true } });

          if (current && !dto.confirmReplaceDefault) {
            throw new ConflictException(`Gói "${current.name}" đang là gói mặc định. Hãy xác nhận thay thế gói mặc định.`);
          }

          await tx.servicePlan.updateMany({
            where: { isDefault: true, ...(id ? { id: { not: id } } : {}) },
            data: { isDefault: false },
          });
        }
        const data = {
          code: dto.code, name: dto.name, benefits: dto.benefits,
          publishedPrice: new Prisma.Decimal(dto.publishedPrice), currencyCode: dto.currencyCode,
          sessionLimit: dto.sessionLimit, hintLimit: dto.hintLimit, durationDays: dto.durationDays,
          isPublic: dto.isPublic, isDefault: dto.isDefault, isActive: dto.isActive, adminId,
        };
        // Existing entitlements are immutable snapshots: never update them here.
        return id
          ? tx.servicePlan.update({ where: { id }, data })
          : tx.servicePlan.create({ data });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Mã gói đã tồn tại hoặc gói mặc định vừa thay đổi. Vui lòng tải lại.');
      }
      throw error;
    }
  }

  async remove(id: string) {
    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.$executeRaw`LOCK TABLE "goi_dich_vu" IN SHARE ROW EXCLUSIVE MODE`;
        const plan = await tx.servicePlan.findUnique({ where: { id } });
        if (!plan) throw new NotFoundException('Gói dịch vụ không tồn tại.');
        if (plan.isDefault) throw new ConflictException('Không thể xóa gói mặc định. Hãy chọn gói mặc định khác trước.');
        // The FK also closes the race against a concurrent entitlement grant.
        await tx.servicePlan.delete({ where: { id } });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new ConflictException('Gói đã được cấp cho người dùng. Chỉ được ngừng áp dụng, không được xóa.');
      }
      throw error;
    }
  }
}
