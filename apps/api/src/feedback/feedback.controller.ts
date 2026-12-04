import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';

import { CurrentUser, Roles } from '../auth/auth.decorators.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CreateFeedbackDto, ListMyFeedbackDto } from './feedback.dto.js';
import { FeedbackService } from './feedback.service.js';

/** UC19 - users send feedback; only their own rows are ever created or listed. */
@Roles('USER')
@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateFeedbackDto) {
    return this.feedback.create(user.accountId, dto);
  }

  @Get('mine')
  mine(@CurrentUser() user: AuthenticatedUser, @Query() query: ListMyFeedbackDto) {
    return this.feedback.listMine(user.accountId, query);
  }

  @Get('questions/:questionId')
  question(@CurrentUser() user: AuthenticatedUser, @Param('questionId', ParseUUIDPipe) questionId: string) {
    return this.feedback.questionContext(user.accountId, questionId);
  }
}
