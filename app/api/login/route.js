import { NextResponse } from 'next/server';
import { createHmac } from 'crypto';

export async function POST(req) {
  try {
    const { email, password } = await req.json();
    const wantEmail = (process.env.DASHBOARD_EMAIL || '').trim().toLowerCase();
    const wantPass = process.env.DASHBOARD_PASSWORD || '';
    if (!wantEmail || !wantPass) {
      return NextResponse.json({ error: 'Dashboard login is not configured yet.' }, { status: 503 });
    }
    const ok =
      typeof email === 'string' &&
      typeof password === 'string' &&
      email.trim().toLowerCase() === wantEmail &&
      password === wantPass;
    if (!ok) {
      return NextResponse.json({ error: 'Wrong email or password. Try again.' }, { status: 401 });
    }
    const token = createHmac('sha256', wantPass).update(wantEmail).digest('hex');
    const res = NextResponse.json({ ok: true });
    res.cookies.set('gti_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 });
  }
}
