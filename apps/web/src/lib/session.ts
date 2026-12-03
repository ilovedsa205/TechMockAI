import "server-only";

import { cookies } from "next/headers";

export const SESSION_COOKIE = "tm_session";

/** Store the opaque API token in an httpOnly cookie (never readable by client JS). */
export async function setSessionCookie(token: string, expiresAt: Date) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}
