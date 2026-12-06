import { Controller, Get, Query } from '@nestjs/common';

import { Roles } from '../../auth/auth.decorators.js';
import { DashboardQueryDto } from './admin-dashboard.dto.js';
import { AdminDashboardService } from './admin-dashboard.service.js';

/** UC31 - read-only overview for admins. */
@Roles('ADMIN')
@Controller('admin/dashboard')
export class AdminDashboardController {
  constructor(private readonly dashboard: AdminDashboardService) {}

  @Get()
  overview(@Query() query: DashboardQueryDto) {
    return this.dashboard.overview(query);
  }
}
