import { Module } from '@nestjs/common';

import { AiModule } from '../ai/ai.module.js';
import { SandboxModule } from '../sandbox/sandbox.module.js';
import { IdeaJudgeService } from './idea-judge.service.js';
import { InterviewController } from './interview.controller.js';
import { InterviewReportService } from './interview-report.service.js';
import { InterviewRunService } from './interview-run.service.js';
import { InterviewSessionService } from './interview-session.service.js';
import { SessionSweeperService } from './session-sweeper.service.js';

@Module({
  imports: [AiModule, SandboxModule],
  controllers: [InterviewController],
  providers: [InterviewSessionService, IdeaJudgeService, InterviewRunService, InterviewReportService, SessionSweeperService],
})
export class InterviewModule {}
