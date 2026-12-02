const KEY = 'gti-dashboard-records-v1';

export const SEED = {
  id: 'adil-ahmad-janat-gul',
  name: 'Adil Ahmad Janat Gul',
  iqama: '2566366080',
  employeeNo: 'NA',
  company: 'Energy Planet Trading Company',
  trade: 'Bulldozer Operator',
  certNo: 'IRC2633456',
  issueDate: '2026-12-01',
  expiryDate: '2027-11-30',
  examiner: 'Mehtab Ur Rahman',
  city: 'Dammam',
  createdAt: '2026-12-01T09:00:00.000Z',
};

export function loadRecords() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) {
      window.localStorage.setItem(KEY, JSON.stringify([SEED]));
      return [SEED];
    }
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [SEED];
  } catch {
    return [SEED];
  }
}

export function saveRecords(list) {
  window.localStorage.setItem(KEY, JSON.stringify(list));
}

export function addRecord(data) {
  const list = loadRecords();
  const id = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36);
  const rec = { ...data, id, createdAt: new Date().toISOString() };
  saveRecords([rec, ...list]);
  return rec;
}

export function verificationCode(rec) {
  return 'GTI-' + rec.certNo;
}

export function verificationUrl(rec) {
  return 'https://gulftechnicalinspection.com/verify/' + verificationCode(rec);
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
