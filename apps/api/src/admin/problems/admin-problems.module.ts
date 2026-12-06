import { Module } from '@nestjs/common';
import { AdminProblemsController } from './admin-problems.controller.js';
import { AdminProblemsService } from './admin-problems.service.js';

@Module({ controllers: [AdminProblemsController], providers: [AdminProblemsService], exports: [AdminProblemsService] })
export class AdminProblemsModule {}
