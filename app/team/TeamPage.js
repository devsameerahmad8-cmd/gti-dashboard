// Main dashboard — Team & accounts. This is the ONLY place employee
// logins are created (Sameer's rule, 2026-12-10): the admin account
// info@gulftechnicalinspection.com, signed in to this main dashboard,
// creates each login here with the employee's name, email and password.
// Nothing is created by the system itself, and no account exists until
// the admin makes it. The create control is NOT on the CEO dashboard.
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
import PasswordField from '../../components/PasswordField';

// Only this account may create employee logins (Sameer's rule):
// info@gulftechnicalinspection.com. Every other signed-in account sees
// no create form and no activate/deactivate buttons here, and the
// server refuses their create calls too.
const ADMIN_EMAIL = 'info@gulftechnicalinspection.com';

export default function TeamPage() {
  const [employees, setEmployees] = useState(null);
  const [rulesNeeded, setRulesNeeded] = useState(null);
  const [loadError, setLoadError] = useState('');
  // null = still checking who is signed in; true = the admin account;
  // false = any other account (form hidden, server refuses anyway).
  const [canCreate, setCanCreate] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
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

  async function create(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (password !== confirm) {
      setErr('The two passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const r = await fetch('/api/employees', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        if (j.rulesNeeded) setRulesNeeded(j.rulesSnippet || '');
        setErr(j.error || 'Could not create the login.');
        setBusy(false);
        return;
      }
      setMsg(`Login created for ${j.employee.name} (${j.employee.email}). They sign in at /login with this email and the password you set.`);
      setName('');
      setEmail('');
      setPassword('');
      setConfirm('');
      load();
    } catch {
      setErr('Something went wrong. Try again.');
    }
    setBusy(false);
  }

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

  // Delete the login only — the cards and certificates this employee
  // made stay in the records, with their name still on them. Asks first:
  // a delete cannot be undone.
  async function removeEmployee(emp) {
    if (!window.confirm(`Delete the employee login for ${emp.name} (${emp.email})? They will no longer be able to sign in. This cannot be undone — but the cards and certificates they created will stay.`)) return;
    setErr('');
    setMsg('');
    try {
      const r = await fetch('/api/employees', {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emp.email }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        if (j.rulesNeeded) setRulesNeeded(j.rulesSnippet || '');
        setErr(j.error || 'Could not delete the login.');
        return;
      }
      setMsg(`Login deleted for ${emp.name} (${emp.email}). Their cards and certificates stay as they are.`);
      load();
    } catch {
      setErr('Something went wrong. Try again.');
    }
  }

  return (
    <div className="ceo-page">
      <h1>Team &amp; accounts</h1>
      <p className="ceo-note">Only info@gulftechnicalinspection.com can create employee logins — they are created here, in the main dashboard, and nowhere else. There is no create control on the CEO dashboard.</p>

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
            After publishing, come back here and create the first login. Nothing else changes —
            the records and todos rules stay exactly as they are.
          </p>
        </div>
      )}

      {canCreate === false && (
        <div className="ceo-panel">
          <h2>Create an employee login</h2>
          <p className="ceo-note">
            Only info@gulftechnicalinspection.com can create employee logins. You are signed in
            with a different account, so the create form is not available to you.
          </p>
        </div>
      )}

      {canCreate !== false && (
      <div className="ceo-panel">
        <h2>Create an employee login</h2>
        <p className="ceo-note">
          Enter the employee’s name, email and password. The password must be at least 8 characters —
          use 12 or more. Only info@gulftechnicalinspection.com can create a login; there is no sign-up page anywhere.
        </p>
        <form className="ceo-form" onSubmit={create}>
          <label>Full name
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ahmed Khan" required />
          </label>
          <label>Email (this is their login)
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="e.g. ahmed@gulftechnicalinspection.com" required />
          </label>
          <label>Password
            <PasswordField value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete="new-password" required />
          </label>
          <label>Repeat password
            <PasswordField value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat the password" autoComplete="new-password" required />
          </label>
          {err && <p className="ceo-form-error">{err}</p>}
          {msg && <p className="ceo-form-ok">{msg}</p>}
          <button className="ceo-btn" type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create employee login'}</button>
        </form>
      </div>
      )}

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
                  <td>{canCreate !== false && (<span style={{ display: 'inline-flex', gap: '8px' }}><button type="button" className="ceo-btn small" onClick={() => toggle(emp)}>{emp.active ? 'Deactivate' : 'Reactivate'}</button><button type="button" className="ceo-btn small danger" onClick={() => removeEmployee(emp)}>Delete</button></span>)}</td>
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
          counts, Recent records, By employee and the charts. Delete removes only the sign-in —
          the cards and certificates that employee made stay, with their name still on them.
        </p>
      </div>
    </div>
  );
}
