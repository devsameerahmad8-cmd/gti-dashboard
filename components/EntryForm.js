'use client';
import { useEffect, useState } from 'react';
import { loadCompanies, loadInspectors, addCompany, addInspector } from '../lib/store';

const CITIES = ['Dammam', 'Riyadh', 'Jeddah', 'Jubail', 'Neom', 'Jizan', 'RedSea'];

/**
 * Shared entry form for New Entry and Edit.
 * Company and Examiner are dropdowns with an inline "add new" option,
 * exactly like the reference system's Company dropdown (+ Add Company).
 */
export default function EntryForm({ initial, submitLabel, onSubmit }) {
  const [form, setForm] = useState(initial || {
    name: '', iqama: '', employeeNo: 'NA', company: '', trade: '',
    certNo: '', stickerNo: '', referenceId: '',
    issueDate: '', expiryDate: '', examiner: 'Mehtab Ur Rahman', city: 'Dammam',
  });
  const [companies, setCompanies] = useState([]);
  const [inspectors, setInspectors] = useState([]);
  const [newCompany, setNewCompany] = useState('');
  const [newInspector, setNewInspector] = useState('');
  const [showCompany, setShowCompany] = useState(false);
  const [showInspector, setShowInspector] = useState(false);

  useEffect(() => {
    setCompanies(loadCompanies());
    setInspectors(loadInspectors());
  }, []);

  function set(key, v) { setForm((f) => ({ ...f, [key]: v })); }

  function submit(e) {
    e.preventDefault();
    onSubmit(form);
  }

  return (
    <form className="form" onSubmit={submit}>
      <label>Full Name *
        <input type="text" required value={form.name} onChange={(e) => set('name', e.target.value)} />
      </label>
      <label>Iqama / Passport / ID No. *
        <input type="text" required value={form.iqama} onChange={(e) => set('iqama', e.target.value)} />
      </label>
      <label>Employee No.
        <input type="text" value={form.employeeNo} onChange={(e) => set('employeeNo', e.target.value)} />
      </label>
      <label>Operator / Trade (e.g. Bulldozer Operator) *
        <input type="text" required value={form.trade} onChange={(e) => set('trade', e.target.value)} />
      </label>
      <label>Certificate / IRC No. *
        <input type="text" required value={form.certNo} onChange={(e) => set('certNo', e.target.value)} />
      </label>
      <label>Sticker Number *
        <input type="text" required value={form.stickerNo} placeholder="e.g. STK-2633456" onChange={(e) => set('stickerNo', e.target.value)} />
      </label>
      <label>Reference ID *
        <input type="text" required value={form.referenceId} placeholder="e.g. IRC2633456" onChange={(e) => set('referenceId', e.target.value)} />
      </label>
      <label>Date of Issue *
        <input type="date" required value={form.issueDate} onChange={(e) => set('issueDate', e.target.value)} />
      </label>
      <label>Expiry Date *
        <input type="date" required value={form.expiryDate} onChange={(e) => set('expiryDate', e.target.value)} />
      </label>
      <label>City
        <select value={form.city} onChange={(e) => set('city', e.target.value)}>
          {CITIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>

      <label>Company Name *
        <select required value={form.company} onChange={(e) => {
          if (e.target.value === '__add__') { setShowCompany(true); return; }
          setShowCompany(false); set('company', e.target.value);
        }}>
          <option value="">— Select company —</option>
          {companies.map((c) => <option key={c} value={c}>{c}</option>)}
          <option value="__add__">+ Add new company…</option>
        </select>
      </label>
      {showCompany && (
        <label>Add new company
          <span className="inline-add">
            <input type="text" value={newCompany} placeholder="Company name" onChange={(e) => setNewCompany(e.target.value)} />
            <button type="button" className="btn ghost" onClick={() => {
              if (!newCompany.trim()) return;
              const list = addCompany(newCompany);
              setCompanies(list); set('company', newCompany.trim());
              setNewCompany(''); setShowCompany(false);
            }}>Add</button>
          </span>
        </label>
      )}

      <label>Examiner / Inspector Name *
        <select required value={form.examiner} onChange={(e) => {
          if (e.target.value === '__add__') { setShowInspector(true); return; }
          setShowInspector(false); set('examiner', e.target.value);
        }}>
          <option value="">— Select inspector —</option>
          {inspectors.map((n) => <option key={n} value={n}>{n}</option>)}
          <option value="__add__">+ Add new inspector…</option>
        </select>
      </label>
      {showInspector && (
        <label>Add new inspector
          <span className="inline-add">
            <input type="text" value={newInspector} placeholder="Inspector name" onChange={(e) => setNewInspector(e.target.value)} />
            <button type="button" className="btn ghost" onClick={() => {
              if (!newInspector.trim()) return;
              const list = addInspector(newInspector);
              setInspectors(list); set('examiner', newInspector.trim());
              setNewInspector(''); setShowInspector(false);
            }}>Add</button>
          </span>
        </label>
      )}

      <div className="full"><button className="btn" type="submit">{submitLabel || 'Save'}</button></div>
    </form>
  );
}
