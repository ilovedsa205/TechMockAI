import { Module } from '@nestjs/common';

import { AiService } from './ai.service.js';
import { BuiltinEngine } from './builtin/builtin-engine.js';
import { LocalKnowledgeService } from './builtin/local-knowledge.service.js';

@Module({ providers: [AiService, BuiltinEngine, LocalKnowledgeService], exports: [AiService, LocalKnowledgeService] })
export class AiModule {}
