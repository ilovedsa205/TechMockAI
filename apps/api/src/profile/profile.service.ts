import { BadRequestException, Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';

const profileSelect = {
  id: true,
  fullName: true,
  phone: true,
  skills: true,
  desiredPosition: { select: { id: true, name: true } },
  account: { select: { email: true, createdAt: true, googleSub: true, passwordHash: true } },
} as const;

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async get(accountId: string) {
    const profile = await this.prisma.userProfile.findUniqueOrThrow({
      where: { id: accountId },
      select: profileSelect,
    });
    const { googleSub, passwordHash, ...account } = profile.account;
    return { ...profile, account: { ...account, googleLinked: googleSub !== null, hasPassword: passwordHash !== null } };
  }

  /**
   * Every plan period the user has ever held, newest first, so the profile shows what was bought (with its invoice),
   * what an administrator granted and the free plan given at registration. `status` is worked out at read time.
   */
  async entitlements(accountId: string) {
    const now = new Date();
    const rows = await this.prisma.userEntitlement.findMany({
      where: { userProfileId: accountId },
      orderBy: [{ startsAt: 'desc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        startsAt: true,
        endsAt: true,
        sessionLimit: true,
        hintLimit: true,
        grantedById: true,
        servicePlan: { select: { name: true, publishedPrice: true, currencyCode: true } },
        planOrder: { select: { id: true, invoiceNumber: true, amount: true, paidAt: true } },
        _count: { select: { interviewUsages: true } },
      },
    });

    return rows.map((row) => {
      const used = row._count.interviewUsages;
      const exhausted = row.sessionLimit !== null && used >= row.sessionLimit;
      const ended = row.endsAt !== null && row.endsAt <= now;

      return {
        id: row.id,
        planName: row.servicePlan.name,
        source: row.planOrder ? 'PURCHASED' : row.grantedById ? 'GRANTED' : 'REGISTRATION',
        status: ended ? 'EXPIRED' : exhausted ? 'EXHAUSTED' : 'ACTIVE',
        startsAt: row.startsAt,
        endsAt: row.endsAt,
        sessionLimit: row.sessionLimit,
        hintLimit: row.hintLimit,
        used,
        remaining: row.sessionLimit === null ? null : Math.max(0, row.sessionLimit - used),
        order: row.planOrder,
      };
    });
  }

  async update(accountId: string, dto: UpdateProfileDto) {
    const current = dto.desiredPositionId
      ? await this.prisma.userProfile.findUnique({ where: { id: accountId }, select: { desiredPositionId: true } })
      : null;

    // A position the user already holds stays valid even if the admin has since deactivated it; only a new choice must be active.
    if (dto.desiredPositionId && dto.desiredPositionId !== current?.desiredPositionId) {
      const position = await this.prisma.jobPosition.findFirst({
        where: { id: dto.desiredPositionId, isActive: true },
        select: { id: true },
      });

      if (!position) {
        throw new BadRequestException(['Vị trí ứng tuyển không hợp lệ.']);
      }
    }

    const profile = await this.prisma.userProfile.update({
      where: { id: accountId },
      data: {
        fullName: dto.fullName,
        phone: dto.phone,
        desiredPositionId: dto.desiredPositionId,
        skills: dto.skills,
      },
      select: profileSelect,
    });
    const { googleSub, passwordHash, ...account } = profile.account;
    return { ...profile, account: { ...account, googleLinked: googleSub !== null, hasPassword: passwordHash !== null } };
  }
}
