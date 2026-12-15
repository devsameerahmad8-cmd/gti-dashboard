// Records (cards / certificates) — the browser talks only to the GTI
// server API (/api/records), which checks the session and
// filters by ownership before touching Firestore with the Admin SDK.
// The browser never talks to Firestore directly and holds no Firebase
// credentials. Public verification uses /api/verify instead.
//
// Speed behaviour is unchanged: list responses are cached in memory for
// 5 minutes with a background refresh after 60s, so moving between
// dashboard pages (and the Edit button) stays instant. Mutations clear
// the cache so a new, edited or deleted record shows at once.

const KEY = 'gti-dashboard-records-v1';
const COMPANIES_KEY = 'gti-dashboard-companies-v1';
const INSPECTORS_KEY = 'gti-dashboard-inspectors-v1';
const PDF_CACHE_PREFIX = 'gti-cert-pdf-';

// Demo record with clearly fake values only (audit F12: no real person's
// Iqama or certificate number in shipped code). Nothing auto-seeds this
// into the database any more; it is kept only as a shape reference.
export const SEED = {
  id: 'ahmed-ali',
  name: 'Ahmed Ali',
  iqama: '2000000000',
  employeeNo: 'NA',
  company: 'Example Company',
  trade: 'Bulldozer Operator',
  certNo: 'IRC2000000',
  stickerNo: 'STK-2000000',
  referenceId: 'IRC2000000',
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
    out.stickerNo = digits ? 'STK-' + digits : 'STK-2000000';
  }
  if (!out.referenceId) out.referenceId = out.certNo || '';
  if (!('certificatePdf' in out)) out.certificatePdf = null;
  if (!out.employeeNo) out.employeeNo = 'NA';
  if (out.modelLevel == null) out.modelLevel = '';
  if (!('photo' in out)) out.photo = null;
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

async function api(path, options) {
  const r = await fetch(path, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const j = await r.json().catch(() => null);
  if (!r.ok) {
    const e = new Error((j && j.error) || 'Request failed (' + r.status + ')');
    e.status = r.status;
    throw e;
  }
  return j;
}

// Firestore documents are limited to 1 MB, so a large uploaded certificate
// PDF (stored as a data URL) cannot live in the document. Keep only the
// file name on the server and the full data URL in this browser's
// localStorage, so the PDF still opens where it was uploaded (unchanged).
function cachePdf(id, pdf) {
  if (typeof window === 'undefined' || !id) return;
  try {
    if (pdf && pdf.dataUrl) window.localStorage.setItem(PDF_CACHE_PREFIX + id, JSON.stringify(pdf));
    else window.localStorage.removeItem(PDF_CACHE_PREFIX + id);
  } catch { /* storage full — PDF name is still saved on the server */ }
}

function cachedPdf(id) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PDF_CACHE_PREFIX + id);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function withCachedPdf(rec) {
  const out = migrate(rec);
  const cached = cachedPdf(out.id);
  if (cached) out.certificatePdf = cached;
  else if (out.certificatePdf && !out.certificatePdf.dataUrl) {
    out.certificatePdf = { name: out.certificatePdf.name, dataUrl: null };
  }
  return out;
}

// Prepare a create/update payload: an oversized PDF data URL stays in
// this browser only (name goes to the server), exactly as before.
function preparePayload(data) {
  const out = { ...data };
  delete out.id;
  delete out.createdAt;
  const pdf = out.certificatePdf;
  if (pdf && pdf.dataUrl && pdf.dataUrl.length > 700000) {
    out.certificatePdf = { name: pdf.name, dataUrl: null };
  }
  return out;
}

let fullCache = null;
let fullCacheAt = 0;
let fullInFlight = null;
let liteCache = null;
let liteCacheAt = 0;
let liteInFlight = null;
const CACHE_TTL_MS = 5 * 60 * 1000;
const REVALIDATE_MS = 60 * 1000;

function invalidateRecordsCache() {
  fullCache = null;
  fullCacheAt = 0;
  liteCache = null;
  liteCacheAt = 0;
}

function cachedList(kind, fetcher) {
  const cache = kind === 'lite' ? liteCache : fullCache;
  const at = kind === 'lite' ? liteCacheAt : fullCacheAt;
  const inFlight = kind === 'lite' ? liteInFlight : fullInFlight;
  const age = Date.now() - at;
  if (cache && age < CACHE_TTL_MS) {
    if (age >= REVALIDATE_MS && !inFlight) {
      const p = fetcher()
        .then((list) => {
          if (kind === 'lite') { liteCache = list; liteCacheAt = Date.now(); }
          else { fullCache = list; fullCacheAt = Date.now(); }
        })
        .catch(() => {})
        .finally(() => {
          if (kind === 'lite') liteInFlight = null; else fullInFlight = null;
        });
      if (kind === 'lite') liteInFlight = p; else fullInFlight = p;
    }
    return Promise.resolve(cache);
  }
  if (!inFlight) {
    const p = fetcher()
      .then((list) => {
        if (kind === 'lite') { liteCache = list; liteCacheAt = Date.now(); }
        else { fullCache = list; fullCacheAt = Date.now(); }
        return list;
      })
      .finally(() => {
        if (kind === 'lite') liteInFlight = null; else fullInFlight = null;
      });
    if (kind === 'lite') liteInFlight = p; else fullInFlight = p;
    return p;
  }
  return inFlight;
}

export async function loadRecords() {
  return cachedList('full', async () => {
    const j = await api('/api/records');
    return (j.records || []).map(withCachedPdf);
  });
}

// Lite records for list/stats pages: small fields only, no photos/PDFs.
export async function loadRecordsLite() {
  try {
    return await cachedList('lite', async () => {
      const j = await api('/api/records?lite=1');
      return (j.records || []).map((r) => migrate(r));
    });
  } catch {
    return loadRecords();
  }
}

export function saveRecords(list) {
  // Legacy localStorage writer, kept for compatibility; the server API is
  // the source of truth — use addRecord / updateRecord / deleteRecord.
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  }
}

export async function getRecord(id, opts) {
  const fresh = !!(opts && opts.fresh);
  if (!fresh && fullCache && Date.now() - fullCacheAt < CACHE_TTL_MS) {
    const rec = fullCache.find((r) => r.id === id) || null;
    if (rec) return rec;
  }
  try {
    const j = await api('/api/records/' + encodeURIComponent(id));
    return j.record ? withCachedPdf(j.record) : null;
  } catch (e) {
    if (e && e.status === 404) return null;
    throw e;
  }
}

export async function addRecord(data) {
  const j = await api('/api/records', {
    method: 'POST',
    body: JSON.stringify(preparePayload(data)),
  });
  const rec = withCachedPdf(j.record);
  if (data && data.certificatePdf) cachePdf(rec.id, data.certificatePdf);
  invalidateRecordsCache();
  return rec;
}

export async function updateRecord(id, data) {
  try {
    const j = await api('/api/records/' + encodeURIComponent(id), {
      method: 'PATCH',
      body: JSON.stringify(preparePayload(data)),
    });
    if (data && 'certificatePdf' in data) cachePdf(id, data.certificatePdf);
    invalidateRecordsCache();
    return withCachedPdf(j.record);
  } catch (e) {
    if (e && e.status === 404) return null;
    throw e;
  }
}

export async function deleteRecord(id) {
  try {
    await api('/api/records/' + encodeURIComponent(id), { method: 'DELETE' });
  } catch (e) {
    if (!e || e.status !== 404) throw e;
  }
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
// wide so the data URL stays small in the record.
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
