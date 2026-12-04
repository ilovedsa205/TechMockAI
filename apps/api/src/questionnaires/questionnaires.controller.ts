import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';

import { CurrentUser, Roles } from '../auth/auth.decorators.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { ConfirmQuestionnaireDto, SubmitQuestionnaireDto } from './questionnaires.dto.js';
import { QuestionnairesService } from './questionnaires.service.js';

@Roles('USER')
@Controller('questionnaires')
export class QuestionnairesController {
  constructor(private readonly questionnaires: QuestionnairesService) {}

  @Post()
  submit(@CurrentUser() user: AuthenticatedUser, @Body() dto: SubmitQuestionnaireDto) {
    return this.questionnaires.submit(user.accountId, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.questionnaires.list(user.accountId);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.questionnaires.get(user.accountId, id);
  }

  @Post(':id/analyze')
  @HttpCode(200)
  analyze(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.questionnaires.analyze(user.accountId, id);
  }

  @Post(':id/confirmations')
  confirm(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ConfirmQuestionnaireDto) {
    return this.questionnaires.confirm(user.accountId, id, dto.data);
  }
}
