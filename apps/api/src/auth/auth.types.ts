export type AccountRole = 'USER' | 'ADMIN';

/** Identity resolved server-side from the bearer token of the current request. */
export interface AuthenticatedUser {
  accountId: string;
  sessionId: string;
  role: AccountRole;
}
