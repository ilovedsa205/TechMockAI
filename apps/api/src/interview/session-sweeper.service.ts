import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from '../prisma/prisma.service.js';
import { InterviewSessionService } from './interview-session.service.js';

const SWEEP_INTERVAL_MS = 30_000;
const BATCH = 50;

/**
 * UC13: the server closes a session whose deadline passed even when nobody opens it again
 * (browser closed, connection lost). Closing creates the evaluation request like a manual submit.
 */
@Injectable()
export class SessionSweeperService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SessionSweeperService.name);
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: InterviewSessionService,
    private readonly config: ConfigService,
  ) {}

  onModuleInit(): void {
    if (process.env['NODE_ENV'] === 'test' || this.config.get<string>('SESSION_SWEEPER') === 'off') {
      return;
    }

    this.timer = setInterval(() => void this.sweep(), SWEEP_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /** Close every ACTIVE session past its deadline; one failing session never stops the others. */
  async sweep(): Promise<number> {
    if (this.running) {
      return 0;
    }

    this.running = true;

    try {
      const expired = await this.prisma.interviewSession.findMany({
        where: { status: 'ACTIVE', expiresAt: { lte: new Date() } },
        select: { id: true },
        take: BATCH,
      });

      for (const row of expired) {
        try {
          await this.sessions.complete(row.id, 'TIMEOUT');
        } catch (error) {
          this.logger.warn(`Could not close expired session ${row.id}: ${String(error)}`);
        }
      }

      return expired.length;
    } catch (error) {
      this.logger.warn(`Session sweep failed: ${String(error)}`);

      return 0;
    } finally {
      this.running = false;
    }
  }
}
