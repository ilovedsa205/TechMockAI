import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';

import { CurrentUser, Roles } from '../auth/auth.decorators.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { ListProblemsDto } from './dto/list-problems.dto.js';
import { PracticeRunDto } from './dto/practice-run.dto.js';
import { PracticeService } from './practice.service.js';
import { ProblemsService } from './problems.service.js';

@Roles('USER')
@Controller('problems')
export class ProblemsController {
  constructor(
    private readonly problems: ProblemsService,
    private readonly practice: PracticeService,
  ) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: ListProblemsDto) {
    return this.problems.list(user.accountId, query);
  }

  @Get('topics')
  topics() {
    return this.problems.topics();
  }

  @Get(':id')
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.problems.get(user.accountId, id);
  }

  /** Run code against a problem's tests for practice; nothing is saved. */
  @Post(':id/practice')
  @HttpCode(200)
  runPractice(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PracticeRunDto,
  ) {
    return this.practice.run(user.accountId, id, dto);
  }

  /** The idea behind the solution and sample solutions per language. */
  @Get(':id/solutions')
  solutions(@Param('id', ParseUUIDPipe) id: string) {
    return this.practice.solutions(id);
  }

  @Put(':id/favorite')
  addFavorite(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.problems.setFavorite(user.accountId, id, true);
  }

  @Delete(':id/favorite')
  removeFavorite(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.problems.setFavorite(user.accountId, id, false);
  }
}
