import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';

import { PrismaService } from '../prisma/prisma.service.js';
import { AUTH_RATE_LIMIT_KEY, type AuthRateLimitPolicy } from './auth.decorators.js';

interface Rule {
  key: string;
  max: number;
  windowMs: number;
}

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const PURGE_EVERY_MS = 10 * MINUTE_MS;

function positiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);

  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Sliding-window limiter for POST /auth/login and /auth/register (NFR02). Attempts are rows of
 * lan_thu_xac_thuc, so every API process shares one counter. It runs as a guard: a blocked request
 * is rejected before the body is validated and before any argon2 hashing, and is not counted itself.
 * The check and the insert are separate statements, so a burst of truly parallel requests can slightly
 * exceed a limit; that is acceptable for brute-force protection.
 */
@Injectable()
export class AuthRateLimitGuard implements CanActivate {
  private readonly enabled: boolean;
  private readonly trustProxy: boolean;
  private readonly loginPerEmail: number;
  private readonly loginPerIp: number;
  private readonly loginWindowMs: number;
  private readonly registerPerIp: number;
  private readonly registerWindowMs: number;
  private lastPurge = 0;

  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    const isTest = config.get<string>('NODE_ENV') === 'test';

    this.enabled =
      config.get<string>('AUTH_RATE_LIMIT_ENABLED') !== 'false' &&
      (!isTest || config.get<string>('AUTH_RATE_LIMIT_FORCE') === 'true');
    this.trustProxy = config.get<string>('TRUST_PROXY') === 'true';
    this.loginPerEmail = positiveInt(config.get<string>('AUTH_LOGIN_MAX_PER_EMAIL'), 10);
    this.loginPerIp = positiveInt(config.get<string>('AUTH_LOGIN_MAX_PER_IP'), 30);
    this.loginWindowMs =
      positiveInt(config.get<string>('AUTH_LOGIN_WINDOW_MINUTES'), 15) * MINUTE_MS;
    this.registerPerIp = positiveInt(config.get<string>('AUTH_REGISTER_MAX_PER_IP'), 10);
    this.registerWindowMs =
      positiveInt(config.get<string>('AUTH_REGISTER_WINDOW_MINUTES'), 60) * MINUTE_MS;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const policy = this.reflector.getAllAndOverride<AuthRateLimitPolicy | undefined>(
      AUTH_RATE_LIMIT_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!this.enabled || !policy) {
      return true;
    }

    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const rules = this.rulesFor(policy, this.clientIp(request), request.body as unknown);
    const now = Date.now();

    void this.purge(now);

    // One transaction per request: advisory locks on the rule keys (taken in a fixed order, so no deadlock) make
    // "count, then record" atomic across parallel requests and across API processes.
    // A rejected request is not recorded against any rule.
    const retryAfterMs = await this.prisma.$transaction(async (tx) => {
      for (const key of rules.map((rule) => rule.key).toSorted()) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${key}))`;
      }

      let wait = 0;

      for (const rule of rules) {
        const where = { key: rule.key, attemptedAt: { gt: new Date(now - rule.windowMs) } };
        const used = await tx.authAttempt.count({ where });

        if (used >= rule.max) {
          // The window frees a slot when the (used - max + 1)-th oldest attempt leaves it.
          const blocking = await tx.authAttempt.findFirst({
            where,
            orderBy: { attemptedAt: 'asc' },
            skip: used - rule.max,
            select: { attemptedAt: true },
          });

          wait = Math.max(wait, (blocking?.attemptedAt.getTime() ?? now) + rule.windowMs - now);
        }
      }

      if (wait === 0) {
        await tx.authAttempt.createMany({ data: rules.map((rule) => ({ key: rule.key })) });
      }

      return wait;
    });

    if (retryAfterMs > 0) {
      http
        .getResponse<Response>()
        .setHeader('Retry-After', String(Math.max(1, Math.ceil(retryAfterMs / 1000))));

      throw new HttpException(
        'Quá nhiều lần thử. Vui lòng thử lại sau.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }

  private rulesFor(policy: AuthRateLimitPolicy, ip: string, body: unknown): Rule[] {
    if (policy === 'register') {
      return [{ key: `register:${ip}`, max: this.registerPerIp, windowMs: this.registerWindowMs }];
    }

    if (policy === 'reset') {
      return [{ key: `reset:${ip}`, max: 20, windowMs: HOUR_MS }];
    }

    const raw =
      typeof body === 'object' && body !== null
        ? (body as Record<string, unknown>)['email']
        : undefined;
    const email = typeof raw === 'string' ? raw.trim().toLowerCase().slice(0, 254) : '';

    if (policy === 'otp') {
      // A 6-digit code has 10^6 values, so guesses are capped per address across every IP, not only per IP.
      return [
        { key: `otp:ip:${ip}`, max: 20, windowMs: HOUR_MS },
        { key: `otp:email:${email}`.slice(0, 320), max: 5, windowMs: 15 * MINUTE_MS },
      ];
    }

    if (policy === 'forgot') {
      // Each request can trigger an e-mail, so the per-address limit is tight.
      return [
        { key: `forgot:ip:${ip}`, max: 10, windowMs: HOUR_MS },
        { key: `forgot:ip-email:${ip}:${email}`.slice(0, 320), max: 3, windowMs: HOUR_MS },
      ];
    }

    return [
      { key: `login:ip:${ip}`, max: this.loginPerIp, windowMs: this.loginWindowMs },
      {
        key: `login:ip-email:${ip}:${email}`.slice(0, 320),
        max: this.loginPerEmail,
        windowMs: this.loginWindowMs,
      },
    ];
  }

  /** Drop attempts older than the longest window, at most once per PURGE_EVERY_MS per process. */
  private async purge(now: number): Promise<void> {
    if (now - this.lastPurge < PURGE_EVERY_MS) {
      return;
    }

    this.lastPurge = now;

    const longest = Math.max(this.loginWindowMs, this.registerWindowMs, HOUR_MS);

    await this.prisma.authAttempt
      .deleteMany({ where: { attemptedAt: { lt: new Date(now - longest) } } })
      .catch(() => undefined);
  }

  private clientIp(request: Request): string {
    if (this.trustProxy) {
      const forwarded = request.headers['x-forwarded-for'];
      const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim();

      if (first) {
        return first;
      }
    }

    return request.socket.remoteAddress ?? 'unknown';
  }
}
