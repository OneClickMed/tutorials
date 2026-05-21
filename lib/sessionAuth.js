import crypto from 'node:crypto';

export const AUTH_COOKIE_NAME = 'qa_auth';

function normalize(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function getAuthConfig() {
  const apiKey = normalize(process.env.FIREBASE_WEB_API_KEY || process.env.FIREBASE_API_KEY);
  const secret = normalize(process.env.QA_AUTH_SECRET) || 'qa-auth-default-secret-change-me';
  return { apiKey, secret, enabled: Boolean(apiKey) };
}

function signPayload(encodedPayload, secret) {
  return crypto.createHmac('sha256', secret).update(encodedPayload).digest('base64url');
}

export function createSessionToken(sessionPayload) {
  const { secret } = getAuthConfig();
  const encodedPayload = Buffer.from(JSON.stringify(sessionPayload)).toString('base64url');
  const sig = signPayload(encodedPayload, secret);
  return `${encodedPayload}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [encodedPayload, sig] = token.split('.');
  if (!encodedPayload || !sig) return null;

  const { secret } = getAuthConfig();
  const expected = signPayload(encodedPayload, secret);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    return JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

export function getSessionFromRequest(request) {
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function isAuthorizedRequest(request) {
  return Boolean(getSessionFromRequest(request));
}

export function authCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  };
}
