import 'server-only';
import { parseGoogleConfig } from './google-flow';

export function googleConfig() {
  return parseGoogleConfig(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_REDIRECT_URI, process.env.NODE_ENV === 'production');
}
export function isGoogleAuthConfigured() { return googleConfig() !== null; }

/** HTTPS uses a host-only cookie name browsers reject from subdomains. */
export function googleFlowCookie(secure: boolean) {
  return secure ? '__Host-tm_google_flow' : 'tm_google_flow';
}
