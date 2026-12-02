'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { loadRecords, fmtDate } from '../../lib/store';

export default function CompaniesPage() {
  const [records, setRecords] = useState([]);
  useEffect(() => setRecords(loadRecords()), []);
  const byCompany = {};
  records.forEach((r) => {
    const k = r.company || '—';
    byCompany[k] = byCompany[k] || [];
    byCompany[k].push(r);
  });
  const names = Object.keys(byCompany).sort();
  return (
    <div>
      <h1>Company</h1>
      <p className="lead">Companies named on saved records. {names.length} compan{names.length === 1 ? 'y' : 'ies'} so far.</p>
      {names.length === 0 && <p>No records yet.</p>}
      {names.map((name) => (
        <div className="panel" key={name} style={{ marginBottom: 16 }}>
          <h2>{name} — {byCompany[name].length} card{byCompany[name].length === 1 ? '' : 's'}</h2>
          {byCompany[name].map((r) => (
            <div className="row" key={r.id}>
              <span><Link href={'/records/' + r.id}>{r.name}</Link> — {r.trade}</span>
              <span>{r.certNo} · Expires {fmtDate(r.expiryDate)}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
