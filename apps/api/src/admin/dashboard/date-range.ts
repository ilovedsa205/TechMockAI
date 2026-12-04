import { BadRequestException } from '@nestjs/common';

/** Calendar days are Vietnam local days (UTC+7, no DST). */
const OFFSET_HOURS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export interface DayRange {
  /** Inclusive first day, YYYY-MM-DD. */
  from: string;
  /** Inclusive last day, YYYY-MM-DD. */
  to: string;
  /** Inclusive instant at the start of `from`. */
  start: Date;
  /** Exclusive instant at the start of the day after `to`. */
  end: Date;
  days: number;
}

function dayNumber(day: string): number | null {
  if (!DATE_PATTERN.test(day)) return null;
  const [year, month, date] = day.split('-').map(Number);
  const value = Date.UTC(year, month - 1, date);
  const check = new Date(value);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== date) return null;
  return value;
}

function format(value: number): string {
  return new Date(value).toISOString().slice(0, 10);
}

export function todayInVietnam(now = Date.now()): string {
  return format(now + OFFSET_HOURS * 60 * 60 * 1000);
}

export function startOfDay(day: string): Date {
  return new Date(`${day}T00:00:00+07:00`);
}

/** Parse an optional from/to pair. Throws 400 with a Vietnamese message when invalid. */
export function resolveDayRange(
  from: string | undefined,
  to: string | undefined,
  options: { defaultDays: number; maxDays: number },
): DayRange {
  const fromValue = from === undefined ? null : dayNumber(from);
  const toValue = to === undefined ? null : dayNumber(to);

  if (from !== undefined && fromValue === null) {
    throw new BadRequestException('from: Từ ngày không hợp lệ. Dùng định dạng YYYY-MM-DD.');
  }
  if (to !== undefined && toValue === null) {
    throw new BadRequestException('to: Đến ngày không hợp lệ. Dùng định dạng YYYY-MM-DD.');
  }

  const today = dayNumber(todayInVietnam()) as number;
  const last = toValue ?? (fromValue !== null && fromValue > today ? fromValue : today);
  const first = fromValue ?? last - (options.defaultDays - 1) * DAY_MS;

  if (first > last) {
    throw new BadRequestException('from: Từ ngày phải trước hoặc bằng đến ngày.');
  }

  const days = Math.round((last - first) / DAY_MS) + 1;

  if (days > options.maxDays) {
    throw new BadRequestException(`to: Khoảng thời gian tối đa ${options.maxDays} ngày.`);
  }

  const fromDay = format(first);
  const toDay = format(last);

  return {
    from: fromDay,
    to: toDay,
    start: startOfDay(fromDay),
    end: startOfDay(format(last + DAY_MS)),
    days,
  };
}

/** All calendar days of a range, inclusive. */
export function listDays(range: DayRange): string[] {
  const first = dayNumber(range.from) as number;
  return Array.from({ length: range.days }, (_, index) => format(first + index * DAY_MS));
}

/** Optional inclusive day filter as createdAt bounds: from the start of `from` up to the end of `to`. */
export function dayBounds(from: string | undefined, to: string | undefined): { gte?: Date; lt?: Date } {
  const first = from === undefined ? null : dayNumber(from);
  const last = to === undefined ? null : dayNumber(to);

  if (from !== undefined && first === null) {
    throw new BadRequestException('from: Từ ngày không hợp lệ. Dùng định dạng YYYY-MM-DD.');
  }
  if (to !== undefined && last === null) {
    throw new BadRequestException('to: Đến ngày không hợp lệ. Dùng định dạng YYYY-MM-DD.');
  }
  if (first !== null && last !== null && first > last) {
    throw new BadRequestException('from: Từ ngày phải trước hoặc bằng đến ngày.');
  }

  return {
    ...(first === null ? {} : { gte: startOfDay(format(first)) }),
    ...(last === null ? {} : { lt: startOfDay(format(last + DAY_MS)) }),
  };
}
