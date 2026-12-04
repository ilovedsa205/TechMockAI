import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { api, ApiError } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/session";

export type CurrentUser = {
  id: string;
  email: string;
  role: "USER" | "ADMIN";
  fullName: string;
};

/**
 * Resolve the signed-in user from the session cookie (Data Access Layer).
 * Redirects to /login when the session is missing, expired, revoked or locked,
 * and to the correct area when the role does not match `role`.
 */
export async function requireUser(role?: CurrentUser["role"]): Promise<CurrentUser> {
  let user: CurrentUser;

  try {
    user = await api<CurrentUser>("/auth/me", { auth: true });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect("/login");
    }

    throw error;
  }

  if (role && user.role !== role) {
    redirect(user.role === "ADMIN" ? "/admin/dashboard" : "/interview");
  }

  return user;
}

/** Login and register pages: a visitor who is already signed in goes to their own area instead. */
export async function redirectIfSignedIn(): Promise<void> {
  if (!(await cookies()).get(SESSION_COOKIE)) {
    return;
  }

  const user = await api<CurrentUser>("/auth/me", { auth: true }).catch(() => null);

  if (user) {
    redirect(user.role === "ADMIN" ? "/admin/dashboard" : "/interview");
  }
}

/** Where a signed-in user's own area starts. */
export function homeFor(role: CurrentUser["role"]): string {
  return role === "ADMIN" ? "/admin/dashboard" : "/interview";
}

/** The signed-in user, or null for a visitor (public pages show the right buttons without forcing a redirect). */
export async function getOptionalUser(): Promise<CurrentUser | null> {
  if (!(await cookies()).get(SESSION_COOKIE)) {
    return null;
  }

  return api<CurrentUser>("/auth/me", { auth: true }).catch(() => null);
}
