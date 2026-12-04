import { Injectable, Logger } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service.js';
import { listDays, resolveDayRange } from './date-range.js';
import type { DayRange } from './date-range.js';
import type { DashboardQueryDto } from './admin-dashboard.dto.js';

export const DEFAULT_RANGE_DAYS = 30;
export const MAX_RANGE_DAYS = 366;

export type Region<T> = T | { error: true };

const SESSION_STATUSES = ['READY', 'ACTIVE', 'COMPLETED'] as const;
const REPORT_STATUSES = ['PENDING', 'PROCESSING', 'READY', 'FAILED'] as const;

@Injectable()
export class AdminDashboardService {
  private readonly logger = new Logger(AdminDashboardService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** UC31 - read-only aggregates. Each region is computed on its own; a failing one becomes `{ error: true }`. */
  async overview(query: DashboardQueryDto) {
    const range = resolveDayRange(query.from, query.to, { defaultDays: DEFAULT_RANGE_DAYS, maxDays: MAX_RANGE_DAYS });
    const [users, sessions, sessionsPerDay, problems, feedback, reports] = await Promise.all([
      this.region('users', () => this.usersRegion()),
      this.region('sessions', () => this.sessionsRegion(range)),
      this.region('sessionsPerDay', () => this.sessionsPerDayRegion(range)),
      this.region('problems', () => this.problemsRegion()),
      this.region('feedback', () => this.feedbackRegion()),
      this.region('reports', () => this.reportsRegion(range)),
    ]);

    return {
      range: { from: range.from, to: range.to, days: range.days },
      generatedAt: new Date().toISOString(),
      users,
      sessions,
      sessionsPerDay,
      problems,
      feedback,
      reports,
    };
  }

  private async region<T>(name: string, load: () => Promise<T>): Promise<Region<T>> {
    try {
      return await load();
    } catch (error) {
      this.logger.error(`Dashboard region "${name}" failed`, error instanceof Error ? error.stack : String(error));
      return { error: true };
    }
  }

  async usersRegion() {
    const [total, active, locked] = await this.prisma.$transaction([
      this.prisma.account.count({ where: { role: 'USER' } }),
      this.prisma.account.count({ where: { role: 'USER', status: 'ACTIVE' } }),
      this.prisma.account.count({ where: { role: 'USER', status: 'LOCKED' } }),
    ]);
    return { total, active, locked };
  }

  /** Sessions created in the period by status. READY sessions never started, so they are not "taken". */
  async sessionsRegion(range: DayRange) {
    const createdAt = { gte: range.start, lt: range.end };
    const counts = await this.prisma.$transaction(
      SESSION_STATUSES.map((status) => this.prisma.interviewSession.count({ where: { createdAt, status } })),
    );
    const byStatus = { READY: counts[0], ACTIVE: counts[1], COMPLETED: counts[2] };
    return { total: counts[0] + counts[1] + counts[2], taken: counts[1] + counts[2], byStatus };
  }

  async sessionsPerDayRegion(range: DayRange) {
    const rows = await this.prisma.$queryRaw<{ day: string; count: number }[]>`
      SELECT to_char(created_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS day, count(*)::int AS count
      FROM phien_phong_van
      WHERE created_at >= ${range.start.toISOString()}::timestamptz
        AND created_at < ${range.end.toISOString()}::timestamptz
        AND trang_thai <> 'READY'
      GROUP BY 1`;
    const byDay = new Map(rows.map((row) => [row.day, Number(row.count)]));
    return listDays(range).map((date) => ({ date, count: byDay.get(date) ?? 0 }));
  }

  async problemsRegion() {
    return { published: await this.prisma.codingProblem.count({ where: { status: 'PUBLISHED', topic: { isActive: true }, jobPosition: { isActive: true } } }) };
  }

  /** Backlog right now (not limited to the period): items nobody has finished. */
  async feedbackRegion() {
    const [open, inProgress] = await this.prisma.$transaction([
      this.prisma.userFeedback.count({ where: { status: 'OPEN' } }),
      this.prisma.userFeedback.count({ where: { status: 'IN_PROGRESS' } }),
    ]);
    return { awaiting: open + inProgress, open, inProgress };
  }

  /** Reports created in the period. Only READY reports have a score; FAILED ones are never averaged as 0. */
  async reportsRegion(range: DayRange) {
    const createdAt = { gte: range.start, lt: range.end };
    const [counts, scored] = await Promise.all([
      this.prisma.$transaction(
        REPORT_STATUSES.map((status) => this.prisma.evaluationReport.count({ where: { createdAt, status } })),
      ),
      this.prisma.evaluationReport.aggregate({
        where: { createdAt, status: 'READY', totalScore: { not: null } },
        _avg: { totalScore: true },
        _count: { _all: true },
      }),
    ]);
    const average = scored._avg.totalScore;
    return {
      total: counts[0] + counts[1] + counts[2] + counts[3],
      byStatus: { PENDING: counts[0], PROCESSING: counts[1], READY: counts[2], FAILED: counts[3] },
      scoredCount: scored._count._all,
      averageScore: average === null ? null : Math.round(average.toNumber() * 100) / 100,
    };
  }
}
