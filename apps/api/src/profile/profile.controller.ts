import { Body, Controller, Get, Patch } from '@nestjs/common';

import { CurrentUser, Roles } from '../auth/auth.decorators.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ProfileService } from './profile.service.js';

/** UC04 - the profile owner is always the authenticated account. */
@Roles('USER')
@Controller('profile')
export class ProfileController {
  constructor(private readonly profile: ProfileService) {}

  @Get()
  get(@CurrentUser() user: AuthenticatedUser) {
    return this.profile.get(user.accountId);
  }

  /** Read-only: every plan period the user has held, with its source and status. */
  @Get('entitlements')
  entitlements(@CurrentUser() user: AuthenticatedUser) {
    return this.profile.entitlements(user.accountId);
  }

  @Patch()
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.profile.update(user.accountId, dto);
  }
}
