import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { Request } from 'express';

import type { AccountRole, AuthenticatedUser } from './auth.types.js';

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';

/** Skip authentication for a route. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Restrict a route (or controller) to the given roles. */
export const Roles = (...roles: AccountRole[]) =>
  SetMetadata(ROLES_KEY, roles);

export type AuthenticatedRequest = Request & { user?: AuthenticatedUser };

/** Inject the authenticated user resolved by AuthGuard. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    if (!request.user) {
      throw new Error('CurrentUser used on a route that is not authenticated.');
    }

    return request.user;
  },
);

export const AUTH_RATE_LIMIT_KEY = 'authRateLimit';

export type AuthRateLimitPolicy = 'login' | 'register' | 'forgot' | 'reset' | 'otp';

/** Apply the in-memory sliding-window limiter (AuthRateLimitGuard) to a public auth route. */
export const AuthRateLimit = (policy: AuthRateLimitPolicy) =>
  SetMetadata(AUTH_RATE_LIMIT_KEY, policy);
