import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import {
  AuthenticatedRequest,
  IS_PUBLIC_KEY,
  ROLES_KEY,
} from './auth.decorators.js';
import { AuthService } from './auth.service.js';
import type { AccountRole } from './auth.types.js';

/**
 * Global guard: every route requires a valid, unexpired, non-revoked session of an
 * ACTIVE account unless marked @Public(). @Roles() adds a server-side role check.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];

    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token] = (request.headers.authorization ?? '').split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Cần đăng nhập để thực hiện thao tác này.');
    }

    const user = await this.auth.authenticate(token);

    if (!user) {
      throw new UnauthorizedException('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.');
    }

    const roles = this.reflector.getAllAndOverride<AccountRole[] | undefined>(
      ROLES_KEY,
      targets,
    );

    if (roles && !roles.includes(user.role)) {
      throw new ForbiddenException('Bạn không có quyền thực hiện thao tác này.');
    }

    request.user = user;

    return true;
  }
}
