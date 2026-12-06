import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';

import { CurrentUser, Roles } from '../../auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../auth/auth.types.js';
import { ApproveDraftDto, CreateDraftDto, ListDraftsDto, RejectDraftDto } from './admin-ai-drafts.dto.js';
import { AdminAiDraftsService } from './admin-ai-drafts.service.js';

// The proposal is immutable: there is no update route. Edits travel with the approve request.
@Roles('ADMIN')
@Controller('admin/ai-drafts')
export class AdminAiDraftsController {
  constructor(private readonly drafts: AdminAiDraftsService) {}

  @Get()
  list(@Query() query: ListDraftsDto) {
    return this.drafts.list(query);
  }

  @Post()
  create(@CurrentUser() admin: AuthenticatedUser, @Body() dto: CreateDraftDto) {
    return this.drafts.create(admin.accountId, dto);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.drafts.get(id);
  }

  @Post(':id/approve')
  @HttpCode(200)
  approve(@CurrentUser() admin: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ApproveDraftDto) {
    return this.drafts.approve(admin.accountId, id, dto);
  }

  @Post(':id/reject')
  @HttpCode(200)
  reject(@Param('id', ParseUUIDPipe) id: string, @Body() _dto: RejectDraftDto) {
    return this.drafts.reject(id);
  }
}
