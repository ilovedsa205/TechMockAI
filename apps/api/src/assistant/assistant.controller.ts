import { Body, Controller, HttpCode, Post } from '@nestjs/common';

import { Roles } from '../auth/auth.decorators.js';
import { AskAssistantDto } from './assistant.dto.js';
import { AssistantService } from './assistant.service.js';

@Roles('USER')
@Controller('assistant')
export class AssistantController {
  constructor(private readonly assistant: AssistantService) {}

  @Post('ask')
  @HttpCode(200)
  ask(@Body() dto: AskAssistantDto) {
    return this.assistant.ask(dto.question.trim());
  }
}
