/* ------------------------------------------------------------------ */
/*  Decantbechi admin — login session                                   */
/*  A single shared admin password (ADMIN_PASSWORD) gates the panel.    */
/*  Sessions are a signed, httpOnly cookie — no database needed for it. */
/* ------------------------------------------------------------------ */
import crypto from 'crypto';

export const COOKIE_NAME = 'db_session';
const MAX_AGE = 60 * 60 * 24 * 30; /* 30 days */

function secret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || 'decantbechi-dev-secret';
}
export function adminPassword() {
  return process.env.ADMIN_PASSWORD || 'decant-admin';
}

function sign(value) {
  return crypto.createHmac('sha256', secret()).update(value).digest('hex');
}

export function createSessionToken() {
  const exp = Date.now() + MAX_AGE * 1000;
  const payload = `ok.${exp}`;
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token) {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [tag, expStr, sig] = parts;
  if (tag !== 'ok') return false;
  const payload = `${tag}.${expStr}`;
  const expected = sign(payload);
  if (expected.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return false;
  return Number(expStr) > Date.now();
}

export function sessionCookie(token) {
  const parts = [
    `${COOKIE_NAME}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${MAX_AGE}`,
  ];
  if (process.env.NODE_ENV === 'production') parts.push('Secure');
  return parts.join('; ');
}

export function clearSessionCookie() {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function isAuthed(request) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
