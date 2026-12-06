import { Injectable, UnauthorizedException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isEmail } from 'class-validator';
import { createRemoteJWKSet, jwtVerify } from 'jose';

@Injectable()
export class GoogleService {
  private readonly keys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
  constructor(private readonly config: ConfigService) {}

  async verify(code: string, codeVerifier: string, nonce: string) {
    const clientId = this.config.get<string>('GOOGLE_CLIENT_ID');
    const secret = this.config.get<string>('GOOGLE_CLIENT_SECRET');
    const redirect = this.config.get<string>('GOOGLE_REDIRECT_URI');
    let uri: URL;
    try { uri = new URL(redirect ?? ''); } catch { throw new ServiceUnavailableException(); }
    const dev = this.config.get<string>('NODE_ENV') !== 'production';
    if (!clientId || !secret || redirect !== `${uri.origin}/auth/google/callback` ||
        (uri.protocol !== 'https:' && !(dev && uri.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(uri.hostname)))) {
      throw new ServiceUnavailableException('Google chưa được cấu hình.');
    }
    try {
      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST', signal: AbortSignal.timeout(10000),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ code, code_verifier: codeVerifier, client_id: clientId, client_secret: secret, redirect_uri: redirect, grant_type: 'authorization_code' }),
      });
      if (!response.ok) throw new Error('Token exchange failed');
      const data = await response.json() as { id_token?: unknown };
      if (typeof data.id_token !== 'string') throw new Error('Missing ID token');
      const { payload } = await jwtVerify(data.id_token, this.keys, {
        audience: clientId, issuer: ['https://accounts.google.com', 'accounts.google.com'], algorithms: ['RS256'], requiredClaims: ['exp', 'iat', 'sub', 'nonce'],
      });
      if (payload.nonce !== nonce || payload.email_verified !== true || typeof payload.email !== 'string' ||
          payload.email.length > 254 || !isEmail(payload.email) ||
          typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 255 ||
          (payload.azp !== undefined && payload.azp !== clientId)) throw new Error('Invalid identity');
      const email = payload.email.toLowerCase();
      const name = typeof payload.name === 'string' ? payload.name.trim().slice(0, 150) : '';
      return { sub: payload.sub, email, name: name || email.slice(0, email.indexOf('@')) };
    } catch {
      throw new UnauthorizedException('Không thể xác thực tài khoản Google.');
    }
  }
}
