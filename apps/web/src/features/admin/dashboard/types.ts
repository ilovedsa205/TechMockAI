/** A dashboard region either holds its data or reports that its own query failed. */
export type Region<T> = T | { error: true };

export function isFailed<T>(region: Region<T>): region is { error: true } {
  return typeof region === "object" && region !== null && "error" in region && region.error === true;
}

export type DashboardData = {
  range: { from: string; to: string; days: number };
  generatedAt: string;
  users: Region<{ total: number; active: number; locked: number }>;
  sessions: Region<{
    total: number;
    taken: number;
    byStatus: { READY: number; ACTIVE: number; COMPLETED: number };
  }>;
  sessionsPerDay: Region<{ date: string; count: number }[]>;
  problems: Region<{ published: number }>;
  feedback: Region<{ awaiting: number; open: number; inProgress: number }>;
  reports: Region<{
    total: number;
    byStatus: { PENDING: number; PROCESSING: number; READY: number; FAILED: number };
    scoredCount: number;
    averageScore: number | null;
  }>;
};

export const sessionStatusLabels = {
  READY: "Sẵn sàng, chưa bắt đầu",
  ACTIVE: "Đang diễn ra",
  COMPLETED: "Đã hoàn thành",
} as const;

export const reportStatusLabels = {
  PENDING: "Chờ xử lý",
  PROCESSING: "Đang chấm",
  READY: "Đã có báo cáo",
  FAILED: "Chấm thất bại",
} as const;

const day = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

/** `YYYY-MM-DD` to `dd/mm/yyyy` without any timezone shift. */
export function formatDay(value: string): string {
  return day.format(new Date(`${value}T00:00:00Z`));
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("vi-VN").format(value);
}
