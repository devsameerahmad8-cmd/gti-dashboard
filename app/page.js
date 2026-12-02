'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { loadRecords, fmtDate } from '../lib/store';

export default function Dashboard() {
  const [records, setRecords] = useState([]);
  useEffect(() => { loadRecords().then(setRecords); }, []);
  const cards = records.length;
  const certs = records.length;
  const inspectors = new Set(records.map((r) => r.examiner)).size;
  const companies = new Set(records.map((r) => r.company)).size;
  const byCity = {};
  records.forEach((r) => { byCity[r.city || 'Dammam'] = (byCity[r.city || 'Dammam'] || 0) + 1; });
  const recent = [...records].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 5);
  return (
    <div>
      <h1>Dashboard</h1>
      <p className="lead">Gulf Technical Inspection — cards and certificates, at a glance.</p>
      <div className="stats">
        <div className="stat"><b>{cards}</b><span>Cards Issued</span></div>
        <div className="stat"><b>{inspectors}</b><span>Inspectors</span></div>
        <div className="stat"><b>{companies}</b><span>Companies Registered</span></div>
        <div className="stat"><b>{certs}</b><span>Certificates Uploaded</span></div>
      </div>
      <div className="btn-row">
        <Link className="btn" href="/new">+ New Entry</Link>
        <Link className="btn ghost" href="/cards">View Cards</Link>
        <Link className="btn ghost" href="/certificates">View Certificates</Link>
      </div>
      <div className="grid2">
        <div className="panel">
          <h2>Cards by city</h2>
          {Object.keys(byCity).length === 0 && <p>No records yet.</p>}
          {Object.entries(byCity).map(([city, n]) => (
            <div className="row" key={city}><span>{city} Cards</span><strong>{n}</strong></div>
          ))}
          <div className="row"><span>Total</span><strong>{cards}</strong></div>
        </div>
        <div className="panel">
          <h2>Recent activity</h2>
          {recent.length === 0 && <p>No records yet.</p>}
          {recent.map((r) => (
            <div className="row" key={r.id}>
              <span><Link href={'/records/' + r.id}>{r.name}</Link> — {r.trade}</span>
              <span>{fmtDate(r.issueDate)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
