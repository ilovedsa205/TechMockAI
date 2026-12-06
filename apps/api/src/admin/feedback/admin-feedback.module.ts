import { Module } from '@nestjs/common';

import { AdminFeedbackController } from './admin-feedback.controller.js';
import { AdminFeedbackService } from './admin-feedback.service.js';

@Module({ controllers: [AdminFeedbackController], providers: [AdminFeedbackService] })
export class AdminFeedbackModule {}
