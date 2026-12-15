import { NextResponse } from 'next/server';
import { CEO_COOKIE } from '../../../lib/auth';

// Sign out. The "Sign out" links in the dashboard point here with a plain
// GET, so GET keeps working exactly as before; the clearing cookie now
// carries the same flags as the session cookie. POST is accepted too.
function logout(req) {
  const res = NextResponse.redirect(new URL('/login', req.url));
  res.cookies.set(CEO_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return res;
}

export async function GET(req) {
  return logout(req);
}

export async function POST(req) {
  return logout(req);
}
