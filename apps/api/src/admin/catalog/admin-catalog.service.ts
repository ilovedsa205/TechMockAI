import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CatalogQueryDto, PositionDto, TopicDto } from './admin-catalog.dto.js';

const topicReferences = { _count: { select: { codingProblems: true, interviewSessions: true, knowledgeQuestions: true } } } as const;
const positionReferences = { _count: { select: { codingProblems: true, userProfiles: true, sampleTopics: true, interviewSessions: true } } } as const;

@Injectable()
export class AdminCatalogService {
  constructor(private readonly prisma: PrismaService) {}

  listTopics(query: CatalogQueryDto) {
    return this.prisma.topic.findMany({ where: { name: query.q ? { contains: query.q, mode: 'insensitive' } : undefined, isActive: query.isActive }, include: topicReferences, orderBy: [{ name: 'asc' }, { id: 'asc' }] });
  }


  async setStatus(kind: 'topics' | 'positions', id: string, isActive: boolean) {
    try {
      return kind === 'topics'
        ? await this.prisma.topic.update({ where: { id }, data: { isActive }, include: topicReferences })
        : await this.prisma.jobPosition.update({ where: { id }, data: { isActive }, include: positionReferences });
    } catch (error) { this.rethrow(error); }
  }
  listPositions(query: CatalogQueryDto) {
    return this.prisma.jobPosition.findMany({ where: { name: query.q ? { contains: query.q, mode: 'insensitive' } : undefined, isActive: query.isActive }, include: positionReferences, orderBy: [{ name: 'asc' }, { id: 'asc' }] });
  }

  async saveTopic(dto: TopicDto, id?: string) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (dto.samplePositionId) {
          const position = await tx.jobPosition.findFirst({ where: { id: dto.samplePositionId, isActive: true }, select: { id: true } });
          if (!position) throw new BadRequestException('Vị trí mẫu không tồn tại hoặc đã bị ẩn.');
        }
        if (await tx.topic.findFirst({ where: { name: { equals: dto.name, mode: 'insensitive' }, ...(id ? { id: { not: id } } : {}) }, select: { id: true } })) throw new ConflictException('Tên đã tồn tại trong danh mục này.');
        const data = { name: dto.name, description: dto.description, sampleContent: dto.sampleContent ?? null, samplePositionId: dto.samplePositionId ?? null, isPublicSample: dto.isPublicSample, isActive: dto.isActive };
        return id ? tx.topic.update({ where: { id }, data, include: topicReferences }) : tx.topic.create({ data, include: topicReferences });
      });
    } catch (error) { this.rethrow(error); }
  }

  async savePosition(dto: PositionDto, id?: string) {
    const data = { name: dto.name, description: dto.description || null, isActive: dto.isActive };
    try {
      if (await this.prisma.jobPosition.findFirst({ where: { name: { equals: dto.name, mode: 'insensitive' }, ...(id ? { id: { not: id } } : {}) }, select: { id: true } })) throw new ConflictException('Tên đã tồn tại trong danh mục này.');
      return id ? await this.prisma.jobPosition.update({ where: { id }, data, include: positionReferences }) : await this.prisma.jobPosition.create({ data, include: positionReferences });
    } catch (error) { this.rethrow(error); }
  }

  async deleteTopic(id: string) {
    try { await this.prisma.topic.delete({ where: { id } }); }
    catch (error) { this.rethrow(error); }
  }

  async deletePosition(id: string) {
    try { await this.prisma.jobPosition.delete({ where: { id } }); }
    catch (error) { this.rethrow(error); }
  }

  private rethrow(error: unknown): never {
    // Restrict foreign keys are checked atomically by PostgreSQL, including new references racing deletion.
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') throw new ConflictException('Tên đã tồn tại trong danh mục này.');
      if (error.code === 'P2003') throw new ConflictException('Danh mục đang được tham chiếu hoặc tham chiếu không còn hợp lệ. Không thể xóa dữ liệu đã sử dụng; hãy chuyển sang Ẩn.');
      if (error.code === 'P2025') throw new NotFoundException('Danh mục không tồn tại.');
    }
    throw error;
  }
}
