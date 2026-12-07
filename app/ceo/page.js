'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { loadRecords, isExpired, hasCertificate } from '../../lib/store';
import { loadTodos } from '../../lib/todos';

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

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function CeoDashboard() {
  const [records, setRecords] = useState(null);
  const [todos, setTodos] = useState([]);
  const [period, setPeriod] = useState('month');
  const [ask, setAsk] = useState('');
  const [loadError, setLoadError] = useState(false);

  function refresh() {
    Promise.all([loadRecords(), loadTodos().catch(() => [])])
      .then(([recs, tds]) => { setRecords(recs || []); setTodos(tds || []); })
      .catch(() => { setRecords([]); setLoadError(true); });
  }

  useEffect(refresh, []);

  if (records === null) {
    return (
      <div className="ceo-page">
        <h1>CEO Dashboard</h1>
        <p className="ceo-note">Loading your dashboard…</p>
      </div>
    );
  }

  const total = records.length;
  const expired = records.filter(isExpired);
  const expiringSoon = records.filter((r) => !isExpired(r) && daysToExpiry(r) !== null && daysToExpiry(r) <= 30);
  const valid = total - expired.length;
  const certs = records.filter(hasCertificate).length;
  const companies = [...new Set(records.map((r) => (r.company || '').trim()).filter(Boolean))];
  const inspectors = [...new Set(records.map((r) => (r.examiner || '').trim()).filter(Boolean))];
  const needsFix = records.filter((r) => !r.expiryDate || !r.certNo);
  const openTodos = todos.filter((t) => !t.done);
  const todayStr = new Date().toLocaleDateString('en-CA');
  const monthStr = todayStr.slice(0, 7);
  const thisMonth = records.filter((r) => (r.createdAt || '').slice(0, 7) === monthStr);
  const issuedShown = period === 'month' ? thisMonth.length : total;

  const days = [];
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(Date.now() - i * DAY);
    days.push({ key: d.toLocaleDateString('en-CA'), label: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }), n: 0 });
  }
  records.forEach((r) => {
    const day = days.find((d) => d.key === (r.createdAt || '').slice(0, 10));
    if (day) day.n += 1;
  });
  const maxDay = Math.max.apply(null, days.map((d) => d.n).concat([1]));

  const recent = [...records].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 6);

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

  const dateLine = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
  const attention = [
    { n: expired.length, label: 'Expired cards', href: '/expired', tone: 'bad' },
    { n: expiringSoon.length, label: 'Expiring in 30 days', href: '/expired', tone: 'warn' },
    { n: needsFix.length, label: 'Records that need fixing', href: '/search', tone: 'warn' },
    { n: openTodos.length, label: 'Open todos', href: '/todos', tone: 'ok' },
  ];

  return (
    <div className="ceo-page">
      <div className="ceo-topbar">
        <div><strong>GTI · Dashboard</strong><span>Chief executive — overview</span></div>
        <div className="ceo-top-links">
          <Link href="/">Employee view</Link>
          <a href="/api/logout">Sign out</a>
        </div>
      </div>

      <div className="ceo-greet">
        <div>
          <h1>{greeting()}</h1>
          <p className="ceo-note">{dateLine} · Gulf Technical Inspection</p>
        </div>
        <div className="ceo-controls">
          <select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Period">
            <option value="month">This month</option>
            <option value="all">All time</option>
          </select>
          <button type="button" onClick={refresh}>Refresh</button>
          <a href="#by-employee">By employee</a>
        </div>
      </div>
      {loadError && <p className="ceo-note">Could not reach the saved data — showing an empty dashboard. Check your connection and refresh.</p>}

      <form className="ceo-ask" method="get" action="/search">
        <input type="search" name="q" value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Ask or search — e.g. a name, certificate number, company or city" aria-label="Search records" />
        <button type="submit">Ask</button>
      </form>

      <div className="ceo-panel">
        <h2>Needs attention today</h2>
        <div className="ceo-attention">
          {attention.map((a) => (
            <Link key={a.label} className={'ceo-att ' + a.tone} href={a.href}>
              <b>{a.n}</b><span>{a.label}</span>
            </Link>
          ))}
        </div>
        <p className="ceo-note">No money is shown here — GTI does not keep invoices or payments in this dashboard, so every number is a count of real records.</p>
      </div>

      <div className="ceo-cards">
        <div className="ceo-card hero"><span>Cards issued · {period === 'month' ? 'this month' : 'all time'}</span><b>{issuedShown}</b><span>records created</span></div>
        <div className="ceo-card"><span>Certificates uploaded</span><b>{certs}</b><span>records with a file</span></div>
        <div className="ceo-card"><span>Valid</span><b>{valid}</b><span>not expired</span></div>
        <div className="ceo-card"><span>Expiring in 30 days</span><b>{expiringSoon.length}</b><span>need renewal soon</span></div>
        <div className="ceo-card"><span>Expired</span><b>{expired.length}</b><span>past expiry date</span></div>
        <div className="ceo-card"><span>Companies</span><b>{companies.length}</b><span>on saved records</span></div>
      </div>

      <div className="ceo-grid2">
        <div className="ceo-panel">
          <h2>Records overview — last 14 days</h2>
          <div className="ceo-chart">
            {days.map((d) => (
              <div className="ceo-bar" key={d.key} title={d.label + ': ' + d.n + ' record' + (d.n === 1 ? '' : 's')}>
                <i style={{ height: Math.max(4, (d.n / maxDay) * 100) + '%' }} />
                <span>{d.label}</span>
              </div>
            ))}
          </div>
          <p className="ceo-note">{total} records in total · {inspectors.length} inspectors</p>
        </div>
        <div className="ceo-panel">
          <h2>Recent records</h2>
          {recent.length === 0 && <p className="ceo-note">No records yet. <Link href="/new">Add the first entry →</Link></p>}
          {recent.length > 0 && (
            <table className="ceo-table">
              <thead><tr><th>Name</th><th>Trade</th><th>Status</th></tr></thead>
              <tbody>
                {recent.map((r) => (
                  <tr key={r.id}>
                    <td><Link href={ + '/records/' + r.id}>{r.name}</Link></td>
                    <td>{r.trade}</td>
                    <td>{statusOf(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="ceo-note"><Link href="/cards">View all cards →</Link></p>
        </div>
      </div>

      <div className="ceo-panel" id="by-employee">
        <h2>By employee — today &amp; this month</h2>
        <p className="ceo-note">Cards and certificates each person created. Names come from “Created by” on new entries — older records show as “Not named”.</p>
        {people.length === 0 && <p className="ceo-note">No records yet.</p>}
        {people.length > 0 && (
          <table className="ceo-table">
            <thead><tr><th>Employee</th><th>Cards today</th><th>Certificates today</th><th>Cards this month</th><th>Certificates this month</th></tr></thead>
            <tbody>
              {people.map((pp) => (
                <tr key={pp.name}><td>{pp.name}</td><td>{pp.todayCards}</td><td>{pp.todayCerts}</td><td>{pp.monthCards}</td><td>{pp.monthCerts}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="ceo-panel" id="team">
        <h2>Team &amp; accounts — CEO only</h2>
        <p className="ceo-note">No employee accounts yet. Accounts will be created later — nothing has been created here, and no one has been given a sign-in.</p>
        <p className="ceo-note">When the time comes, the accounts are created here in the GTI dashboard (not in any other system), and each employee signs in to the employee dashboard. The employee dashboard is <Link href="/">here</Link> and this CEO dashboard is <Link href="/ceo">here</Link>.</p>
      </div>
    </div>
  );
}
