import { Module } from '@nestjs/common';

import { AdminAiDraftsModule } from './ai-drafts/admin-ai-drafts.module.js';
import { AdminCatalogModule } from './catalog/admin-catalog.module.js';
import { AdminDashboardModule } from './dashboard/admin-dashboard.module.js';
import { AdminFeedbackModule } from './feedback/admin-feedback.module.js';
import { AdminOrdersController } from './orders/admin-orders.controller.js';
import { AdminPlansModule } from './plans/admin-plans.module.js';
import { AdminProblemsModule } from './problems/admin-problems.module.js';
import { AdminPromptsModule } from './prompts/admin-prompts.module.js';
import { AdminProfileController } from './profile/admin-profile.controller.js';
import { AdminProfileService } from './profile/admin-profile.service.js';
import { AdminRubricsModule } from './rubrics/admin-rubrics.module.js';
import { AdminUsersController } from './users/admin-users.controller.js';
import { AdminUsersService } from './users/admin-users.service.js';

@Module({
  imports: [
    AdminAiDraftsModule,
    AdminCatalogModule,
    AdminDashboardModule,
    AdminFeedbackModule,
    AdminPlansModule,
    AdminProblemsModule,
    AdminPromptsModule,
    AdminRubricsModule,
  ],
  controllers: [AdminUsersController, AdminOrdersController, AdminProfileController],
  providers: [AdminUsersService, AdminProfileService],
})
export class AdminModule {}
