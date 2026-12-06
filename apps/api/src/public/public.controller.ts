import {
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';

import { Public } from '../auth/auth.decorators.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Read-only content for guests: UC01 (intro and pricing) and UC02 (sample topics). */
@Public()
@Controller('public')
export class PublicController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('plans')
  listPlans() {
    return this.prisma.servicePlan.findMany({
      where: { isPublic: true, isActive: true },
      orderBy: [{ publishedPrice: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        code: true,
        name: true,
        publishedPrice: true,
        currencyCode: true,
        benefits: true,
        sessionLimit: true,
        hintLimit: true,
        durationDays: true,
        isDefault: true,
      },
    });
  }

  @Get('positions')
  listPositions() {
    return this.prisma.jobPosition.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, description: true },
    });
  }

  @Get('topics')
  listTopics() {
    return this.prisma.topic.findMany({
      where: {
        isActive: true, isPublicSample: true,
        OR: [{ samplePositionId: null }, { samplePosition: { isActive: true } }],
      },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        description: true,
        samplePosition: { select: { id: true, name: true } },
      },
    });
  }

  @Get('topics/:id')
  async getTopic(@Param('id', ParseUUIDPipe) id: string) {
    const topic = await this.prisma.topic.findFirst({
      where: {
        id, isActive: true, isPublicSample: true,
        OR: [{ samplePositionId: null }, { samplePosition: { isActive: true } }],
      },
      select: {
        id: true,
        name: true,
        description: true,
        sampleContent: true,
        samplePosition: { select: { id: true, name: true } },
      },
    });

    if (!topic) {
      throw new NotFoundException('Chủ đề không tồn tại hoặc đã bị ẩn.');
    }

    return topic;
  }
}
