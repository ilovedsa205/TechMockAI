import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { CurrentUser, Roles } from '../../auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../auth/auth.types.js';
import { ConfirmProblemDto, EditProblemDto, ListAdminProblemsDto, ProblemFieldsDto, ProblemStatusDto, ReorderTestsDto, TestActiveDto, TestCaseDto } from './admin-problems.dto.js';
import { AdminProblemsService } from './admin-problems.service.js';

@Roles('ADMIN')
@Controller('admin/problems')
export class AdminProblemsController {
  constructor(private readonly problems: AdminProblemsService) {}

  @Get()
  list(@Query() query: ListAdminProblemsDto) { return this.problems.list(query); }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) { return this.problems.get(id); }

  @Post()
  create(@CurrentUser() admin: AuthenticatedUser, @Body() dto: ProblemFieldsDto) { return this.problems.create(admin.accountId, dto); }

  @Put(':id')
  update(@CurrentUser() admin: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: EditProblemDto) { return this.problems.update(admin.accountId, id, dto); }

  @Patch(':id/status')
  status(@CurrentUser() admin: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ProblemStatusDto) { return this.problems.status(admin.accountId, id, dto); }

  @Delete(':id')
  @HttpCode(204)
  delete(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ConfirmProblemDto) { return this.problems.delete(id, dto); }

  @Post(':id/tests')
  createTest(@CurrentUser() admin: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: TestCaseDto) { return this.problems.saveTest(admin.accountId, id, undefined, dto); }

  @Put(':id/test-order')
  reorderTests(@CurrentUser() admin: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReorderTestsDto) { return this.problems.reorderTests(admin.accountId, id, dto); }

  @Put(':id/tests/:testId')
  updateTest(@CurrentUser() admin: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Param('testId', ParseUUIDPipe) testId: string, @Body() dto: TestCaseDto) { return this.problems.saveTest(admin.accountId, id, testId, dto); }

  @Patch(':id/tests/:testId/active')
  setTestActive(@CurrentUser() admin: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Param('testId', ParseUUIDPipe) testId: string, @Body() dto: TestActiveDto) { return this.problems.setTestActive(admin.accountId, id, testId, dto); }

  @Delete(':id/tests/:testId')
  deleteTest(@CurrentUser() admin: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Param('testId', ParseUUIDPipe) testId: string, @Body() dto: ConfirmProblemDto) { return this.problems.deleteTest(admin.accountId, id, testId, dto); }
}
