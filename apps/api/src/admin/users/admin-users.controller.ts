import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { CurrentUser, Roles } from '../../auth/auth.decorators.js';
import type { AuthenticatedUser } from '../../auth/auth.types.js';
import { AdminUsersService } from './admin-users.service.js';
import { GrantEntitlementDto, ListUsersDto, SetUserStatusDto } from './dto/admin-users.dto.js';

/** UC20 (list/search users) and UC21 (lock/unlock accounts). */
@Roles('ADMIN')
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly users: AdminUsersService) {}

  @Get()
  list(@Query() query: ListUsersDto) {
    return this.users.list(query);
  }

  @Patch(':id/status')
  setStatus(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetUserStatusDto,
  ) {
    return this.users.setStatus(admin.accountId, id, dto.status);
  }

  @Post(':id/entitlements')
  grantEntitlement(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: GrantEntitlementDto,
  ) {
    return this.users.grantEntitlement(admin.accountId, id, dto);
  }
}
