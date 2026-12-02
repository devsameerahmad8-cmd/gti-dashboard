'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { loadRecords, fmtDate, isExpired } from '../lib/store';
import { loadTodos } from '../lib/todos';

const DAY = 24 * 60 * 60 * 1000;

function daysToExpiry(rec) {
  if (!rec.expiryDate) return null;
  return Math.ceil((new Date(rec.expiryDate).getTime() - Date.now()) / DAY);
}

function statusOf(rec) {
  if (isExpired(rec)) return 'Expired';
  const d = daysToExpiry(rec);
  if (d !== null && d <= 30) return 'Expiring soon';
  return 'Valid';
}

function topCounts(list, field, n) {
  const counts = {};
  list.forEach((r) => {
    const k = (r[field] || '—').trim() || '—';
    counts[k] = (counts[k] || 0) + 1;
  });
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n);
}

function MiniBars({ items, total }) {
  if (!items.length) return <p className="stat-note">No data yet.</p>;
  const max = Math.max(...items.map(([, n]) => n), 1);
  return (
    <div className="mini-bars">
      {items.map(([label, n], i) => (
        <div className="mini-bar-row" key={label}>
          <span className="mini-bar-label">{label}</span>
          <span className="mini-bar-track">
            <span className={i === 0 ? 'mini-bar-fill sand' : 'mini-bar-fill'} style={{ width: Math.max(6, (n / max) * 100) + '%' }} />
          </span>
          <strong>{n}</strong>
        </div>
      ))}
      {total > 0 && <div className="mini-bar-total">Total {total}</div>}
    </div>
  );
}

export default function Dashboard() {
  const [records, setRecords] = useState(null);
  const [todos, setTodos] = useState([]);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    Promise.all([loadRecords(), loadTodos().catch(() => [])])
      .then(([recs, tds]) => { setRecords(recs || []); setTodos(tds || []); })
      .catch(() => { setRecords([]); setLoadError(true); });
  }, []);

  if (records === null) {
    return (
      <div>
        <h1>Welcome Back</h1>
        <p className="lead">Gulf Technical Inspection — cards and certificates, at a glance.</p>
        <p>Loading your dashboard…</p>
      </div>
    );
  }

  const total = records.length;
  const expired = records.filter(isExpired);
  const expiringSoon = records.filter((r) => !isExpired(r) && daysToExpiry(r) !== null && daysToExpiry(r) <= 30);
  const valid = total - expired.length;
  const validPct = total ? Math.round((valid / total) * 100) : 0;

  const inspectors = [...new Set(records.map((r) => (r.examiner || '').trim()).filter(Boolean))];
  const companies = [...new Set(records.map((r) => (r.company || '').trim()).filter(Boolean))];
  const hasCertificatePdf = records.some((r) => r.certificatePdf && (r.certificatePdf.name || r.certificatePdf.dataUrl));

  const checklist = [
    { label: 'Create your first card', done: total > 0, href: '/cards' },
    { label: 'Add an inspector', done: inspectors.length > 0, href: '/inspectors' },
    { label: 'Add a company', done: companies.length > 0, href: '/companies' },
    { label: 'Upload a certificate', done: hasCertificatePdf, href: '/certificates' },
  ];
  const doneSteps = checklist.filter((c) => c.done).length;
  const setupPct = Math.round((doneSteps / checklist.length) * 100);

  const byCity = topCounts(records, 'city', 5);
  const byTrade = topCounts(records, 'trade', 5);
  const byExaminer = topCounts(records, 'examiner', 5);
  const byCompany = topCounts(records, 'company', 5);
  const topCity = byCity[0];
  const topTrade = byTrade[0];
  const topExaminer = byExaminer[0];
  const topCompany = byCompany[0];

  const soonest = [...expiringSoon].sort((a, b) => (a.expiryDate || '').localeCompare(b.expiryDate || '')).slice(0, 5);
  const recent = [...records].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 5);
  const openTodos = todos.filter((t) => !t.done).length;

  // Semicircle gauge: arc length for r=70 is pi*70 ≈ 219.9
  const arcLen = Math.PI * 70;
  const gaugeFill = (validPct / 100) * arcLen;

  return (
    <div>
      <div className="dash-head">
        <div>
          <h1>Welcome Back</h1>
          <p className="lead">Gulf Technical Inspection — cards and certificates, at a glance.</p>
        </div>
        <div className="btn-row dash-actions">
          <Link className="btn" href="/new">+ New Entry</Link>
          <Link className="btn ghost" href="/cards">View Cards</Link>
          <Link className="btn ghost" href="/certificates">View Certificates</Link>
          <Link className="btn ghost todo-btn" href="/todos"><span className="nav-todo-check">✓</span> Todo List {openTodos > 0 && <span className="todo-badge">{openTodos} open</span>}</Link>
        </div>
      </div>
      {loadError && <p className="login-error" style={{ marginBottom: 16 }}>Could not reach the saved data — showing an empty dashboard. Check your connection and refresh.</p>}

      <div className="grid2 dash-top">
        <div className="panel">
          <h2>Getting Started</h2>
          <p className="panel-note">Finish the setup below to get the most from your dashboard.</p>
          <div className="progress-track"><span className="progress-fill" style={{ width: setupPct + '%' }} /></div>
          <p className="panel-note"><strong>{setupPct}%</strong> complete — {doneSteps} of {checklist.length} steps done.</p>
          <ul className="check-list">
            {checklist.map((c) => (
              <li key={c.label} className={c.done ? 'done' : ''}>
                <span className="check-mark">{c.done ? '✓' : '○'}</span>
                <Link href={c.href}>{c.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel">
          <h2>Certificates Valid</h2>
          <div className="gauge-wrap">
            <svg className="gauge" viewBox="0 0 180 100" width="180" height="100" aria-label={validPct + '% of certificates valid'}>
              <path d="M 20 95 A 70 70 0 0 1 160 95" fill="none" stroke="#e4e8ee" strokeWidth="16" strokeLinecap="round" />
              <path d="M 20 95 A 70 70 0 0 1 160 95" fill="none" stroke="#c6a15b" strokeWidth="16" strokeLinecap="round" strokeDasharray={gaugeFill + ' ' + arcLen} />
            </svg>
            <div className="gauge-centre"><b>{validPct}%</b><span>valid</span></div>
          </div>
          <div className="gauge-legend">
            <div><b>{valid}</b><span>Valid</span></div>
            <div><b>{expiringSoon.length}</b><span>Expiring in 30 days</span></div>
            <div><b>{expired.length}</b><span>Expired</span></div>
          </div>
        </div>
      </div>

      <div className="stats dash-stats">
        <div className="stat">
          <b>{total}</b><span>Cards Issued</span>
          <MiniBars items={byCity} total={total} />
          <p className="stat-note">{topCity ? `${topCity[0]} — ${topCity[1]} of ${total} total` : 'No cards yet.'}</p>
        </div>
        <div className="stat">
          <b>{total}</b><span>Certificates</span>
          <MiniBars items={byTrade} total={total} />
          <p className="stat-note">{topTrade ? `${topTrade[0]} — ${topTrade[1]} of ${total} total` : 'No certificates yet.'}</p>
        </div>
        <div className="stat">
          <b>{inspectors.length}</b><span>Inspectors</span>
          <MiniBars items={byExaminer} total={total} />
          <p className="stat-note">{topExaminer ? `${topExaminer[0]} — ${topExaminer[1]} card${topExaminer[1] === 1 ? '' : 's'}` : 'No inspectors yet.'}</p>
        </div>
        <div className="stat">
          <b>{companies.length}</b><span>Companies</span>
          <MiniBars items={byCompany} total={total} />
          <p className="stat-note">{topCompany ? `${topCompany[0]} — ${topCompany[1]} card${topCompany[1] === 1 ? '' : 's'}` : 'No companies yet.'}</p>
        </div>
      </div>

      <div className="grid2">
        <div className="panel">
          <h2>Expiring in next 30 days</h2>
          <p className="panel-note"><strong>{expiringSoon.length}</strong> of {total} card{total === 1 ? '' : 's'} expire soon.</p>
          <div className="expiry-bar">
            <span className="expiry-bar-fill" style={{ width: total ? (expiringSoon.length / total) * 100 + '%' : '0%' }} />
          </div>
          <p className="panel-note">Expiring soon vs {valid} still valid.</p>
          {soonest.length === 0 && <p>Nothing expires in the next 30 days.</p>}
          {soonest.map((r) => (
            <div className="row" key={r.id}>
              <span><Link href={'/records/' + r.id}>{r.name}</Link> — {r.trade}</span>
              <span>{fmtDate(r.expiryDate)} ({daysToExpiry(r)} days)</span>
            </div>
          ))}
          <p className="panel-note"><Link href="/expired">See all expired inspections →</Link></p>
        </div>
        <div className="panel">
          <h2>Todo List</h2>
          <p className="panel-note">
            {openTodos === 0
              ? 'No open todos — everything is done.'
              : `${openTodos} open todo${openTodos === 1 ? '' : 's'} waiting.`}
          </p>
          {todos.filter((t) => !t.done).slice(0, 4).map((t) => (
            <div className="row" key={t.id}>
              <span>{t.title}</span>
              <span>{t.dueDate ? fmtDate(t.dueDate) : 'No due date'}</span>
            </div>
          ))}
          <p className="panel-note"><Link href="/todos">Open Todo List →</Link></p>
        </div>
      </div>

      <div className="panel dash-recent">
        <h2>Recent activity</h2>
        {recent.length === 0 && <p>No records yet. <Link href="/new">Add your first entry →</Link></p>}
        {recent.length > 0 && (
          <table className="list">
            <thead>
              <tr><th>Name</th><th>Trade</th><th>City</th><th>Issue date</th><th>Status</th></tr>
            </thead>
            <tbody>
              {recent.map((r) => {
                const s = statusOf(r);
                return (
                  <tr key={r.id}>
                    <td><Link href={'/records/' + r.id}>{r.name}</Link></td>
                    <td>{r.trade}</td>
                    <td>{r.city}</td>
                    <td>{fmtDate(r.issueDate)}</td>
                    <td><span className={'pill ' + (s === 'Valid' ? 'pill-valid' : s === 'Expired' ? 'pill-expired' : 'pill-expiring')}>{s}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
