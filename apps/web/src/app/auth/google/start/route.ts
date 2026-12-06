import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { googleConfig, googleFlowCookie } from '@/lib/google-auth';
import { createGoogleFlow, FLOW_MAX_AGE } from '@/lib/google-flow';
import { getOptionalUser, homeFor } from '@/lib/auth';
import { SESSION_COOKIE } from '@/lib/session';

export async function GET(request: NextRequest) {
  const config = googleConfig();
  if (!config) return new NextResponse('Google chưa được cấu hình. Vui lòng quay lại trang đăng nhập.', { status: 503, headers: { 'Cache-Control': 'no-store' } });
  const origin = config.redirectUri.origin;
  if (request.headers.get('host') !== config.redirectUri.host) return new NextResponse('Hãy mở ứng dụng bằng đúng địa chỉ đã cấu hình.', { status: 400 });
  const user = await getOptionalUser();
  const requested = request.nextUrl.searchParams.get('mode');
  const mode = requested === 'link' || requested === 'reset' || requested === 'register' ? requested : 'login';
  if ((mode === 'login' || mode === 'register') && user) return NextResponse.redirect(new URL(homeFor(user.role), origin));
  if (mode === 'link' && (!user || user.role !== 'USER')) return NextResponse.redirect(new URL('/login', origin));
  const session = (await cookies()).get(SESSION_COOKIE)?.value;
  const flow = createGoogleFlow(config, mode, session);
  const response = NextResponse.redirect(flow.url);
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Referrer-Policy', 'no-referrer');
  const secure = config.redirectUri.protocol === 'https:';
  response.cookies.set(googleFlowCookie(secure), flow.cookie, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: FLOW_MAX_AGE });
  return response;
}
