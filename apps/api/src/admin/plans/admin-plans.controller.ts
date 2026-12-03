import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { CurrentUser, Roles } from '../../auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../auth/auth.types.js';
import { AdminPlansService } from './admin-plans.service.js';
import { SavePlanDto } from './plan.dto.js';

@Roles('ADMIN')
@Controller('admin/plans')
export class AdminPlansController {
  constructor(private readonly plans: AdminPlansService) {}

  @Get()
  list() { return this.plans.list(); }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) { return this.plans.get(id); }

  @Post()
  create(@CurrentUser() admin: AuthenticatedUser, @Body() dto: SavePlanDto) {
    return this.plans.save(admin.accountId, dto);
  }

  @Put(':id')
  update(@CurrentUser() admin: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SavePlanDto) {
    return this.plans.save(admin.accountId, dto, id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string) { return this.plans.remove(id); }
}
