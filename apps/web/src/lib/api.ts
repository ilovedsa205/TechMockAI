import "server-only";

import { cookies } from "next/headers";

import { SESSION_COOKIE } from "@/lib/session";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly messages: string[],
    /** Machine-readable cause from the API when it sends one (for example AI_TIMEOUT). */
    readonly code?: string,
  ) {
    super(messages.join(" "));
  }
}

type ApiOptions = Omit<RequestInit, "headers" | "body"> & {
  /** Attach the session token of the current request as a bearer token. */
  auth?: boolean;
  /** JSON-encoded unless it is FormData (multipart uploads). */
  body?: unknown;
};

/** Call the NestJS API from the server. Throws ApiError for non-2xx responses. */
export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { auth = false, body, ...init } = options;
  const headers: Record<string, string> = {};
  const multipart = body instanceof FormData;

  if (body !== undefined && !multipart) {
    headers["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${process.env.API_URL}${path}`, {
    ...init,
    headers,
    body: body === undefined ? undefined : multipart ? body : JSON.stringify(body),
    cache: "no-store",
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as {
      message?: string | string[];
      code?: string;
    } | null;
    // The AI codes carry a message written for the user (retry soon); any other 5xx stays generic.
    const message = response.status >= 500 && !payload?.code?.startsWith("AI_") ? "Máy chủ gặp sự cố. Vui lòng thử lại sau." : payload?.message;

    throw new ApiError(
      response.status,
      Array.isArray(message) ? message : [message ?? "Không thể kết nối tới máy chủ."],
      payload?.code,
    );
  }

  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}
