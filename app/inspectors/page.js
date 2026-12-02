'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { loadRecords, fmtDate } from '../../lib/store';

export default function InspectorsPage() {
  const [records, setRecords] = useState([]);
  useEffect(() => setRecords(loadRecords()), []);
  const byExaminer = {};
  records.forEach((r) => {
    const k = r.examiner || '—';
    byExaminer[k] = byExaminer[k] || [];
    byExaminer[k].push(r);
  });
  const names = Object.keys(byExaminer).sort();
  return (
    <div>
      <h1>Inspectors</h1>
      <p className="lead">Inspectors are the examiners named on saved records. {names.length} inspector{names.length === 1 ? '' : 's'} so far.</p>
      {names.length === 0 && <p>No records yet.</p>}
      {names.map((name) => (
        <div className="panel" key={name} style={{ marginBottom: 16 }}>
          <h2>{name} — {byExaminer[name].length} card{byExaminer[name].length === 1 ? '' : 's'}</h2>
          {byExaminer[name].map((r) => (
            <div className="row" key={r.id}>
              <span><Link href={'/records/' + r.id}>{r.name}</Link> — {r.trade}</span>
              <span>{r.company} · Expires {fmtDate(r.expiryDate)}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
