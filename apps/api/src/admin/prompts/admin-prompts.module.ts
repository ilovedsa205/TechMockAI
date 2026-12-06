import { Module } from '@nestjs/common';

import { AdminPromptsController } from './admin-prompts.controller.js';
import { AdminPromptsService } from './admin-prompts.service.js';

@Module({ controllers: [AdminPromptsController], providers: [AdminPromptsService] })
export class AdminPromptsModule {}
