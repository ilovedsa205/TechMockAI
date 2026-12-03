import { ConfigService } from '@nestjs/config';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { vi } from 'vitest';
import { GoogleService } from '../src/auth/google.service.js';

const client = 'google-test.apps.googleusercontent.com';
const callback = 'https://techmock.example.com/auth/google/callback';
const nonce = 'n'.repeat(43);
const codeVerifier = 'v'.repeat(43);

it('exchanges only with Google and verifies signature, expiry, audience, nonce and verified email', async () => {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const other = await generateKeyPair('RS256');
  const jwk = { ...await exportJWK(publicKey), kid: 'test-key', alg: 'RS256' };
  const claims = { nonce, email: 'OAuth@example.com', email_verified: true, name: 'Test User' };
  const token = (payload: Record<string, unknown>, audience = client, exp = '5m', key = privateKey) =>
    new SignJWT(payload).setProtectedHeader({ alg: 'RS256', kid: jwk.kid }).setIssuer('https://accounts.google.com')
      .setAudience(audience).setSubject('user-id').setIssuedAt().setExpirationTime(exp).sign(key);
  let idToken = await token(claims);
  const fetchGoogle = vi.fn(async (input: Request | URL | string, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url === 'https://www.googleapis.com/oauth2/v3/certs') return Response.json({ keys: [jwk] });
    expect(url).toBe('https://oauth2.googleapis.com/token');
    expect(init?.body).toBeInstanceOf(URLSearchParams);
    const body = init?.body as URLSearchParams;
    expect(body.get('redirect_uri')).toBe(callback);
    expect(body.get('code_verifier')).toBe(codeVerifier);
    return Response.json({ id_token: idToken });
  });
  vi.stubGlobal('fetch', fetchGoogle);
  try {
    const service = new GoogleService(new ConfigService({ GOOGLE_CLIENT_ID: client, GOOGLE_CLIENT_SECRET: 'test-only', GOOGLE_REDIRECT_URI: callback }));
    await expect(service.verify('code', codeVerifier, nonce)).resolves.toEqual({ sub: 'user-id', email: 'oauth@example.com', name: 'Test User' });
    const invalid = await Promise.all([
      token({ ...claims, nonce: 'wrong' }), token({ ...claims, email_verified: false }),
      token(claims, 'wrong-audience'), token(claims, client, '-1m'), token(claims, client, '5m', other.privateKey),
    ]);
    for (idToken of invalid) {
      await expect(service.verify('code', codeVerifier, nonce)).rejects.toMatchObject({ status: 401 });
    }
  } finally {
    vi.unstubAllGlobals();
  }
});
