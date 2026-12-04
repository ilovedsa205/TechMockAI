export const FEEDBACK_TYPES = ['QUESTION', 'PROBLEM', 'GENERAL'] as const;
export type FeedbackType = (typeof FEEDBACK_TYPES)[number];

export const FEEDBACK_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export const FEEDBACK_CONTENT_MAX = 4000;

/** Short code shown to users and admins; the first 8 hex digits of the row id. */
export function referenceCode(id: string): string {
  return `PH-${id.slice(0, 8).toUpperCase()}`;
}

export function preview(text: string, length: number): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > length ? `${flat.slice(0, length).trimEnd()}…` : flat;
}
