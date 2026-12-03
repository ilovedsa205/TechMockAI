import { Module } from '@nestjs/common';

import { CodeRunnerService } from './code-runner.service.js';

@Module({ providers: [CodeRunnerService], exports: [CodeRunnerService] })
export class SandboxModule {}
