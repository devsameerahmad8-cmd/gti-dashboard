// Public certificate verification lookup — server-side.
//
// Same inputs and same result as before (bare certificate number,
// GTI- prefixed number, GR card number via referenceId, and the Equipment
// sticker number), but the browser no longer queries Firestore directly:
// this route returns ONLY the fields the result certificate displays.
// Iqama, employee number and sticker number are lookup keys only and are
// never in the response. Per-IP rate limit slows register-walking.
import { NextResponse } from 'next/server';
import { getDb, isAdminConfigError } from '../../../lib/server-db';
import { migrateRecord } from '../../../lib/record-schema';
import { clientIp, rateLimit } from '../../../lib/rate-limit';


// Exactly what VerificationCertificate renders — nothing more.
const DISPLAY_FIELDS = [
  'name', 'company', 'trade', 'certNo', 'issueDate',
  'expiryDate', 'examiner', 'examinerSignature',
  'recordType', 'photo',
  // Welder result fields.
  'awsStandard', 'testingWoNo', 'symbolId', 'weldingProcess', 'welderType',
  'wpsNo', 'pNo', 'diaThickness', 'rangeQualified', 'testPosition',
  'positionsQualified', 'electrodeClass', 'fNo', 'jointType', 'testMethod',
  'placeOfIssue',
];

function normalize(input) {
  // Accept GTI-IRC2000000 or IRC2000000, case-insensitive (as before).
  return String(input || '').trim().toUpperCase().replace(/^GTI-/, '');
}

export async function POST(req) {
  if (!rateLimit('verify:' + clientIp(req), 30, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: 'Too many lookups. Please wait a few minutes and try again.' },
      { status: 429 },
    );
  }
  let body = null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Send a certificate number.' }, { status: 400 });
  }
  const certKey = normalize(body && body.code).slice(0, 60);
  const stickerKey = String((body && body.sticker) || '').trim().toUpperCase().slice(0, 60);
  if (!certKey && !stickerKey) {
    return NextResponse.json({ record: null });
  }
  try {
    const col = getDb().collection('records');
    const queries = [];
    if (certKey) {
      queries.push(col.where('certNo', '==', certKey).limit(5).get());
      queries.push(col.where('certNo', '==', 'GTI-' + certKey).limit(5).get());
      queries.push(col.where('referenceId', '==', certKey).limit(5).get());
    }
    if (stickerKey) {
      queries.push(col.where('stickerNo', '==', stickerKey).limit(5).get());
    }
    const snaps = await Promise.all(queries);
    const byId = new Map();
    for (const snap of snaps) {
      for (const doc of snap.docs) {
        if (!byId.has(doc.id)) byId.set(doc.id, migrateRecord({ ...doc.data(), id: doc.id }));
      }
    }
    // Either field alone finds a record; if both are entered they must
    // match the SAME record (same rule as the old browser lookup).
    const matchesCert = (r) =>
      certKey
        ? normalize(r.certNo) === certKey ||
          String(r.referenceId || '').trim().toUpperCase() === certKey
        : true;
    const matchesSticker = (r) =>
      stickerKey ? String(r.stickerNo || '').trim().toUpperCase() === stickerKey : true;
    const found = [...byId.values()].find((r) => matchesCert(r) && matchesSticker(r)) || null;
    if (!found) return NextResponse.json({ record: null });
    const record = { id: found.id, certificatePdf: null };
    for (const field of DISPLAY_FIELDS) {
      record[field] = found[field] == null ? (field === 'photo' ? null : '') : found[field];
    }
    return NextResponse.json({ record });
  } catch (e) {
    if (isAdminConfigError(e)) {
      return NextResponse.json({ error: 'Verification is not connected yet.' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Lookup failed. Try again.' }, { status: 500 });
  }
}
