// Records (cards / certificates) — source of truth is the Firestore
// `records` collection when Firebase is configured, with browser localStorage
// only as a fallback when the NEXT_PUBLIC_FIREBASE_* env vars are not set.
// The public /verify page reads records without any login (rules allow it).
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
} from 'firebase/firestore';
import { db, firebaseConfigured, ensureAuth } from './firebase';
import { getSession, filterRecordsForSession, ownsRecord } from './session';

// Isolation: inside the dashboard, an employee sees only their own records
// (see lib/session.js). The CEO sees everything. The public
// /verify page does not use these functions for its reads — it reads a
// single record by verification code without any login — so verification
// keeps working for anyone who scans a QR.

const KEY = 'gti-dashboard-records-v1';
const COMPANIES_KEY = 'gti-dashboard-companies-v1';
const INSPECTORS_KEY = 'gti-dashboard-inspectors-v1';
const PDF_CACHE_PREFIX = 'gti-cert-pdf-';

export const SEED = {
  id: 'adil-ahmad-janat-gul',
  name: 'Adil Ahmad Janat Gul',
  iqama: '2566366080',
  employeeNo: 'NA',
  company: 'Energy Planet Trading Company',
  trade: 'Bulldozer Operator',
  certNo: 'IRC2633456',
  stickerNo: 'STK-2633456',
  referenceId: 'IRC2633456',
  issueDate: '2026-12-01',
  expiryDate: '2027-11-30',
  examiner: 'Mehtab Ur Rahman',
  city: 'Dammam',
  createdBy: '',
  modelLevel: '',
  photo: null,
  certificatePdf: null,
  createdAt: '2026-12-01T09:00:00.000Z',
};

function migrate(rec) {
  const out = { ...rec };
  if (!out.stickerNo) {
    const digits = String(out.certNo || '').replace(/\D/g, '');
    out.stickerNo = digits ? 'STK-' + digits : 'STK-000000';
  }
  if (!out.referenceId) out.referenceId = out.certNo || '';
  if (!('certificatePdf' in out)) out.certificatePdf = null;
  if (!out.employeeNo) out.employeeNo = 'NA';
  if (out.modelLevel == null) out.modelLevel = '';
  if (!('photo' in out)) out.photo = null;
  // Welder-only fields (separate welder form) — default to '' so older
  // operator records keep working unchanged.
  if (out.recordType == null) out.recordType = '';
  for (const k of ['awsStandard', 'testingWoNo', 'symbolId', 'weldingProcess', 'welderType', 'wpsNo', 'pNo', 'diaThickness', 'rangeQualified', 'testPosition', 'positionsQualified', 'electrodeClass', 'fNo', 'jointType', 'testMethod', 'placeOfIssue']) {
    if (out[k] == null) out[k] = '';
  }
  if (!out.status) out.status = 'Enabled';
  if (out.createdBy == null) out.createdBy = '';
  else out.createdBy = String(out.createdBy).trim();
  return out;
}

export function isWelder(rec) {
  return !!rec && (rec.recordType === 'welder' || /welder/i.test(rec.trade || ''));
}

function sortRecords(list) {
  return [...list].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

// --- Speed (2026-12-13): records cache + parallel fetch ---
// Every dashboard page used to download the whole `records` collection
// (including every photo as a base64 data URL) on every visit, and only
// after first waiting for the session request — that serial wait plus the
// re-download on every page is why the dashboard felt slow. Now the raw
// list is cached in memory for 60s (moving between pages reuses it), and
// the session request runs in parallel with the Firestore read. The cache
// holds the UNFILTERED list; employee filtering still runs on every
// return, so isolation is unchanged. Mutations clear the cache so a new,
// edited or deleted record shows at once.
let recordsCache = null;
let recordsCacheAt = 0;
let recordsInFlight = null;
// Fresh for 5 minutes; after 60s a background refresh runs while the
// cached list is returned at once, so page-to-page moves (and the Edit
// button) never wait on a full re-download of every photo/signature.
const RECORDS_CACHE_TTL_MS = 5 * 60 * 1000;
const RECORDS_REVALIDATE_MS = 60 * 1000;

function invalidateRecordsCache() {
  recordsCache = null;
  recordsCacheAt = 0;
  liteCache = null;
  liteCacheAt = 0;
}

function fetchAllRecordsRaw() {
  const age = Date.now() - recordsCacheAt;
  if (recordsCache && age < RECORDS_CACHE_TTL_MS) {
    if (age >= RECORDS_REVALIDATE_MS && !recordsInFlight) {
      // Stale-while-revalidate: refresh in the background, don't block.
      recordsInFlight = getDocs(collection(db, 'records'))
        .then((snap) => {
          recordsCache = sortRecords(snap.docs.map((d) => fromFirestore(d.id, d.data())));
          recordsCacheAt = Date.now();
        })
        .catch(() => {})
        .finally(() => { recordsInFlight = null; });
    }
    return Promise.resolve(recordsCache);
  }
  // One shared download even when several callers ask at the same time
  // (e.g. the entry form loading companies + inspectors together).
  if (!recordsInFlight) {
    recordsInFlight = getDocs(collection(db, 'records'))
      .then((snap) => {
        const list = sortRecords(snap.docs.map((d) => fromFirestore(d.id, d.data())));
        recordsCache = list;
        recordsCacheAt = Date.now();
        return list;
      })
      .finally(() => { recordsInFlight = null; });
  }
  return recordsInFlight;
}

// --- localStorage fallback (only when Firebase is not configured) ---
function loadLocalRecords() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) {
      window.localStorage.setItem(KEY, JSON.stringify([SEED]));
      return [SEED];
    }
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [SEED];
    const migrated = list.map(migrate);
    if (JSON.stringify(migrated) !== JSON.stringify(list)) {
      window.localStorage.setItem(KEY, JSON.stringify(migrated));
    }
    return migrated;
  } catch {
    return [SEED];
  }
}

function saveLocalRecords(list) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  }
}

// Firestore documents are limited to 1 MB, so a large uploaded certificate
// PDF (stored as a data URL) cannot live in the document. Keep only the file
// name in Firestore and the full data URL in this browser's localStorage, so
// the PDF still opens where it was uploaded.
function cachePdf(id, pdf) {
  if (typeof window === 'undefined') return;
  try {
    if (pdf && pdf.dataUrl) window.localStorage.setItem(PDF_CACHE_PREFIX + id, JSON.stringify(pdf));
    else window.localStorage.removeItem(PDF_CACHE_PREFIX + id);
  } catch { /* storage full — PDF name is still saved in Firestore */ }
}

function cachedPdf(id) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PDF_CACHE_PREFIX + id);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function toFirestore(rec) {
  const out = { ...rec };
  delete out.id;
  // Operator photos are downscaled in the entry form, but never let an
  // oversized photo data URL break the 1 MB Firestore document limit.
  if (out.photo && typeof out.photo === 'string' && out.photo.length > 700000) out.photo = null;
  const pdf = out.certificatePdf;
  if (pdf && pdf.dataUrl && pdf.dataUrl.length > 700000) {
    // Too big for a Firestore document — name only in Firestore.
    out.certificatePdf = { name: pdf.name, dataUrl: null };
    cachePdf(rec.id, pdf);
  } else if (pdf && pdf.dataUrl) {
    cachePdf(rec.id, pdf);
  }
  return out;
}

function fromFirestore(id, data) {
  const rec = migrate({ ...data, id });
  const cached = cachedPdf(id);
  if (cached) rec.certificatePdf = cached;
  else if (rec.certificatePdf && !rec.certificatePdf.dataUrl) {
    // PDF was uploaded from another browser — name is known, file is not here.
    rec.certificatePdf = { name: rec.certificatePdf.name, dataUrl: null };
  }
  return rec;
}

export async function loadRecords(opts) {
  // Public verification (QR scan) reads every record with no login — pass
  // { publicRead: true } so a dashboard session in the same browser can
  // never hide a card from its own verification page.
  const publicRead = !!(opts && opts.publicRead);
  if (!firebaseConfigured) {
    const session = publicRead ? null : await getSession();
    return publicRead ? loadLocalRecords() : filterRecordsForSession(loadLocalRecords(), session);
  }
  // Session request and Firestore read run in parallel (was serial), and
  // the raw list comes from the 60s cache when fresh.
  const [list, session] = await Promise.all([
    fetchAllRecordsRaw(),
    publicRead ? Promise.resolve(null) : getSession(),
  ]);
  if (list.length === 0) {
    // First run: seed the Adil test record into Firestore. Never for an
    // employee — a new employee starts from zero.
    if (session && session.role === 'employee') return [];
    await ensureAuth();
    await setDoc(doc(db, 'records', SEED.id), toFirestore(SEED));
    invalidateRecordsCache();
    return [SEED];
  }
  return publicRead ? list : filterRecordsForSession(list, session);
}

// --- Lite records for dashboard home (2026-12-15) ---
// Home only needs counts/names/dates, but loadRecords() downloads every
// record including base64 photo, examiner signature and certificate PDF —
// megabytes before anything renders. This fetches only the small fields
// home uses, via one Firestore REST runQuery with a field select.
// Pages that need photos (cards, edit, verification) keep loadRecords().
const LITE_FIELDS = ['name', 'iqama', 'employeeNo', 'trade', 'modelLevel', 'city', 'company', 'examiner', 'certNo', 'stickerNo', 'referenceId', 'issueDate', 'expiryDate', 'createdAt', 'createdBy', 'recordType', 'status', 'certificatePdf.name'];
let liteCache = null;
let liteCacheAt = 0;
let liteInFlight = null;

function restValue(v) {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return v.timestampValue;
  if ('mapValue' in v) {
    const out = {};
    for (const [k, val] of Object.entries(v.mapValue.fields || {})) out[k] = restValue(val);
    return out;
  }
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(restValue);
  return null;
}

async function fetchLiteRecordsRaw() {
  const age = Date.now() - liteCacheAt;
  if (liteCache && age < RECORDS_CACHE_TTL_MS) {
    if (age >= RECORDS_REVALIDATE_MS && !liteInFlight) {
      liteInFlight = fetchLiteRecordsRawFresh().catch(() => {}).finally(() => { liteInFlight = null; });
    }
    return liteCache;
  }
  if (!liteInFlight) {
    liteInFlight = fetchLiteRecordsRawFresh().finally(() => { liteInFlight = null; });
  }
  return liteInFlight;
}

async function fetchLiteRecordsRawFresh() {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const url = 'https://firestore.googleapis.com/v1/projects/' + projectId + '/databases/(default)/documents:runQuery?key=' + apiKey;
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        select: { fields: LITE_FIELDS.map((fieldPath) => ({ fieldPath })) },
        from: [{ collectionId: 'records' }],
      },
    }),
  });
  if (!r.ok) throw new Error('LITE_QUERY_FAILED_' + r.status);
  const rows = await r.json();
  const list = [];
  for (const row of rows) {
    if (!row.document) continue;
    const id = row.document.name.split('/').pop();
    const data = {};
    for (const [k, v] of Object.entries(row.document.fields || {})) data[k] = restValue(v);
    list.push(migrate({ ...data, id, photo: null, examinerSignature: '' }));
  }
  const sorted = sortRecords(list);
  liteCache = sorted;
  liteCacheAt = Date.now();
  return sorted;
}

export async function loadRecordsLite() {
  if (!firebaseConfigured) {
    const session = await getSession();
    return filterRecordsForSession(loadLocalRecords(), session);
  }
  try {
    const [list, session] = await Promise.all([fetchLiteRecordsRaw(), getSession()]);
    return filterRecordsForSession(list, session);
  } catch {
    // REST unavailable — fall back to the full load so home still works.
    return loadRecords();
  }
}

export function saveRecords(list) {
  // Legacy localStorage writer, kept for compatibility; Firestore is the
  // source of truth — use addRecord / updateRecord / deleteRecord instead.
  saveLocalRecords(list);
}

export async function getRecord(id, opts) {
  const fresh = !!(opts && opts.fresh);
  if (!firebaseConfigured) {
    const session = await getSession();
    const rec = loadLocalRecords().find((r) => r.id === id) || null;
    return rec && ownsRecord(rec, session) ? rec : null;
  }
  // Edit/view opens instantly from the records cache when the list was
  // already loaded; ownership is still checked against the session.
  if (!fresh && recordsCache && Date.now() - recordsCacheAt < RECORDS_CACHE_TTL_MS) {
    const session = await getSession();
    const rec = recordsCache.find((r) => r.id === id) || null;
    if (rec) return ownsRecord(rec, session) ? rec : null;
  }
  const [session, snap] = await Promise.all([getSession(), getDoc(doc(db, 'records', id))]);
  if (!snap.exists()) return null;
  const rec = fromFirestore(snap.id, snap.data());
  return ownsRecord(rec, session) ? rec : null;
}

export async function addRecord(data) {
  // An employee's new card is always stamped with their own login name —
  // whatever the form sent is ignored — so it shows under them in the
  // CEO dashboard and never under anyone else.
  const session = await getSession();
  if (session && session.role === 'employee') {
    data = { ...data, createdBy: session.name };
  }
  const id = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36);
  const rec = migrate({ ...data, id, createdAt: new Date().toISOString() });
  if (!firebaseConfigured) {
    saveLocalRecords([rec, ...loadLocalRecords()]);
    invalidateRecordsCache();
    return rec;
  }
  await ensureAuth();
  await setDoc(doc(db, 'records', id), toFirestore(rec));
  invalidateRecordsCache();
  return rec;
}

export async function updateRecord(id, data) {
  // An employee can only edit their own records, and can never move a
  // record to someone else by changing "Created by".
  const session = await getSession();
  if (session && session.role === 'employee') {
    const { createdBy, ...rest } = data || {};
    data = rest;
  }
  if (!firebaseConfigured) {
    const list = loadLocalRecords();
    const idx = list.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    if (!ownsRecord(list[idx], session)) return null;
    const rec = migrate({ ...list[idx], ...data, id });
    list[idx] = rec;
    saveLocalRecords(list);
    invalidateRecordsCache();
    return rec;
  }
  const current = await getRecord(id, { fresh: true });
  if (!current) return null;
  const rec = migrate({ ...current, ...data, id });
  if ('certificatePdf' in data) cachePdf(id, data.certificatePdf);
  await ensureAuth();
  await setDoc(doc(db, 'records', id), toFirestore(rec), { merge: true });
  invalidateRecordsCache();
  return rec;
}

export async function deleteRecord(id) {
  // Ownership is checked through getRecord: an employee cannot delete a
  // record they cannot see.
  const current = await getRecord(id, { fresh: true });
  if (!current) return;
  if (!firebaseConfigured) {
    saveLocalRecords(loadLocalRecords().filter((r) => r.id !== id));
    invalidateRecordsCache();
    return;
  }
  await ensureAuth();
  await deleteDoc(doc(db, 'records', id));
  cachePdf(id, null);
  invalidateRecordsCache();
}

// --- Companies / Inspectors (named lists, plus names found on records) ---
function loadList(key) {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch { return []; }
}
function saveList(key, list) {
  if (typeof window !== 'undefined') window.localStorage.setItem(key, JSON.stringify(list));
}
async function distinctFromRecords(field) {
  const records = await loadRecordsLite();
  return [...new Set(records.map((r) => (r[field] || '').trim()).filter(Boolean))];
}
export async function loadCompanies() {
  return [...new Set([...loadList(COMPANIES_KEY), ...(await distinctFromRecords('company'))])].sort();
}
export async function addCompany(name) {
  const clean = String(name || '').trim();
  if (!clean) return loadCompanies();
  const list = loadList(COMPANIES_KEY);
  if (!list.includes(clean)) { list.push(clean); saveList(COMPANIES_KEY, list); }
  return loadCompanies();
}
const HIDDEN_INSPECTORS_KEY = 'gti-hidden-inspectors-v1';
export async function loadInspectors() {
  const hidden = loadList(HIDDEN_INSPECTORS_KEY).map((n) => n.toLowerCase());
  const all = [...new Set([...loadList(INSPECTORS_KEY), ...(await distinctFromRecords('examiner'))])];
  return all.filter((n) => !hidden.includes(n.trim().toLowerCase())).sort();
}
// Delete an inspector from the dropdown (Sameer, 2026-12-14): removes
// him from the saved list and hides him even if old records carry his
// name. Records themselves are not touched.
export async function deleteInspector(name) {
  const clean = String(name || '').trim();
  if (!clean) return loadInspectors();
  saveList(INSPECTORS_KEY, loadList(INSPECTORS_KEY).filter((n) => n.toLowerCase() !== clean.toLowerCase()));
  const hidden = loadList(HIDDEN_INSPECTORS_KEY);
  if (!hidden.some((n) => n.toLowerCase() === clean.toLowerCase())) {
    hidden.push(clean);
    saveList(HIDDEN_INSPECTORS_KEY, hidden);
  }
  return loadInspectors();
}
export async function addInspector(name) {
  const clean = String(name || '').trim();
  if (!clean) return loadInspectors();
  saveList(HIDDEN_INSPECTORS_KEY, loadList(HIDDEN_INSPECTORS_KEY).filter((n) => n.toLowerCase() !== clean.toLowerCase()));
  const list = loadList(INSPECTORS_KEY);
  if (!list.includes(clean)) { list.push(clean); saveList(INSPECTORS_KEY, list); }
  return loadInspectors();
}

// Inspector signatures (Sameer, 2026-12-14): upload a new inspector's
// signature once in the entry form; it is remembered on this device
// per inspector name and saved on each record as examinerSignature,
// so the card, certificate and verification result show it.
const INSPECTOR_SIGS_KEY = 'gti-inspector-signatures-v1';
function loadInspectorSigs() {
  try {
    if (typeof window === 'undefined') return {};
    return JSON.parse(window.localStorage.getItem(INSPECTOR_SIGS_KEY) || '{}') || {};
  } catch { return {}; }
}
export function loadInspectorSignature(name) {
  const key = String(name || '').trim().toLowerCase();
  return loadInspectorSigs()[key] || '';
}
export function saveInspectorSignature(name, dataUrl) {
  const key = String(name || '').trim().toLowerCase();
  if (!key || typeof window === 'undefined') return;
  const sigs = loadInspectorSigs();
  if (dataUrl) sigs[key] = dataUrl; else delete sigs[key];
  try { window.localStorage.setItem(INSPECTOR_SIGS_KEY, JSON.stringify(sigs)); } catch { /* storage full — record still carries it */ }
}

// Turn an uploaded signature photo into a clean transparent PNG:
// white paper background removed, empty borders trimmed, max 600px
// wide so the data URL stays small in the Firestore record.
export function processSignatureImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('image'));
      img.onload = () => {
        const scale = Math.min(1, 600 / img.width);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h);
        const px = data.data;
        // Adaptive levels: a phone photo of paper is grey, not white,
        // so measure the paper (bright) and ink (dark) levels first.
        const lums = [];
        for (let i = 0; i < px.length; i += 16) lums.push((px[i] + px[i + 1] + px[i + 2]) / 3);
        lums.sort((a, b) => a - b);
        const inkLevel = lums[Math.floor(lums.length * 0.02)] || 0;
        const paperLevel = lums[Math.floor(lums.length * 0.9)] || 255;
        const range = Math.max(40, paperLevel - inkLevel);
        let minX = w, minY = h, maxX = -1, maxY = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const lum = (px[i] + px[i + 1] + px[i + 2]) / 3;
            const a = Math.max(0, Math.min(1, (paperLevel - 12 - lum) / (range * 0.75)));
            px[i] = 16; px[i + 1] = 24; px[i + 2] = 48;
            px[i + 3] = Math.round(a * 255);
            if (a > 0.08) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        ctx.putImageData(data, 0, 0);
        if (maxX < 0) { resolve(canvas.toDataURL('image/png')); return; }
        const pad = 4;
        const tx = Math.max(0, minX - pad), ty = Math.max(0, minY - pad);
        const tw = Math.min(w, maxX + pad + 1) - tx, th = Math.min(h, maxY + pad + 1) - ty;
        const out = document.createElement('canvas');
        out.width = tw; out.height = th;
        out.getContext('2d').drawImage(canvas, tx, ty, tw, th, 0, 0, tw, th);
        resolve(out.toDataURL('image/png'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function verificationCode(rec) {
  return 'GTI-' + rec.certNo;
}

export function verificationUrl(rec) {
  // QR codes and verification links point to the plain verification page
  // only: https://gulftechnicalinspection.com/verification
  // No code or type is included, so scanning a QR just opens the page
  // and the person enters the certificate/sticker number themselves.
  void rec;
  return 'https://gulftechnicalinspection.com/verification';
}

export function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso + (iso.length === 10 ? 'T00:00:00' : ''));
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function isExpired(rec) {
  return rec.expiryDate ? new Date(rec.expiryDate) < new Date() : false;
}

export function hasCertificate(rec) {
  // A certificate counts as uploaded when the record carries a certificate
  // file (name, or a data URL saved on this browser).
  return !!rec && !!rec.certificatePdf && !!(rec.certificatePdf.name || rec.certificatePdf.dataUrl);
}
