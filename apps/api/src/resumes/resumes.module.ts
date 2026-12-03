import { Module } from '@nestjs/common';

import { AiModule } from '../ai/ai.module.js';
import { ResumesController } from './resumes.controller.js';
import { ResumesService } from './resumes.service.js';

@Module({ imports: [AiModule], controllers: [ResumesController], providers: [ResumesService], exports: [ResumesService] })
export class ResumesModule {}
