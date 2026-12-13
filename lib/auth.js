// Server-only auth helpers for the GTI dashboard (Node runtime — API routes
// only, never imported by client components).
//
// Two logins exist:
// - CEO: the env-var login (DASHBOARD_EMAIL / DASHBOARD_PASSWORD). Its
//   session cookie is the existing HMAC token, unchanged.
// - Employee: a login the CEO creates in Team & accounts. It lives in the
//   Firestore `employees` collection as a salted scrypt hash (never a plain
//   password). Its session cookie is `v2.<base64url(payload)>.<hmac>`,
//   signed with DASHBOARD_PASSWORD, so the edge proxy can verify it without
//   a database lookup. Payload: { role: 'employee', email, name, exp }.
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'crypto';

export const CEO_COOKIE = 'gti_session';
const SESSION_DAYS = 7;

function ceoEmail() {
  return (process.env.DASHBOARD_EMAIL || '').trim().toLowerCase();
}

function ceoSecret() {
  return process.env.DASHBOARD_PASSWORD || '';
}

export function ceoToken() {
  const email = ceoEmail();
  const secret = ceoSecret();
  if (!email || !secret) return null;
  return createHmac('sha256', secret).update(email).digest('hex');
}

export function verifyCeoCookie(value) {
  if (!value) return false;
  const expected = ceoToken();
  return !!expected && value === expected;
}

// Only this account may create (or manage) employee logins — Sameer's
// rule, 2026-12-10. The signed-in user must be the CEO signed in as
// info@gulftechnicalinspection.com. Any other signed-in account —
// including an employee login the admin created — is refused, even if
// it calls the API directly. Employees keep all their normal work
// (cards, certificates, their own records); only account creation is
// restricted.
export const ADMIN_EMAIL = 'info@gulftechnicalinspection.com';

export function verifyAdminCookie(value) {
  const session = verifySessionCookie(value);
  return !!session && session.role === 'ceo' && session.email === ADMIN_EMAIL;
}

export function signEmployeeToken({ email, name }) {
  const secret = ceoSecret();
  const payload = {
    role: 'employee',
    email: String(email || '').trim().toLowerCase(),
    name: String(name || '').trim(),
    exp: Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = createHmac('sha256', secret).update(body).digest('hex');
  return `v2.${body}.${sig}`;
}

// Returns { role: 'ceo' } | { role: 'employee', email, name } | null.
export function verifySessionCookie(value) {
  if (!value) return null;
  // The CEO login (info@gulftechnicalinspection.com) is Mehtab's account,
  // so its display name is Mehtab — the dashboard heading shows the
  // account's name, never the email (2026-12-13).
  if (verifyCeoCookie(value)) return { role: 'ceo', email: ceoEmail(), name: 'Mehtab' };
  if (!value.startsWith('v2.')) return null;
  const parts = value.split('.');
  if (parts.length !== 3) return null;
  const [, body, sig] = parts;
  const secret = ceoSecret();
  if (!secret) return null;
  const expected = createHmac('sha256', secret).update(body).digest('hex');
  try {
    const a = Buffer.from(sig, 'hex');
    const b = Buffer.from(expected, 'hex');
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  let payload = null;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!payload || payload.role !== 'employee' || !payload.email || !payload.name) return null;
  if (typeof payload.exp !== 'number' || payload.exp < Date.now()) return null;
  return { role: 'employee', email: String(payload.email).toLowerCase(), name: String(payload.name) };
}

export function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return { salt: salt.toString('hex'), hash: hash.toString('hex') };
}

export function verifyPassword(password, saltHex, hashHex) {
  try {
    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(hashHex, 'hex');
    const got = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
    return got.length === expected.length && timingSafeEqual(got, expected);
  } catch {
    return false;
  }
}
