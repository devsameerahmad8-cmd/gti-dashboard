import { NextResponse } from 'next/server';

const PUBLIC_PATHS = ['/login', '/verify'];

function isPublic(pathname) {
  if (pathname === '/login' || pathname.startsWith('/login/')) return true;
  if (pathname.startsWith('/verify')) return true;
  if (pathname.startsWith('/api/login') || pathname.startsWith('/api/logout')) return true;
  if (pathname.startsWith('/_next/') || pathname === '/favicon.ico') return true;
  return false;
}

async function expectedToken() {
  const email = (process.env.DASHBOARD_EMAIL || '').trim().toLowerCase();
  const secret = process.env.DASHBOARD_PASSWORD || '';
  if (!email || !secret) return null;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(email));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function middleware(req) {
  const { pathname } = req.nextUrl;
  const res = NextResponse.next();
  res.headers.set('x-pathname', pathname);

  if (isPublic(pathname)) return res;

  const expected = await expectedToken();
  // Login not configured yet (no env vars): let the dashboard through so
  // setup is not locked out before the env vars are added in Vercel.
  if (!expected) return res;

  const token = req.cookies.get('gti_session')?.value;
  if (token && token === expected) return res;

  const url = req.nextUrl.clone();
  url.pathname = '/login';
  url.search = '';
  return NextResponse.redirect(url);
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
