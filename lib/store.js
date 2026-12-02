const KEY = 'gti-dashboard-records-v1';
const COMPANIES_KEY = 'gti-dashboard-companies-v1';
const INSPECTORS_KEY = 'gti-dashboard-inspectors-v1';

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
  return out;
}

export function loadRecords() {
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
    // Persist migration once so old records gain sticker/reference fields.
    if (JSON.stringify(migrated) !== JSON.stringify(list)) {
      window.localStorage.setItem(KEY, JSON.stringify(migrated));
    }
    return migrated;
  } catch {
    return [SEED];
  }
}

export function saveRecords(list) {
  window.localStorage.setItem(KEY, JSON.stringify(list));
}

export function getRecord(id) {
  return loadRecords().find((r) => r.id === id) || null;
}

export function addRecord(data) {
  const list = loadRecords();
  const id = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36);
  const rec = migrate({ ...data, id, createdAt: new Date().toISOString() });
  saveRecords([rec, ...list]);
  return rec;
}

export function updateRecord(id, data) {
  const list = loadRecords();
  const idx = list.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  const rec = migrate({ ...list[idx], ...data, id });
  list[idx] = rec;
  saveRecords(list);
  return rec;
}

export function deleteRecord(id) {
  saveRecords(loadRecords().filter((r) => r.id !== id));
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
  window.localStorage.setItem(key, JSON.stringify(list));
}
function distinctFromRecords(field) {
  return [...new Set(loadRecords().map((r) => (r[field] || '').trim()).filter(Boolean))];
}
export function loadCompanies() {
  return [...new Set([...loadList(COMPANIES_KEY), ...distinctFromRecords('company')])].sort();
}
export function addCompany(name) {
  const clean = String(name || '').trim();
  if (!clean) return loadCompanies();
  const list = loadList(COMPANIES_KEY);
  if (!list.includes(clean)) { list.push(clean); saveList(COMPANIES_KEY, list); }
  return loadCompanies();
}
export function loadInspectors() {
  return [...new Set([...loadList(INSPECTORS_KEY), ...distinctFromRecords('examiner')])].sort();
}
export function addInspector(name) {
  const clean = String(name || '').trim();
  if (!clean) return loadInspectors();
  const list = loadList(INSPECTORS_KEY);
  if (!list.includes(clean)) { list.push(clean); saveList(INSPECTORS_KEY, list); }
  return loadInspectors();
}

export function verificationCode(rec) {
  return 'GTI-' + rec.certNo;
}

export function verificationUrl(rec) {
  // In the browser, point the QR at this app's own public verify page;
  // on the server fall back to the live GTI domain, which serves the same path.
  const base = typeof window !== 'undefined' && window.location && window.location.origin
    ? window.location.origin
    : 'https://gulftechnicalinspection.com';
  return base + '/verify/' + verificationCode(rec);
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
