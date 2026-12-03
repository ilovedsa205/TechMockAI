import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';

import { CurrentUser, Roles } from '../../auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../auth/auth.types.js';
import {
  ConfigurationStatusDto,
  CreateConfigurationDto,
  CreateTemplateDto,
  PreviewDto,
  PublishVersionDto,
  TemplateStatusDto,
} from './admin-prompts.dto.js';
import { AdminPromptsService } from './admin-prompts.service.js';

// There is deliberately no update or delete route for versions or configurations: they are immutable.
@Roles('ADMIN')
@Controller('admin/prompts')
export class AdminPromptsController {
  constructor(private readonly prompts: AdminPromptsService) {}

  @Get()
  list() {
    return this.prompts.list();
  }

  @Get('purposes')
  purposes() {
    return this.prompts.purposes();
  }

  @Post('preview')
  preview(@Body() dto: PreviewDto) {
    return this.prompts.preview(dto);
  }

  @Get('configurations')
  configurations() {
    return this.prompts.listConfigurations();
  }

  @Post('configurations')
  createConfiguration(@Body() dto: CreateConfigurationDto) {
    return this.prompts.createConfiguration(dto);
  }

  @Patch('configurations/:id/status')
  configurationStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ConfigurationStatusDto) {
    return this.prompts.setConfigurationStatus(id, dto);
  }

  @Post()
  create(@CurrentUser() admin: AuthenticatedUser, @Body() dto: CreateTemplateDto) {
    return this.prompts.createTemplate(admin.accountId, dto);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.prompts.get(id);
  }

  @Post(':id/versions')
  publish(@CurrentUser() admin: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: PublishVersionDto) {
    return this.prompts.publishVersion(admin.accountId, id, dto);
  }

  @Patch(':id/status')
  status(@Param('id', ParseUUIDPipe) id: string, @Body() dto: TemplateStatusDto) {
    return this.prompts.setTemplateStatus(id, dto);
  }
}
