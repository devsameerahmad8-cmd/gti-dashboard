import { NextResponse } from 'next/server';

const PUBLIC_PATHS = ['/login', '/verify'];

function isPublic(pathname) {
  if (pathname === '/login' || pathname.startsWith('/login/')) return true;
  if (pathname.startsWith('/verify')) return true;
  // Card/logo images used by the public verification result — the
  // result page is public, so its images must load without signing in.
  if (pathname.startsWith('/card-logos')) return true;
  // PWA install files — the browser fetches these without signing in,
  // so they must load for the dashboard to install as a phone app.
  if (pathname === '/manifest.json' || pathname === '/sw.js' || pathname.startsWith('/icons/')) return true;
  if (pathname.startsWith('/api/login') || pathname.startsWith('/api/logout')) return true;
  // Public certificate verification lookup (server-side, rate-limited).
  if (pathname === '/api/verify') return true;
  if (pathname.startsWith('/_next/') || pathname === '/favicon.ico') return true;
  return false;
}

function loginConfigured() {
  return !!(
    (process.env.DASHBOARD_EMAIL || '').trim() &&
    (process.env.DASHBOARD_PASSWORD || '')
  );
}

function b64urlToString(s) {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(padded);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

// Session token: `v3.<base64url(payload)>.<hmac>` for both CEO and
// employee (see lib/auth.js). Verified here so dashboard pages can refuse
// signed-out visitors and CEO pages can refuse employees without a
// database lookup. Employee active/deleted revocation is enforced by
// the API routes on every data call.
async function verifySessionToken(token) {
  if (!token.startsWith('v3.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, body, sigHex] = parts;
  const secret = process.env.SESSION_SECRET || process.env.DASHBOARD_PASSWORD || '';
  if (!secret) return null;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('v3.' + body));
  const expectHex = Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('');
  if (sigHex.length !== expectHex.length) return null;
  let diff = 0;
  for (let i = 0; i < sigHex.length; i++) {
    diff |= sigHex.charCodeAt(i) ^ expectHex.charCodeAt(i);
  }
  if (diff !== 0) return null;
  let payload = null;
  try {
    payload = JSON.parse(b64urlToString(body));
  } catch {
    return null;
  }
  if (!payload || (payload.role !== 'ceo' && payload.role !== 'employee')) return null;
  if (!payload.email || !payload.name) return null;
  if (typeof payload.exp !== 'number' || payload.exp < Date.now()) return null;
  if (payload.role === 'ceo') {
    const ceoEmail = (process.env.DASHBOARD_EMAIL || '').trim().toLowerCase();
    if (!ceoEmail || String(payload.email).toLowerCase() !== ceoEmail) return null;
  }
  return payload;
}

export async function middleware(req) {
  const { pathname } = req.nextUrl;
  const res = NextResponse.next();
  res.headers.set('x-pathname', pathname);

  if (isPublic(pathname)) return res;

  // Login not configured yet (no env vars): fail closed — send visitors
  // to the login page instead of letting an unprotected dashboard
  // through. The login API answers 503 until DASHBOARD_EMAIL /
  // DASHBOARD_PASSWORD are set on the Vercel project.
  if (!loginConfigured()) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.search = '';
    return NextResponse.redirect(url);
  }

  const token = req.cookies.get('gti_session')?.value;
  const session = token ? await verifySessionToken(token) : null;
  const isCeo = !!session && session.role === 'ceo';
  if (!session) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.search = '';
    return NextResponse.redirect(url);
  }
  // The CEO dashboard is CEO-only: an employee who opens its URL goes to
  // the employee dashboard instead. There is no link to it anywhere in
  // the employee dashboard.
  if (pathname.startsWith('/ceo') && !isCeo) {
    const url = req.nextUrl.clone();
    url.pathname = '/';
    url.search = '';
    return NextResponse.redirect(url);
  }
  return res;
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
