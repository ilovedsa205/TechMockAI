import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put } from '@nestjs/common';

import { CurrentUser, Roles } from '../../auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../auth/auth.types.js';
import { ConfirmRubricDto, CreateRubricDto, RubricStatusDto, SaveCriteriaDto } from './admin-rubrics.dto.js';
import { AdminRubricsService } from './admin-rubrics.service.js';

@Roles('ADMIN')
@Controller('admin/rubrics')
export class AdminRubricsController {
  constructor(private readonly rubrics: AdminRubricsService) {}

  @Get()
  list() {
    return this.rubrics.list();
  }

  @Post()
  create(@CurrentUser() admin: AuthenticatedUser, @Body() dto: CreateRubricDto) {
    return this.rubrics.create(admin.accountId, dto);
  }

  @Get('versions/:versionId')
  version(@Param('versionId', ParseUUIDPipe) versionId: string) {
    return this.rubrics.getVersion(versionId);
  }

  @Put('versions/:versionId/criteria')
  saveCriteria(@Param('versionId', ParseUUIDPipe) versionId: string, @Body() dto: SaveCriteriaDto) {
    return this.rubrics.saveCriteria(versionId, dto);
  }

  @Post('versions/:versionId/publish')
  @HttpCode(200)
  publish(@Param('versionId', ParseUUIDPipe) versionId: string) {
    return this.rubrics.publish(versionId);
  }

  @Delete('versions/:versionId')
  @HttpCode(204)
  async deleteDraft(@Param('versionId', ParseUUIDPipe) versionId: string, @Body() _dto: ConfirmRubricDto) {
    await this.rubrics.deleteDraft(versionId);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.rubrics.get(id);
  }

  @Post(':id/versions')
  createDraft(@CurrentUser() admin: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.rubrics.createDraft(admin.accountId, id);
  }

  @Patch(':id/status')
  status(@Param('id', ParseUUIDPipe) id: string, @Body() dto: RubricStatusDto) {
    return this.rubrics.setStatus(id, dto);
  }
}
