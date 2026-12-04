import { Injectable } from '@nestjs/common';

import { PrismaService } from './prisma/prisma.service.js';

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService) {}

  /** Liveness plus a database round-trip. */
  async getHealth(): Promise<{ status: 'ok' }> {
    await this.prisma.$queryRaw`SELECT 1`;

    return { status: 'ok' };
  }
}
