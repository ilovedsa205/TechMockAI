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
