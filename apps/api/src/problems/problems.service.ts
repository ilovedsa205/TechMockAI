import { Injectable, NotFoundException } from '@nestjs/common';

import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ListProblemsDto } from './dto/list-problems.dto.js';

@Injectable()
export class ProblemsService {
  constructor(private readonly prisma: PrismaService) {}

  topics() {
    return this.prisma.topic.findMany({
      where: { isActive: true, codingProblems: { some: { status: 'PUBLISHED', jobPosition: { isActive: true } } } },
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    });
  }

  /** UC05 - search and filter PUBLISHED problems; never exposes test cases. */
  async list(userId: string, query: ListProblemsDto) {
    const where: Prisma.CodingProblemWhereInput = {
      status: 'PUBLISHED',
      topic: { isActive: true },
      jobPosition: { isActive: true },
      topicId: query.topicId,
      jobPositionId: query.positionId,
      difficulty: query.difficulty,
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: 'insensitive' } },
              { description: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(query.favoriteOnly
        ? { favorites: { some: { userProfileId: userId } } }
        : {}),
    };

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.codingProblem.count({ where }),
      this.prisma.codingProblem.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        select: {
          id: true,
          title: true,
          difficulty: true,
          topic: { select: { id: true, name: true } },
          jobPosition: { select: { id: true, name: true } },
          favorites: { where: { userProfileId: userId }, select: { id: true } },
        },
      }),
    ]);

    return {
      total,
      page: query.page,
      pageSize: query.pageSize,
      items: rows.map(({ favorites, ...problem }) => ({
        ...problem,
        isFavorite: favorites.length > 0,
      })),
    };
  }

  /** Problem detail with SAMPLE test cases only. */
  async get(userId: string, id: string) {
    const problem = await this.prisma.codingProblem.findFirst({
      where: { id, status: 'PUBLISHED', topic: { isActive: true }, jobPosition: { isActive: true } },
      select: {
        id: true,
        title: true,
        description: true,
        constraints: true,
        difficulty: true,
        topic: { select: { id: true, name: true } },
        jobPosition: { select: { id: true, name: true } },
        testCases: {
          where: { visibility: 'SAMPLE', isActive: true },
          orderBy: { sequence: 'asc' },
          select: {
            id: true,
            sequence: true,
            inputData: true,
            expectedOutput: true,
          },
        },
        favorites: { where: { userProfileId: userId }, select: { id: true } },
        _count: { select: { testCases: { where: { isActive: true } } } },
      },
    });

    if (!problem) {
      throw new NotFoundException('Bài toán không tồn tại hoặc đã bị ẩn.');
    }

    const { favorites, _count, ...rest } = problem;

    return { ...rest, testCount: _count.testCases, isFavorite: favorites.length > 0 };
  }

  /** UC06 - idempotent add/remove of a favourite. */
  async setFavorite(userId: string, problemId: string, favorite: boolean) {
    const problem = await this.prisma.codingProblem.findFirst({
      where: { id: problemId, status: 'PUBLISHED', topic: { isActive: true }, jobPosition: { isActive: true } },
      select: { id: true },
    });

    if (!problem) {
      throw new NotFoundException('Bài toán không tồn tại hoặc đã bị ẩn.');
    }

    if (favorite) {
      await this.prisma.favoriteProblem.upsert({
        where: {
          userProfileId_codingProblemId: {
            userProfileId: userId,
            codingProblemId: problemId,
          },
        },
        create: { userProfileId: userId, codingProblemId: problemId },
        update: {},
      });
    } else {
      await this.prisma.favoriteProblem.deleteMany({
        where: { userProfileId: userId, codingProblemId: problemId },
      });
    }

    return { problemId, isFavorite: favorite };
  }
}
