import "server-only";

import { notFound, redirect } from "next/navigation";

import { api, ApiError } from "@/lib/api";

type Options = Parameters<typeof api>[1];

export type Attempt<T> = { ok: true; data: T } | { ok: false; errors: string[] };

/** Call the API from a server action: a lost session goes to /login, every other failure becomes messages for the form. */
export async function attempt<T>(path: string, options: Options, fallback: string): Promise<Attempt<T>> {
  try {
    return { ok: true, data: await api<T>(path, { auth: true, ...options }) };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      redirect("/login");
    }

    return { ok: false, errors: error instanceof ApiError ? error.messages : [fallback] };
  }
}

export type Loaded<T> = { data: T; error: null } | { data: null; error: string };

/**
 * Read data for a page. Returns `error` for the page to render as an error state (check `error !== null`);
 * a lost session redirects, and a missing or malformed id is a 404 when `missingIs404` is set.
 */
export async function load<T>(path: string, missingIs404 = false): Promise<Loaded<T>> {
  try {
    return { data: await api<T>(path, { auth: true }), error: null };
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) {
        redirect("/login");
      }

      if (missingIs404 && (error.status === 404 || error.status === 400)) {
        notFound();
      }

      return { data: null, error: error.messages.join(" ") };
    }

    return { data: null, error: "Không thể kết nối tới máy chủ." };
  }
}
