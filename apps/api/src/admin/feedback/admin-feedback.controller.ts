import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';

import { CurrentUser, Roles } from '../../auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../auth/auth.types.js';
import { HandleFeedbackDto, ListAdminFeedbackDto } from './admin-feedback.dto.js';
import { AdminFeedbackService } from './admin-feedback.service.js';

/** UC30 - view and handle user feedback. */
@Roles('ADMIN')
@Controller('admin/feedback')
export class AdminFeedbackController {
  constructor(private readonly feedback: AdminFeedbackService) {}

  @Get()
  list(@Query() query: ListAdminFeedbackDto) {
    return this.feedback.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.feedback.get(id);
  }

  @Patch(':id')
  handle(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: HandleFeedbackDto,
  ) {
    return this.feedback.handle(admin.accountId, id, dto);
  }
}
