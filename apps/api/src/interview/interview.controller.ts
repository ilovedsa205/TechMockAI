import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';

import { CurrentUser, Roles } from '../auth/auth.decorators.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import {
  CreateSessionDto,
  ListSessionsDto,
  RequestHintDto,
  RequestOptimizationDto,
  RunCodeDto,
  SubmitAnswerDto,
  SubmitSessionDto,
} from './interview.dto.js';
import { InterviewReportService } from './interview-report.service.js';
import { InterviewRunService } from './interview-run.service.js';
import { InterviewSessionService } from './interview-session.service.js';
import { StatsQueryDto } from './stats-query.dto.js';

@Roles('USER')
@Controller('interview')
export class InterviewController {
  constructor(
    private readonly sessions: InterviewSessionService,
    private readonly runs: InterviewRunService,
    private readonly reports: InterviewReportService,
  ) {}

  @Post('sessions')
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateSessionDto) {
    return this.sessions.create(user.accountId, dto);
  }

  @Get('entitlement')
  entitlement(@CurrentUser() user: AuthenticatedUser) {
    return this.sessions.entitlementSummary(user.accountId);
  }

  @Get('sessions')
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: ListSessionsDto) {
    return this.sessions.list(user.accountId, query);
  }

  @Get('stats')
  stats(@CurrentUser() user: AuthenticatedUser, @Query() query: StatsQueryDto) {
    return this.reports.stats(user.accountId, query);
  }

  @Get('sessions/:id')
  state(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.sessions.getState(user.accountId, id);
  }

  @Post('sessions/:id/start')
  @HttpCode(200)
  start(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.sessions.start(user.accountId, id);
  }

  @Post('sessions/:id/advance')
  @HttpCode(200)
  advance(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.sessions.advance(user.accountId, id);
  }

  @Post('sessions/:id/answers')
  @HttpCode(200)
  answer(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SubmitAnswerDto) {
    return this.sessions.submitAnswer(user.accountId, id, dto);
  }

  @Post('sessions/:id/hints')
  @HttpCode(200)
  hint(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RequestHintDto) {
    return this.sessions.requestHint(user.accountId, id, dto);
  }

  @Post('sessions/:id/runs')
  @HttpCode(200)
  async run(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RunCodeDto) {
    await this.sessions.assertActive(user.accountId, id);

    return this.runs.runSample(id, dto);
  }

  @Post('sessions/:id/submit')
  @HttpCode(200)
  submit(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SubmitSessionDto) {
    return this.sessions.submit(user.accountId, id, dto);
  }

  @Get('sessions/:id/report')
  report(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.reports.getReport(user.accountId, id);
  }

  @Post('sessions/:id/report/retry')
  @HttpCode(200)
  retryReport(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.reports.retry(user.accountId, id);
  }

  @Post('sessions/:id/optimizations')
  @HttpCode(200)
  optimize(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RequestOptimizationDto) {
    return this.reports.requestOptimization(user.accountId, id, dto);
  }
}
