import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { googleConfig, googleFlowCookie } from '@/lib/google-auth';
import { readGoogleFlow, matchesGoogleCallback } from '@/lib/google-flow';
import { api, ApiError } from '@/lib/api';
import { SESSION_COOKIE, setSessionCookie } from '@/lib/session';

export async function GET(request: NextRequest) {
  const config = googleConfig();
  if (!config) return new NextResponse('Google chưa được cấu hình.', { status: 503, headers: { 'Cache-Control': 'no-store' } });
  const secure = config.redirectUri.protocol === 'https:';
  const name = googleFlowCookie(secure);
  const jar = await cookies();
  const raw = jar.get(name)?.value;
  jar.set(name, '', { path: '/', maxAge: 0, httpOnly: true, sameSite: 'lax', secure });
  const flow = readGoogleFlow(raw);
  const valid = request.headers.get('host') === config.redirectUri.host && flow && matchesGoogleCallback(flow, request.nextUrl.searchParams.get('state'), jar.get(SESSION_COOKIE)?.value);
  const finish = (result: string) => {
    const path = valid && flow.mode === 'link' ? '/profile' : valid && flow.mode === 'reset' ? '/forgot-password' : '/login';
    const response = NextResponse.redirect(new URL(`${path}?google=${result}`, config.redirectUri.origin));
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('Referrer-Policy', 'no-referrer');
    return response;
  };
  if (!valid) return finish('failed');
  const googleError = request.nextUrl.searchParams.get('error');
  if (googleError) return finish(googleError === 'access_denied' ? 'cancelled' : 'failed');
  const code = request.nextUrl.searchParams.get('code');
  if (!code || code.length > 4096) return finish('failed');
  try {
    const body = { code, codeVerifier: flow.codeVerifier, nonce: flow.nonce };
    if (flow.mode === 'link') {
      await api('/auth/google/link', { method: 'POST', auth: true, body });
      return finish('linked');
    }
    if (flow.mode === 'reset') {
      const { token } = await api<{ token: string }>('/auth/google/reset', { method: 'POST', body });
      const response = NextResponse.redirect(new URL(`/reset-password#token=${token}`, config.redirectUri.origin));
      response.headers.set('Cache-Control', 'no-store');
      response.headers.set('Referrer-Policy', 'no-referrer');
      return response;
    }
    const result = await api<{accessToken: string; expiresAt: string; user: {role: string}}>(flow.mode === 'register' ? '/auth/google/register' : '/auth/google/login', { method: 'POST', body });
    await setSessionCookie(result.accessToken, new Date(result.expiresAt));
    const response = NextResponse.redirect(new URL(result.user.role === 'ADMIN' ? '/admin/dashboard' : '/interview', config.redirectUri.origin));
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('Referrer-Policy', 'no-referrer');
    return response;
  } catch (error) {
    return finish(error instanceof ApiError && error.code === 'EMAIL_NOT_VERIFIED' ? 'unverified' : error instanceof ApiError && error.status === 409 ? 'conflict' : error instanceof ApiError && error.status === 404 ? 'noaccount' : error instanceof ApiError && error.status === 403 ? 'locked' : error instanceof ApiError && error.status === 503 ? 'unavailable' : 'failed');
  }
}
