'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { loadRecords, fmtDate, isExpired, hasCertificate } from '../lib/store';
import { loadTodos } from '../lib/todos';

const DAY = 24 * 60 * 60 * 1000;

const ICON_CARD = (<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 5h18a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm1 2v3h16V7H4Zm0 5v5h9v-5H4Z"/></svg>);
const ICON_PERSON = (<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 11a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-4 0-7 2-7 4.5V20h14v-2.5C19 15 16 13 12 13Z"/></svg>);
const ICON_PEOPLE = (<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3Zm8 0a3 3 0 1 0-3-3 3 3 0 0 0 3 3ZM1 19v-1.5C1 15 4 13.5 8 13.5c1.2 0 2.3.2 3.2.7A6.4 6.4 0 0 0 9 19H1Zm14-5.5c4 0 7 1.5 7 3.5V19h-8a6.4 6.4 0 0 1-2.2-4.8c.9-.5 2-.7 3.2-.7Z"/></svg>);
const ICON_DOC = (<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm8 1.5V8h4.5L14 3.5ZM8 12h8v2H8v-2Zm0 4h8v2H8v-2Z"/></svg>);
const ICON_ID = (<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm2 4a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm0 2c-1.7 0-3 1-3 2.5V15h6v-1.5C8 12 6.7 11 5 11Zm7-3h6v2h-6V8Zm0 4h6v2h-6v-2Z"/></svg>);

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
        <h1>Dashboard</h1>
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

  const cityTiles = [
    { name: 'Jeddah', slug: 'jeddah', cls: 'tile-grey' },
    { name: 'Riyadh', slug: 'riyadh', cls: 'tile-blue' },
    { name: 'Neom', slug: 'neom', cls: 'tile-red' },
    { name: 'Jizan', slug: 'jizan', cls: 'tile-pink' },
    { name: 'RedSea', slug: 'redsea', cls: 'tile-cyan' },
    { name: 'Dammam', slug: 'dammam', cls: 'tile-orangered' },
  ];
  const normCity = (c) => (c || '').trim().toLowerCase().replace(/\s+/g, '');
  const cityCount = (name) => records.filter((r) => normCity(r.city) === normCity(name)).length;
  const certsUploaded = records.filter(hasCertificate).length;

  // Per-employee result: cards and certificates created today / this month.
  // Cards = records saved. Certificates = records with a certificate file.
  const todayStr = new Date().toLocaleDateString('en-CA');
  const monthStr = todayStr.slice(0, 7);
  const byPerson = {};
  records.forEach((r) => {
    const who = (r.createdBy || '').trim() || 'Not named';
    const created = (r.createdAt || '').slice(0, 10);
    const createdMonth = (r.createdAt || '').slice(0, 7);
    const cert = hasCertificate(r);
    if (!byPerson[who]) byPerson[who] = { name: who, todayCards: 0, todayCerts: 0, monthCards: 0, monthCerts: 0 };
    if (created === todayStr) { byPerson[who].todayCards += 1; if (cert) byPerson[who].todayCerts += 1; }
    if (createdMonth === monthStr) { byPerson[who].monthCards += 1; if (cert) byPerson[who].monthCerts += 1; }
  });
  const people = Object.values(byPerson).sort((a, b) => (b.monthCards - a.monthCards) || a.name.localeCompare(b.name));

  const soonest = [...expiringSoon].sort((a, b) => (a.expiryDate || '').localeCompare(b.expiryDate || '')).slice(0, 5);
  const recent = [...records].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 5);
  const openTodos = todos.filter((t) => !t.done).length;

  // Semicircle gauge: arc length for r=70 is pi*70 ≈ 219.9
  const arcLen = Math.PI * 70;
  const gaugeFill = (validPct / 100) * arcLen;

  return (
    <div>
      <div className="tiles-topbar">
        <div>
          <h1>Dashboard</h1>
          <p>Gulf Technical Inspection — cards and certificates, at a glance.</p>
          <p className="tiles-role">Employee view — generate cards and certificates, and see your own result below.</p>
        </div>
        <div className="crumb">Home &gt; Dashboard</div>
      </div>
      <div className="tiles-row">
        <Link className="tile tile-cyan" href="/cards">
          <span className="tile-body"><b>{total}</b><span className="tile-label">Cards Issued</span><span className="tile-icon">{ICON_CARD}</span></span>
          <span className="tile-more">More info ›</span>
        </Link>
        <Link className="tile tile-green" href="/inspectors">
          <span className="tile-body"><b>{inspectors.length}</b><span className="tile-label">Inspectors</span><span className="tile-icon">{ICON_PERSON}</span></span>
          <span className="tile-more">More info ›</span>
        </Link>
        <Link className="tile tile-orange" href="/companies">
          <span className="tile-body"><b>{companies.length}</b><span className="tile-label">Companies Registered</span><span className="tile-icon">{ICON_PEOPLE}</span></span>
          <span className="tile-more">More info ›</span>
        </Link>
        <Link className="tile tile-red" href="/certificates">
          <span className="tile-body"><b>{certsUploaded}</b><span className="tile-label">Certificates Uploaded</span><span className="tile-icon">{ICON_DOC}</span></span>
          <span className="tile-more">More info ›</span>
        </Link>
      </div>
      <div className="tiles-cities">
        {cityTiles.map((c) => (
          <Link key={c.slug} className={'tile ' + c.cls} href={ + '/cities/' + c.slug}>
            <span className="tile-body"><b>{cityCount(c.name)}</b><span className="tile-label">{c.name} Cards</span><span className="tile-icon">{ICON_ID}</span></span>
            <span className="tile-more">Manage {c.name} ›</span>
          </Link>
        ))}
      </div>
      <div className="btn-row dash-actions">
        <Link className="btn" href="/new">+ New Entry</Link>
        <Link className="btn ghost" href="/cards">View Cards</Link>
        <Link className="btn ghost" href="/certificates">View Certificates</Link>
        <Link className="btn ghost todo-btn" href="/todos"><span className="nav-todo-check">✓</span> Todo List {openTodos > 0 && <span className="todo-badge">{openTodos} open</span>}</Link>
        <Link className="btn ghost" href="/ceo">CEO view →</Link>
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

      <div className="panel dash-recent">
        <h2>Your result — today &amp; this month</h2>
        <p className="panel-note">How many cards and certificates each person created. Cards = records saved. Certificates = records with a certificate file uploaded. Names come from “Created by” on new entries — records saved before this change show as “Not named”.</p>
        {people.length === 0 && <p>No records yet.</p>}
        {people.length > 0 && (
          <table className="list">
            <thead>
              <tr><th>Employee</th><th>Cards today</th><th>Certificates today</th><th>Cards this month</th><th>Certificates this month</th></tr>
            </thead>
            <tbody>
              {people.map((pp) => (
                <tr key={pp.name}>
                  <td>{pp.name}</td>
                  <td>{pp.todayCards}</td>
                  <td>{pp.todayCerts}</td>
                  <td>{pp.monthCards}</td>
                  <td>{pp.monthCerts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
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
