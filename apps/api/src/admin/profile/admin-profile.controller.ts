import { Body, Controller, Get, Patch } from '@nestjs/common';

import { CurrentUser, Roles } from '../../auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../auth/auth.types.js';
import { AdminProfileService } from './admin-profile.service.js';
import { UpdateAdminProfileDto } from './dto/update-admin-profile.dto.js';

/** The admin's own profile. Admins have no endpoint that reads, sets or resets another account's password. */
@Roles('ADMIN')
@Controller('admin/profile')
export class AdminProfileController {
  constructor(private readonly profile: AdminProfileService) {}

  @Get()
  get(@CurrentUser() admin: AuthenticatedUser) {
    return this.profile.get(admin.accountId);
  }

  @Patch()
  update(@CurrentUser() admin: AuthenticatedUser, @Body() dto: UpdateAdminProfileDto) {
    return this.profile.update(admin.accountId, dto);
  }
}
