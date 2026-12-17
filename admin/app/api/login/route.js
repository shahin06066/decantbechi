import { NextResponse } from 'next/server';
import { adminPassword, createSessionToken, sessionCookie } from '../../../lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const password = String(body.password || '');
  /* a small delay makes password guessing slower without needing rate-limit infra */
  await new Promise((r) => setTimeout(r, 300));
  if (password !== adminPassword()) {
    return NextResponse.json({ error: 'Incorrect password' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.headers.set('Set-Cookie', sessionCookie(createSessionToken()));
  return res;
}
