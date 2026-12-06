import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AccountStatus, GrantEntitlementDto, ListUsersDto } from './dto/admin-users.dto.js';

const DAY_MS = 86_400_000;

@Injectable()
export class AdminUsersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListUsersDto) {
    const where: Prisma.AccountWhereInput = {
      role: 'USER',
      status: query.status,
      ...(query.q
        ? {
            OR: [
              { email: { contains: query.q, mode: 'insensitive' } },
              {
                userProfile: {
                  fullName: { contains: query.q, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.account.count({ where }),
      this.prisma.account.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        select: {
          id: true,
          email: true,
          status: true,
          createdAt: true,
          userProfile: {
            select: {
              fullName: true,
              phone: true,
              entitlements: {
                orderBy: { startsAt: 'desc' },
                take: 1,
                select: {
                  endsAt: true,
                  sessionLimit: true,
                  servicePlan: { select: { name: true } },
                  _count: { select: { interviewUsages: true } },
                },
              },
            },
          },
        },
      }),
    ]);

    return {
      total,
      page: query.page,
      pageSize: query.pageSize,
      items: rows.map(({ userProfile, ...account }) => {
        const latest = userProfile?.entitlements[0] ?? null;

        return {
          ...account,
          userProfile: userProfile ? { fullName: userProfile.fullName, phone: userProfile.phone } : null,
          entitlement: latest
            ? {
                planName: latest.servicePlan.name,
                endsAt: latest.endsAt,
                sessionLimit: latest.sessionLimit,
                used: latest._count.interviewUsages,
              }
            : null,
        };
      }),
    };
  }

  /** Lock or unlock a USER account; locking revokes every live session. */
  async setStatus(adminId: string, accountId: string, status: AccountStatus) {
    if (adminId === accountId) {
      throw new ForbiddenException('Không thể tự khóa tài khoản của chính mình.');
    }

    const target = await this.prisma.account.findUnique({
      where: { id: accountId },
      select: { role: true, status: true },
    });

    if (!target) {
      throw new NotFoundException('Tài khoản không tồn tại.');
    }

    if (target.role !== 'USER') {
      throw new ForbiddenException('Chỉ có thể khóa hoặc mở khóa tài khoản người dùng.');
    }

    if (target.status === 'CLOSED') {
      throw new ConflictException('Tài khoản đã được người dùng đóng nên không thể khóa hoặc mở khóa.');
    }

    return this.prisma.$transaction(async (tx) => {
      // The screen always sends the opposite of the status it displayed: when the account already has the target status,
      // another admin changed it meanwhile, so refuse instead of silently repeating the change.
      // Only the opposite status can be set: this also keeps a CLOSED account from being "unlocked" by a race.
      const changed = await tx.account.updateMany({ where: { id: accountId, status: status === 'LOCKED' ? 'ACTIVE' : 'LOCKED' }, data: { status } });

      if (changed.count === 0) {
        throw new ConflictException('Tài khoản đã ở trạng thái này (có thể quản trị viên khác vừa thay đổi). Hãy tải lại danh sách.');
      }

      const account = await tx.account.findUniqueOrThrow({
        where: { id: accountId },
        select: { id: true, email: true, status: true },
      });

      if (status === 'LOCKED') {
        await tx.authSession.updateMany({
          where: { accountId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      return account;
    });
  }

  /**
   * UC29 flow 3c - grant an entitlement period from an active plan. Refused while the user still has a usable period
   * (not expired and with turns left). The period starts now and snapshots the plan limits.
   */
  async grantEntitlement(adminId: string, accountId: string, dto: GrantEntitlementDto) {
    return this.prisma.$transaction(async (tx) => {
      const account = await tx.account.findUnique({ where: { id: accountId }, select: { role: true, status: true } });

      if (!account) {
        throw new NotFoundException('Tài khoản không tồn tại.');
      }

      if (account.role !== 'USER') {
        throw new ForbiddenException('Chỉ có thể cấp kỳ quyền cho tài khoản người dùng.');
      }

      if (account.status === 'CLOSED') {
        throw new ConflictException('Tài khoản đã được người dùng đóng nên không thể cấp kỳ quyền.');
      }

      // Serialise grants for one user so two admins cannot create overlapping usable periods.
      await tx.$queryRaw`SELECT id FROM "ho_so_nguoi_dung" WHERE id = ${accountId}::uuid FOR UPDATE`;

      const plan = await tx.servicePlan.findFirst({ where: { id: dto.planId, isActive: true } });

      if (!plan) {
        throw new ConflictException('Gói dịch vụ không còn hiệu lực nên không thể cấp.');
      }

      const now = new Date();
      const periods = await tx.userEntitlement.findMany({
        where: { userProfileId: accountId, startsAt: { lte: now }, OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
        include: { _count: { select: { interviewUsages: true } } },
      });

      if (periods.some((row) => row.sessionLimit === null || row._count.interviewUsages < row.sessionLimit)) {
        throw new ConflictException('Người dùng vẫn còn kỳ quyền dùng được (chưa hết hạn và còn lượt). Hãy cấp lại khi kỳ hiện tại hết hạn hoặc hết lượt.');
      }

      const created = await tx.userEntitlement.create({
        data: {
          userProfileId: accountId,
          servicePlanId: plan.id,
          startsAt: now,
          endsAt: plan.durationDays ? new Date(now.getTime() + plan.durationDays * DAY_MS) : null,
          sessionLimit: plan.sessionLimit,
          hintLimit: plan.hintLimit,
          grantedById: adminId,
        },
        select: { id: true, startsAt: true, endsAt: true, sessionLimit: true, hintLimit: true },
      });

      return { ...created, planName: plan.name };
    });
  }
}
