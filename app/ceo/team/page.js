// CEO — Team & accounts (list only). Employee logins are NOT created
// here — the create control lives in the main dashboard, Team &
// accounts, and only info@gulftechnicalinspection.com can use it
// (Sameer's rule, 2026-12-10). This page lists the logins and lets the
// admin deactivate / reactivate them.
//
// What an employee login does:
// - The employee signs in at /login with their own email and
//   password and lands on the employee dashboard.
// - They start from zero: they see ONLY the cards/certificates they
//   created themselves ("Created by" = their name). Another employee's
//   records never show, and older records with no "Created by" stay
//   visible to the CEO only.
// - The CEO still sees everything, including every employee's work, in
//   the CEO dashboard (counts, Recent records, By employee, charts).
'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

// Only this account may create employee logins (Sameer's rule):
// info@gulftechnicalinspection.com. Every other signed-in account sees
// no create form and no activate/deactivate buttons here, and the
// server refuses their create calls too.
const ADMIN_EMAIL = 'info@gulftechnicalinspection.com';

export default function CeoTeam() {
  const [employees, setEmployees] = useState(null);
  const [rulesNeeded, setRulesNeeded] = useState(null);
  const [loadError, setLoadError] = useState('');
  // null = still checking who is signed in; true = the admin account;
  // false = any other account (form hidden, server refuses anyway).
  const [canCreate, setCanCreate] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  function load() {
    setLoadError('');
    setRulesNeeded(null);
    fetch('/api/employees', { credentials: 'same-origin' })
      .then((r) => r.json().then((j) => ({ ok: r.ok, status: r.status, ...j })).catch(() => ({ ok: false })))
      .then((j) => {
        if (j.ok && Array.isArray(j.employees)) {
          setEmployees(j.employees);
        } else if (j.status === 403) {
          setCanCreate(false);
          setEmployees([]);
        } else if (j.rulesNeeded) {
          setRulesNeeded(j.rulesSnippet || '');
          setEmployees([]);
        } else {
          setLoadError(j.error || 'Could not load employee accounts.');
        }
      })
      .catch(() => setLoadError('Could not load employee accounts. Check your connection and refresh.'));
  }

  useEffect(() => {
    load();
    fetch('/api/session', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json().catch(() => null) : null))
      .then((j) =>
        setCanCreate(!!j && j.role === 'ceo' && String(j.email || '').toLowerCase() === ADMIN_EMAIL),
      )
      .catch(() => setCanCreate(null));
  }, []);

  async function toggle(emp) {
    setErr('');
    setMsg('');
    try {
      const r = await fetch('/api/employees', {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emp.email, active: !emp.active }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        if (j.rulesNeeded) setRulesNeeded(j.rulesSnippet || '');
        setErr(j.error || 'Could not update the login.');
        return;
      }
      setMsg(`${emp.name} is now ${j.employee.active ? 'active' : 'deactivated'}.`);
      load();
    } catch {
      setErr('Something went wrong. Try again.');
    }
  }

  return (
    <div className="ceo-page">
      <h1>Team &amp; accounts</h1>
      <p className="ceo-note">Employee logins are listed here. They are created in the main dashboard — Team &amp; accounts — only by info@gulftechnicalinspection.com.</p>

      {rulesNeeded !== null && (
        <div className="ceo-panel">
          <h2>One setup step first</h2>
          <p className="ceo-note">
            Employee accounts are not enabled yet: the Firestore database does not have a rule for
            employee logins. Add this block in Firebase console → Firestore Database → Rules,
            inside <code>match /databases/{'{database}'}/documents {'{'}</code>, then publish the rules:
          </p>
          <pre className="ceo-pre">{rulesNeeded}</pre>
          <p className="ceo-note">
            After publishing, go to the main dashboard — Team & accounts — and create the first login. Nothing else changes —
            the records and todos rules stay exactly as they are.
          </p>
        </div>
      )}

      <div className="ceo-panel">
        <h2>Create an employee login</h2>
        <p className="ceo-note">
          Employee logins are not created here. They are created in the main dashboard —
          Team &amp; accounts — only by info@gulftechnicalinspection.com.
        </p>
      </div>

      <div className="ceo-panel">
        <h2>Employee logins</h2>
        {employees === null && !loadError && <p className="ceo-note">Loading…</p>}
        {loadError && <p className="ceo-note">{loadError}</p>}
        {employees !== null && employees.length === 0 && !rulesNeeded && (
          <p className="ceo-note">No employee accounts yet. Nothing has been created here, and no one has been given a sign-in.</p>
        )}
        {employees !== null && employees.length > 0 && (
          <table className="ceo-table">
            <thead><tr><th>Name</th><th>Email</th><th>Created</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp.email}>
                  <td>{emp.name}</td>
                  <td>{emp.email}</td>
                  <td>{emp.createdAt ? emp.createdAt.slice(0, 10) : '—'}</td>
                  <td>{emp.active ? 'Active' : 'Deactivated'}</td>
                  <td>{canCreate !== false && (<button type="button" className="ceo-btn small" onClick={() => toggle(emp)}>{emp.active ? 'Deactivate' : 'Reactivate'}</button>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="ceo-note">
          How isolation works: an employee signs in at <Link href="/login">/login</Link> and
          sees only their own cards and certificates, starting from zero. They cannot open this CEO
          dashboard, and they cannot see another employee’s work. Only info@gulftechnicalinspection.com
          can create employee logins. Older records with no “Created by”
          stay visible to the CEO only. The CEO sees every employee’s work in the CEO dashboard —
          counts, Recent records, By employee and the charts.
        </p>
      </div>
    </div>
  );
}
