import { Module } from '@nestjs/common';

import { AiModule } from '../../ai/ai.module.js';
import { AdminAiDraftsController } from './admin-ai-drafts.controller.js';
import { AdminAiDraftsService } from './admin-ai-drafts.service.js';

@Module({ imports: [AiModule], controllers: [AdminAiDraftsController], providers: [AdminAiDraftsService] })
export class AdminAiDraftsModule {}
