import { Module } from '@nestjs/common';

import { AiModule } from '../ai/ai.module.js';
import { QuestionnairesController } from './questionnaires.controller.js';
import { QuestionnairesService } from './questionnaires.service.js';

@Module({ imports: [AiModule], controllers: [QuestionnairesController], providers: [QuestionnairesService] })
export class QuestionnairesModule {}
