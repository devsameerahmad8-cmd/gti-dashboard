'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { addRecord } from '../../lib/store';

const FIELDS = [
  { key: 'name', label: 'Full Name', required: true },
  { key: 'iqama', label: 'Iqama / Passport / ID No.', required: true },
  { key: 'employeeNo', label: 'Employee No.' },
  { key: 'company', label: 'Company Name', required: true },
  { key: 'trade', label: 'Operator / Trade (e.g. Bulldozer Operator)', required: true },
  { key: 'certNo', label: 'Certificate / IRC No.', required: true },
  { key: 'issueDate', label: 'Date of Issue', type: 'date', required: true },
  { key: 'expiryDate', label: 'Expiry Date', type: 'date', required: true },
  { key: 'examiner', label: 'Examiner', required: true },
];

export default function NewEntry() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', iqama: '', employeeNo: 'NA', company: '', trade: '', certNo: '', issueDate: '', expiryDate: '', examiner: 'Mehtab Ur Rahman', city: 'Dammam' });
  function set(key, v) { setForm((f) => ({ ...f, [key]: v })); }
  function submit(e) {
    e.preventDefault();
    const rec = addRecord(form);
    router.push('/records/' + rec.id);
  }
  return (
    <div>
      <h1>New Entry</h1>
      <p className="lead">Enter the person&rsquo;s data once and save it. The Card and the Certificate are both generated from this saved information.</p>
      <form className="form" onSubmit={submit}>
        {FIELDS.map((f) => (
          <label key={f.key}>{f.label}
            <input type={f.type || 'text'} required={f.required} value={form[f.key]} onChange={(e) => set(f.key, e.target.value)} />
          </label>
        ))}
        <label>City
          <select value={form.city} onChange={(e) => set('city', e.target.value)}>
            <option>Dammam</option><option>Riyadh</option><option>Jeddah</option><option>Jubail</option><option>Neom</option><option>Jizan</option><option>RedSea</option>
          </select>
        </label>
        <div className="full"><button className="btn" type="submit">Save — create Card &amp; Certificate</button></div>
      </form>
    </div>
  );
}
