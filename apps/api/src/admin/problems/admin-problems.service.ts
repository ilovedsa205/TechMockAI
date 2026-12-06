import { BadRequestException, ConflictException, HttpException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import type { CodingProblem, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { ConfirmProblemDto, EditProblemDto, ListAdminProblemsDto, ProblemFieldsDto, ProblemStatusDto, ReorderTestsDto, TestActiveDto, TestCaseDto } from './admin-problems.dto.js';

const detailInclude = { topic: true, jobPosition: true, lastEditor: { select: { id: true, fullName: true } }, testCases: { orderBy: { sequence: 'asc' as const } } };

@Injectable()
export class AdminProblemsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListAdminProblemsDto) {
    const where: Prisma.CodingProblemWhereInput = {
      ...(query.q ? { title: { contains: query.q, mode: 'insensitive' } } : {}),
      topicId: query.topicId, jobPositionId: query.jobPositionId, difficulty: query.difficulty, status: query.status,
    };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.codingProblem.count({ where }),
      // Status changes and edits update updatedAt; use creation order so they never move rows between pages.
      this.prisma.codingProblem.findMany({ where, skip: (query.page - 1) * query.pageSize, take: query.pageSize, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], include: { topic: true, jobPosition: true, testCases: { select: { visibility: true, isActive: true } } } }),
    ]);
    return {
      items: rows.map(({ testCases, ...problem }) => {
        const active = testCases.filter((test) => test.isActive);
        return { ...problem, testCaseCount: active.length, sampleCount: active.filter((test) => test.visibility === 'SAMPLE').length };
      }),
      total, page: query.page, pageSize: query.pageSize,
    };
  }

  async get(id: string) {
    const problem = await this.prisma.codingProblem.findUnique({ where: { id }, include: detailInclude });
    if (!problem) throw new NotFoundException('Bài toán không còn tồn tại. Vui lòng trở về danh sách.');
    const [references, inActiveSessions] = await Promise.all([
      this.references(this.prisma, id),
      this.prisma.interviewSession.count({ where: { status: 'ACTIVE', entries: { some: { question: { problemId: id } } } } }),
    ]);
    return { ...problem, references, inActiveSessions };
  }

  private async references(tx: Prisma.TransactionClient, id: string) {
    const [favorites, questions, aiDrafts, feedbacks, executionResults] = await Promise.all([
      tx.favoriteProblem.count({ where: { codingProblemId: id } }),
      tx.interviewQuestion.count({ where: { problemId: id } }),
      tx.aiDraft.count({ where: { OR: [{ problemId: id }, { targetProblemId: id }] } }),
      tx.userFeedback.count({ where: { problemId: id } }),
      tx.codeExecutionTestResult.count({ where: { testCase: { problemId: id } } }),
    ]);
    return { favorites, questions, aiDrafts, feedbacks, executionResults };
  }

  private async transaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    try {
      return await this.prisma.$transaction(work);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
      if (code === 'P2003') throw new ConflictException('Dữ liệu đang được tham chiếu. Không thể xóa; hãy ẩn bài toán để giữ lịch sử.');
      if (code === 'P2002') throw new ConflictException('sequence: Thứ tự Test Case đã tồn tại trong bài toán.');
      if (code === 'P2025') throw new NotFoundException('Dữ liệu không còn tồn tại. Vui lòng tải lại.');
      if (code === 'P2034') throw new ConflictException('Dữ liệu vừa thay đổi. Vui lòng tải lại trước khi lưu.');
      throw new InternalServerErrorException('Không thể lưu thay đổi. Dữ liệu trước đó được giữ nguyên. Vui lòng thử lại.');
    }
  }

  // Every child mutation locks this same parent before reading publication/sample state.
  private async lock(tx: Prisma.TransactionClient, id: string, expectedUpdatedAt: string) {
    await tx.$queryRaw`SELECT id FROM bai_toan WHERE id = ${id}::uuid FOR UPDATE`;
    const problem = await tx.codingProblem.findUnique({ where: { id } });
    if (!problem) throw new NotFoundException('Bài toán không còn tồn tại. Vui lòng trở về danh sách.');
    // Prisma truncates PostgreSQL microseconds; compare at JS precision, then write JS dates.
    if (problem.updatedAt.getTime() !== new Date(expectedUpdatedAt).getTime()) {
      throw new ConflictException('Bài toán đã được thay đổi. Vui lòng tải lại để xem phiên bản mới trước khi lưu.');
    }
    return problem;
  }

  private async touch(tx: Prisma.TransactionClient, problem: CodingProblem, adminId: string) {
    await tx.codingProblem.update({ where: { id: problem.id }, data: {
      lastEditorId: adminId, updatedAt: new Date(Math.max(Date.now(), problem.updatedAt.getTime() + 1)),
    } });
    return tx.codingProblem.findUniqueOrThrow({ where: { id: problem.id }, include: detailInclude });
  }

  private async activeCategories(tx: Prisma.TransactionClient, topicId: string, positionId: string) {
    const topics = await tx.$queryRaw<{ isActive: boolean }[]>`SELECT con_hieu_luc AS "isActive" FROM chu_de WHERE id = ${topicId}::uuid FOR SHARE`;
    const positions = await tx.$queryRaw<{ isActive: boolean }[]>`SELECT con_hieu_luc AS "isActive" FROM vi_tri WHERE id = ${positionId}::uuid FOR SHARE`;
    const errors: string[] = [];
    if (!topics[0]?.isActive) errors.push('topicId: Chủ đề không tồn tại hoặc đã ngừng hiệu lực.');
    if (!positions[0]?.isActive) errors.push('jobPositionId: Vị trí không tồn tại hoặc đã ngừng hiệu lực.');
    if (errors.length) throw new BadRequestException(errors);
  }

  private async titleCheck(tx: Prisma.TransactionClient, dto: ProblemFieldsDto, id?: string) {
    // Serialize equal titles so simultaneous creates also receive the duplicate warning.
    await tx.$queryRaw`SELECT 1 AS locked FROM (SELECT pg_advisory_xact_lock(hashtext(lower(${dto.title}::text)))) AS serialized`;
    const duplicate = await tx.codingProblem.findFirst({ where: { title: { equals: dto.title, mode: 'insensitive' }, ...(id ? { id: { not: id } } : {}) }, select: { id: true } });
    if (duplicate && !dto.acknowledgeDuplicate) throw new ConflictException('title: Tiêu đề đã tồn tại. Đổi tiêu đề hoặc đánh dấu xác nhận vẫn lưu tiêu đề trùng.');
  }

  private constraints(dto: ProblemFieldsDto) {
    return dto.constraints?.trim() ? dto.constraints : null;
  }

  async create(adminId: string, dto: ProblemFieldsDto) {
    return this.transaction(async (tx) => {
      await this.activeCategories(tx, dto.topicId, dto.jobPositionId);
      await this.titleCheck(tx, dto);
      if (dto.status === 'PUBLISHED') throw new BadRequestException('status: Công khai cần ít nhất một Test Case mẫu. Hãy lưu nháp và thêm Test Case trước.');
      const { acknowledgeDuplicate: _ack, ...fields } = dto;
      const problem = await tx.codingProblem.create({ data: { ...fields, constraints: this.constraints(dto), lastEditorId: adminId, updatedAt: new Date() } });
      return tx.codingProblem.findUniqueOrThrow({ where: { id: problem.id }, include: detailInclude });
    });
  }

  async update(adminId: string, id: string, dto: EditProblemDto) {
    return this.transaction(async (tx) => {
      const problem = await this.lock(tx, id, dto.expectedUpdatedAt);
      if (problem.status === 'HIDDEN') throw new ConflictException('Bài toán đang ẩn. Hãy hiện lại trước khi chỉnh sửa nội dung.');
      await this.activeCategories(tx, dto.topicId, dto.jobPositionId);
      await this.titleCheck(tx, dto, id);
      if (dto.status === 'PUBLISHED' && !await tx.testCase.count({ where: { problemId: id, visibility: 'SAMPLE', isActive: true } })) {
        throw new BadRequestException('status: Công khai cần ít nhất một Test Case mẫu. Hãy thêm mẫu hoặc lưu nháp.');
      }
      const { expectedUpdatedAt: _version, acknowledgeDuplicate: _ack, ...fields } = dto;
      await tx.codingProblem.update({ where: { id }, data: { ...fields, constraints: this.constraints(dto) } });
      return this.touch(tx, problem, adminId);
    });
  }

  async status(adminId: string, id: string, dto: ProblemStatusDto) {
    return this.transaction(async (tx) => {
      const problem = await this.lock(tx, id, dto.expectedUpdatedAt);
      let status = 'HIDDEN';
      if (dto.action === 'restore') {
        if (problem.status !== 'HIDDEN') throw new ConflictException('Bài toán không ở trạng thái Ẩn. Vui lòng tải lại.');
        status = await tx.testCase.count({ where: { problemId: id, visibility: 'SAMPLE', isActive: true } }) ? 'PUBLISHED' : 'DRAFT';
        if (status === 'PUBLISHED') await this.activeCategories(tx, problem.topicId, problem.jobPositionId);
      } else if (problem.status === 'HIDDEN') throw new ConflictException('Bài toán đã được ẩn. Vui lòng tải lại.');
      await tx.codingProblem.update({ where: { id }, data: { status } });
      return this.touch(tx, problem, adminId);
    });
  }

  async delete(id: string, dto: ConfirmProblemDto) {
    await this.transaction(async (tx) => {
      await this.lock(tx, id, dto.expectedUpdatedAt);
      const references = await this.references(tx, id);
      if (Object.values(references).some((count) => count > 0)) throw new ConflictException('Bài toán đã được tham chiếu bởi phiên phỏng vấn, kết quả chạy, yêu thích, phản hồi hoặc bản nháp AI. Hãy ẩn thay vì xóa để giữ lịch sử.');
      await tx.problemSolution.deleteMany({ where: { problemId: id } });
      await tx.testCase.deleteMany({ where: { problemId: id } });
      await tx.codingProblem.delete({ where: { id } });
    });
  }

  async saveTest(adminId: string, id: string, testId: string | undefined, dto: TestCaseDto) {
    return this.transaction(async (tx) => {
      const problem = await this.lock(tx, id, dto.expectedUpdatedAt);
      const previous = testId ? await tx.testCase.findFirst({ where: { id: testId, problemId: id } }) : null;
      if (testId && !previous) throw new NotFoundException('Test Case không còn tồn tại. Vui lòng tải lại.');
      if (previous && !previous.isActive) throw new ConflictException('Test Case đã ngừng dùng. Hãy chọn Dùng lại trước khi chỉnh sửa.');
      if (previous?.visibility === 'HIDDEN' && dto.visibility === 'SAMPLE' && !dto.confirmExposure) throw new BadRequestException('visibility: Đổi từ Ẩn sang Mẫu sẽ công khai dữ liệu. Vui lòng xác nhận việc hiển thị này.');
      if (previous?.visibility === 'SAMPLE' && dto.visibility !== 'SAMPLE') await this.keepSample(tx, problem, previous.id);
      const duplicate = await tx.testCase.findFirst({ where: { problemId: id, isActive: true, sequence: dto.sequence, ...(testId ? { id: { not: testId } } : {}) }, select: { id: true } });
      if (duplicate) throw new ConflictException('sequence: Thứ tự đã tồn tại. Hãy chọn một số thứ tự khác.');
      const { expectedUpdatedAt: _version, confirmExposure: _confirm, ...rest } = dto;
      const fields = { ...rest, label: dto.label ?? null };
      if (testId) await tx.testCase.update({ where: { id: testId }, data: fields });
      else await tx.testCase.create({ data: { ...fields, problemId: id } });
      return this.touch(tx, problem, adminId);
    });
  }

  /** Renumbers the active set to 1..n in the requested order. Two passes because (problem, sequence) is unique among active tests. */
  async reorderTests(adminId: string, id: string, dto: ReorderTestsDto) {
    return this.transaction(async (tx) => {
      const problem = await this.lock(tx, id, dto.expectedUpdatedAt);
      const tests = await tx.testCase.findMany({ where: { problemId: id, isActive: true }, select: { id: true, sequence: true } });
      const known = new Set(tests.map((test) => test.id));
      if (tests.length !== dto.testIds.length || dto.testIds.some((testId) => !known.has(testId))) {
        throw new ConflictException('Bộ Test Case đã thay đổi. Vui lòng tải lại trước khi sắp xếp.');
      }
      const base = Math.max(...tests.map((test) => test.sequence)) + 1;
      if (base + tests.length > 2147483647) throw new BadRequestException('Không thể sắp xếp: thứ tự hiện tại quá lớn.');
      for (const [index, testId] of dto.testIds.entries()) await tx.testCase.update({ where: { id: testId }, data: { sequence: base + index } });
      for (const [index, testId] of dto.testIds.entries()) await tx.testCase.update({ where: { id: testId }, data: { sequence: index + 1 } });
      return this.touch(tx, problem, adminId);
    });
  }

  private async keepSample(tx: Prisma.TransactionClient, problem: CodingProblem, testId: string) {
    if (problem.status === 'PUBLISHED' && !await tx.testCase.count({ where: { problemId: problem.id, visibility: 'SAMPLE', isActive: true, id: { not: testId } } })) {
      throw new ConflictException('Không được bỏ Test Case mẫu hoạt động cuối cùng của bài Công khai. Hãy thêm mẫu khác hoặc chuyển bài về Nháp trước.');
    }
  }

  /** Retire (`active = false`) or bring back a Test Case. Retired tests keep their row and every old result snapshot. */
  async setTestActive(adminId: string, id: string, testId: string, dto: TestActiveDto) {
    return this.transaction(async (tx) => {
      const problem = await this.lock(tx, id, dto.expectedUpdatedAt);
      const test = await tx.testCase.findFirst({ where: { id: testId, problemId: id } });
      if (!test) throw new NotFoundException('Test Case không còn tồn tại. Vui lòng tải lại.');
      if (test.isActive === dto.active) throw new ConflictException('Trạng thái Test Case đã thay đổi. Vui lòng tải lại.');
      if (!dto.active && test.visibility === 'SAMPLE') await this.keepSample(tx, problem, testId);
      let sequence = test.sequence;
      if (dto.active) {
        const clash = await tx.testCase.findFirst({ where: { problemId: id, isActive: true, sequence }, select: { id: true } });
        if (clash) sequence = ((await tx.testCase.aggregate({ where: { problemId: id }, _max: { sequence: true } }))._max.sequence ?? 0) + 1;
      }
      await tx.testCase.update({ where: { id: testId }, data: { isActive: dto.active, sequence } });
      return this.touch(tx, problem, adminId);
    });
  }

  async deleteTest(adminId: string, id: string, testId: string, dto: ConfirmProblemDto) {
    return this.transaction(async (tx) => {
      const problem = await this.lock(tx, id, dto.expectedUpdatedAt);
      const test = await tx.testCase.findFirst({ where: { id: testId, problemId: id } });
      if (!test) throw new NotFoundException('Test Case không còn tồn tại. Vui lòng tải lại.');
      if (test.isActive && test.visibility === 'SAMPLE') await this.keepSample(tx, problem, testId);
      if (await tx.codeExecutionTestResult.count({ where: { testCaseId: testId } })) {
        throw new ConflictException('Test Case đã có kết quả chạy nên không thể xóa để bảo toàn lịch sử. Hãy chọn Ngừng dùng: Test Case sẽ không còn được chọn cho lần chạy mới.');
      }
      await tx.testCase.delete({ where: { id: testId } });
      return this.touch(tx, problem, adminId);
    });
  }
}
