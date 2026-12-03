import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export type GoogleMode = "login" | "register" | "link" | "reset";
export type GoogleConfig = { clientId: string; redirectUri: URL };
export const FLOW_MAX_AGE = 600; // seconds
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

export function parseGoogleConfig(clientId: string | undefined, uri: string | undefined, production: boolean): GoogleConfig | null {
  if (!clientId || /\s/.test(clientId) || !uri) return null;
  let redirectUri: URL;
  try {
    redirectUri = new URL(uri);
  } catch {
    return null;
  }
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(redirectUri.hostname);
  if (redirectUri.protocol !== "https:" && !(redirectUri.protocol === "http:" && loopback && !production)) return null;
  // Exact match excludes credentials, query, fragment, and noncanonical paths.
  if (uri !== `${redirectUri.origin}/auth/google/callback`) return null;
  return { clientId, redirectUri };
}

function digest(value: string): string {
  return createHash("sha256").update(value).digest("base64url");
}

function sessionHash(token: string | undefined): string {
  return token ? digest(token) : "-";
}

function stateFor(cookie: string): string {
  // Commits the state to *every* transaction field, including independent 256-bit nonce and verifier.
  return digest(`tm-google-state:${cookie}`);
}

export function createGoogleFlow(config: GoogleConfig, mode: GoogleMode, sessionToken: string | undefined) {
  if (mode === "link" && !sessionToken) throw new Error("Linking requires a session");
  const nonce = randomBytes(32).toString("base64url");
  const codeVerifier = randomBytes(32).toString("base64url");
  const cookie = [mode, Date.now(), sessionHash(sessionToken), nonce, codeVerifier].join(".");
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri.href,
    response_type: "code",
    scope: "openid email profile",
    prompt: "select_account",
    state: stateFor(cookie),
    nonce,
    code_challenge_method: "S256",
    code_challenge: digest(codeVerifier),
  }).toString();
  return { cookie, url };
}

export function readGoogleFlow(cookie: string | undefined) {
  if (!cookie || cookie.length > 200) return null;
  const fields = cookie.split(".");
  const [mode, issued, binding, nonce, codeVerifier] = fields;
  if (fields.length !== 5 || (mode !== "login" && mode !== "register" && mode !== "link" && mode !== "reset") || !/^\d{13}$/.test(issued) ||
      !(TOKEN.test(binding) || (mode !== "link" && binding === "-")) || !TOKEN.test(nonce) || !TOKEN.test(codeVerifier)) return null;
  return { mode, issuedAt: Number(issued), binding, nonce, codeVerifier, state: stateFor(cookie) } as const;
}

export function matchesGoogleCallback(flow: NonNullable<ReturnType<typeof readGoogleFlow>>, state: string | null, sessionToken: string | undefined, now = Date.now()): boolean {
  return now >= flow.issuedAt && now - flow.issuedAt < FLOW_MAX_AGE * 1000 &&
    flow.binding === sessionHash(sessionToken) && state !== null && TOKEN.test(state) &&
    timingSafeEqual(Buffer.from(flow.state), Buffer.from(state));
}
