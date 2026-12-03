import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service.js';
import type { UpdateAdminProfileDto } from './dto/update-admin-profile.dto.js';

const adminProfileSelect = {
  id: true,
  fullName: true,
  account: { select: { email: true, createdAt: true } },
} as const;

/** An admin reads and edits only their own profile; the owner is always the authenticated account. */
@Injectable()
export class AdminProfileService {
  constructor(private readonly prisma: PrismaService) {}

  get(accountId: string) {
    return this.prisma.adminProfile.findUniqueOrThrow({ where: { id: accountId }, select: adminProfileSelect });
  }

  update(accountId: string, dto: UpdateAdminProfileDto) {
    return this.prisma.adminProfile.update({
      where: { id: accountId },
      data: { fullName: dto.fullName },
      select: adminProfileSelect,
    });
  }
}
