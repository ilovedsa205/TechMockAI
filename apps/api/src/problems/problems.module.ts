import { Module } from '@nestjs/common';

import { SandboxModule } from '../sandbox/sandbox.module.js';
import { PracticeService } from './practice.service.js';
import { ProblemsController } from './problems.controller.js';
import { ProblemsService } from './problems.service.js';

@Module({
  imports: [SandboxModule],
  controllers: [ProblemsController],
  providers: [ProblemsService, PracticeService],
})
export class ProblemsModule {}
