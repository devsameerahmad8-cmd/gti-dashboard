'use client';
import { useEffect, useState } from 'react';
import { loadCompanies, loadInspectors, addCompany, addInspector, deleteInspector, loadInspectorSignature, saveInspectorSignature, processSignatureImage } from '../lib/store';
import { getSession } from '../lib/session';

/**
 * Welder-only entry form — separate from the operator EntryForm, modelled
 * on Inspectify's 'Add New Welder Card' modal. Almost every field is
 * required and most come prefilled with the standard welding values.
 * The Card No. is read-only and auto — it is GTI-<Symbol / I.D No.>,
 * the same GTI-<certNo> numbering the operator cards already use
 * (verificationCode in lib/store). No new numbering scheme.
 */
function todayStr() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + m + '-' + day;
}

// Expiry is automatic, never typed (Sameer, 2026-12-14): welder
// 6 months from the issue date, valid through the day before the
// anniversary — issue 13-12-2026 expires 12-06-2027.
function expiryFromIssue(iso, months) {
  if (!iso) return '';
  const parts = iso.split('-').map(Number);
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  // Clamp month-end overflow (e.g. 31 Aug + 6 months -> 28 Feb, not 3 Mar).
  if (d.getDate() < day) d.setDate(0);
  d.setDate(d.getDate() - 1);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + m + '-' + dd;
}

export default function WelderEntryForm({ initial, submitLabel, onSubmit }) {
  const defaults = {
    name: '', iqama: '', company: '', examiner: 'Mehtab Ur Rahman',
    awsStandard: 'AWS D1.1', testingWoNo: '', symbolId: '',
    weldingProcess: 'SMAW', welderType: 'Manual', wpsNo: 'W/PR-01',
    pNo: 'Unlisted', diaThickness: '20mm Thk Plate X 8"0 x 8.18mm Pipe',
    rangeQualified: '3mm to unlimited thick max', testPosition: '4F-OVER HEAD',
    positionsQualified: 'F.H OH - FILLET', electrodeClass: 'E7018 R',
    fNo: '4', jointType: 'T (Plate To Pipe)', testMethod: 'Mechanical',
    placeOfIssue: '', issueDate: todayStr(), expiryDate: expiryFromIssue(todayStr(), 6),
    status: 'Enabled', photo: null, examinerSignature: '', createdBy: '',
  };
  const [form, setForm] = useState(() => {
    const remembered = typeof window !== 'undefined' ? (window.localStorage.getItem('gti-created-by') || '') : '';
    return { ...defaults, ...(initial || {}), createdBy: ((initial || {}).createdBy || remembered) };
  });
  const [companies, setCompanies] = useState([]);
  const [inspectors, setInspectors] = useState([]);
  const [newCompany, setNewCompany] = useState('');
  const [newInspector, setNewInspector] = useState('');
  const [showCompany, setShowCompany] = useState(false);
  const [showInspector, setShowInspector] = useState(false);
  const [photoMsg, setPhotoMsg] = useState('');
  const [sigMsg, setSigMsg] = useState('');
  // Signature upload stays hidden until '+ Add new inspector' is clicked (Sameer, 2026-12-14).
  const [showSigUpload, setShowSigUpload] = useState(false);
  // Double-click guard: while a save is in flight the button is disabled,
  // so one entry can never be saved twice (that made a duplicate card).
  const [saving, setSaving] = useState(false);
  // An employee is signed in under their own login name: "Created by" is
  // locked to that name, so their cards always land under them in the CEO
  // dashboard. The CEO still types the name by hand.
  const [lockedBy, setLockedBy] = useState(null);

  useEffect(() => {
    getSession().then((s) => {
      if (s && s.role === 'employee') {
        setLockedBy(s.name);
        setForm((f) => ({ ...f, createdBy: s.name }));
      }
    });
  }, []);

  useEffect(() => {
    loadCompanies().then(setCompanies);
    loadInspectors().then(setInspectors);
  }, []);

  function set(key, v) { setForm((f) => ({ ...f, [key]: v })); }

  // Expiry sets itself from the issue date (+ 6 months) — never typed.
  useEffect(() => {
    if (form.issueDate) set('expiryDate', expiryFromIssue(form.issueDate, 6));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.issueDate]);

  // Welder photo: same handling as the operator form — small files stored
  // as-is, larger ones downscaled to max 300px wide so the data URL fits
  // in the Firestore record.
  function onPhoto(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setPhotoMsg('Please choose an image file.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      if (file.size <= 200 * 1024) { set('photo', dataUrl); setPhotoMsg(''); return; }
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 300 / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        set('photo', canvas.toDataURL('image/jpeg', 0.85));
        setPhotoMsg('Photo resized to fit the card.');
      };
      img.onerror = () => setPhotoMsg('Could not read that image.');
      img.src = dataUrl;
    };
    reader.onerror = () => setPhotoMsg('Could not read that image.');
    reader.readAsDataURL(file);
  }


  // Inspector signature upload: cleaned to a transparent PNG in the
  // browser, saved on the record and remembered for this inspector.
  function onSignature(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setSigMsg('Please choose an image file.'); return; }
    processSignatureImage(file).then((dataUrl) => {
      set('examinerSignature', dataUrl);
      const targetName = (showInspector && newInspector.trim()) ? newInspector.trim() : form.examiner;
      saveInspectorSignature(targetName, dataUrl);
      setSigMsg('Signature added for ' + (targetName || 'this inspector') + '.');
    }).catch(() => setSigMsg('Could not read that image.'));
  }

  // Rotate the uploaded signature 90 degrees (phone photos are
  // often sideways).
  function rotateSignature() {
    if (!form.examinerSignature) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.height; canvas.height = img.width;
      const ctx = canvas.getContext('2d');
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      const dataUrl = canvas.toDataURL('image/png');
      set('examinerSignature', dataUrl);
      const targetName = (showInspector && newInspector.trim()) ? newInspector.trim() : form.examiner;
      saveInspectorSignature(targetName, dataUrl);
    };
    img.src = form.examinerSignature;
  }

  function submit(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try { window.localStorage.setItem('gti-created-by', (form.createdBy || '').trim()); } catch { /* ignore */ }
    const symbol = String(form.symbolId || '').trim();
    try {
      const r = onSubmit({
        ...form,
        createdBy: lockedBy || form.createdBy,
        trade: 'Welder',
        recordType: 'welder',
        certNo: symbol,
        referenceId: symbol,
        employeeNo: 'NA',
        city: 'Dammam',
      });
      if (r && typeof r.then === 'function') r.catch(() => setSaving(false));
    } catch { setSaving(false); }
  }

  const cardNo = form.symbolId ? 'GTI-' + String(form.symbolId).trim() : 'GTI-…';

  return (
    <form className="form" onSubmit={submit}>
      <label>Welder Name *
        <input type="text" required value={form.name} onChange={(e) => set('name', e.target.value)} />
      </label>
      <label>Iqama / ID No. *
        <input type="text" required value={form.iqama} onChange={(e) => set('iqama', e.target.value)} />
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
              addCompany(newCompany).then((list) => { setCompanies(list); }); set('company', newCompany.trim());
              setNewCompany(''); setShowCompany(false);
            }}>Add</button>
          </span>
        </label>
      )}

      <label>Examiner / Inspector Name *
        <select required value={form.examiner} onChange={(e) => {
          if (e.target.value === '__add__') { setShowInspector(true); setShowSigUpload(true); return; }
          setShowInspector(false); set('examiner', e.target.value); set('examinerSignature', loadInspectorSignature(e.target.value));
        }}>
          <option value="">— Select inspector —</option>
          {inspectors.map((n) => <option key={n} value={n}>{n}</option>)}
          <option value="__add__">+ Add new inspector…</option>
        </select>
      </label>
      {form.examiner && form.examiner !== 'Mehtab Ur Rahman' && !showInspector && (
        <div className="full">
          <button type="button" className="btn ghost" style={{ color: '#b42318', borderColor: '#f0b8b2' }} onClick={() => {
            const name = form.examiner;
            deleteInspector(name).then((list) => { setInspectors(list); });
            saveInspectorSignature(name, '');
            set('examiner', ''); set('examinerSignature', ''); setShowSigUpload(false);
          }}>Delete inspector “{form.examiner}”</button>
        </div>
      )}
      {showInspector && (
        <label>Add new inspector
          <span className="inline-add">
            <input type="text" value={newInspector} placeholder="Inspector name" onChange={(e) => setNewInspector(e.target.value)} />
            <button type="button" className="btn ghost" onClick={() => {
              if (!newInspector.trim()) return;
              addInspector(newInspector).then((list) => { setInspectors(list); }); set('examiner', newInspector.trim()); if (form.examinerSignature) { saveInspectorSignature(newInspector.trim(), form.examinerSignature); } else { set('examinerSignature', loadInspectorSignature(newInspector.trim())); }
              setNewInspector(''); setShowInspector(false);
            }}>Add</button>
          </span>
        </label>
      )}

      <label>Symbol / I.D No. *
        <input type="text" required value={form.symbolId} onChange={(e) => set('symbolId', e.target.value)} />
      </label>
      <label>Card No. (auto)
        <input type="text" readOnly value={cardNo} aria-readonly="true" style={{ background: '#f4f6f8' }} />
        <span style={{ fontWeight: 400, color: '#667085' }}>Auto — taken from the Symbol / I.D No. above.</span>
      </label>

      <label>AWS Standard *
        <input type="text" required value={form.awsStandard} onChange={(e) => set('awsStandard', e.target.value)} />
      </label>
      <label>Testing W.O No. *
        <input type="text" required value={form.testingWoNo} onChange={(e) => set('testingWoNo', e.target.value)} />
      </label>
      <label>Welding Process *
        <input type="text" required value={form.weldingProcess} onChange={(e) => set('weldingProcess', e.target.value)} />
      </label>
      <label>Type *
        <input type="text" required value={form.welderType} onChange={(e) => set('welderType', e.target.value)} />
      </label>
      <label>WPS No. *
        <input type="text" required value={form.wpsNo} onChange={(e) => set('wpsNo', e.target.value)} />
      </label>
      <label>P. No. *
        <input type="text" required value={form.pNo} onChange={(e) => set('pNo', e.target.value)} />
      </label>
      <label>Dia &amp; Thickness *
        <input type="text" required value={form.diaThickness} onChange={(e) => set('diaThickness', e.target.value)} />
      </label>
      <label>Range Qualified *
        <input type="text" required value={form.rangeQualified} onChange={(e) => set('rangeQualified', e.target.value)} />
      </label>
      <label>Test Position *
        <input type="text" required value={form.testPosition} onChange={(e) => set('testPosition', e.target.value)} />
      </label>
      <label>Positions Qualified *
        <input type="text" required value={form.positionsQualified} onChange={(e) => set('positionsQualified', e.target.value)} />
      </label>
      <label>Electrode Class *
        <input type="text" required value={form.electrodeClass} onChange={(e) => set('electrodeClass', e.target.value)} />
      </label>
      <label>F. No. *
        <input type="text" required value={form.fNo} onChange={(e) => set('fNo', e.target.value)} />
      </label>
      <label>Joint Type *
        <input type="text" required value={form.jointType} onChange={(e) => set('jointType', e.target.value)} />
      </label>
      <label>Test Method *
        <input type="text" required value={form.testMethod} onChange={(e) => set('testMethod', e.target.value)} />
      </label>
      <label>Place of Issue *
        <input type="text" required value={form.placeOfIssue} onChange={(e) => set('placeOfIssue', e.target.value)} />
      </label>
      <label>Status *
        <select required value={form.status} onChange={(e) => set('status', e.target.value)}>
          <option>Enabled</option>
          <option>Disabled</option>
        </select>
      </label>
      <label>Date of Issue *
        <input type="date" required value={form.issueDate} onChange={(e) => set('issueDate', e.target.value)} />
      </label>
      <label>Expiry Date *
        <input type="date" required readOnly value={form.expiryDate} style={{ background: '#f2f6fc', color: '#475467' }} />
        <span style={{ fontWeight: 400, color: '#667085' }}>Auto — Issue date + 6 months. Sets itself, no need to type.</span>
      </label>

      <label className="full">Welder photo (optional)
        <span style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          {form.photo && <img src={form.photo} alt="Welder photo preview" style={{ width: 72, height: 90, objectFit: 'cover', borderRadius: 8, border: '1px solid #cbd5e1' }} />}
          <input type="file" accept="image/*" onChange={onPhoto} style={{ border: 0, padding: 0 }} />
          {form.photo && <button type="button" className="btn ghost" onClick={() => { set('photo', null); setPhotoMsg(''); }}>Remove photo</button>}
        </span>
        {photoMsg && <span style={{ fontWeight: 400, color: '#667085' }}>{photoMsg}</span>}
        {!form.photo && <span style={{ fontWeight: 400, color: '#667085' }}>If no photo is added, the card shows the silhouette placeholder.</span>}
      </label>

{(showInspector || showSigUpload || form.examinerSignature) && (
      <div className="full">
        <div style={{ fontWeight: 700, marginBottom: 8 }}>Inspector signature</div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 9, background: 'linear-gradient(90deg,#08274c,#0a3a73)', color: '#fff', borderBottom: '3px solid #c9a227', borderRadius: 10, padding: '13px 24px', fontSize: 15, fontWeight: 900, letterSpacing: '.03em', cursor: 'pointer', boxShadow: '0 8px 18px rgba(8,39,76,.22)' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 16V4m0 0l-4.5 4.5M12 4l4.5 4.5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" stroke="#e3c565" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {form.examinerSignature ? 'Change signature' : 'Upload signature'}
            <input type="file" accept="image/*" onChange={onSignature} style={{ display: 'none' }} />
          </label>
          {form.examinerSignature
            ? <img src={form.examinerSignature} alt="Inspector signature preview" style={{ height: 56, maxWidth: 230, objectFit: 'contain', background: '#fff', border: '1px solid #cbd5e1', borderRadius: 8, padding: 4 }} />
            : null}
          {form.examinerSignature && <button type="button" className="btn ghost" onClick={rotateSignature}>Rotate</button>}
          {form.examinerSignature && <button type="button" className="btn ghost" onClick={() => { set('examinerSignature', ''); saveInspectorSignature(form.examiner, ''); setSigMsg(''); }}>Remove</button>}
        </div>
        <div style={{ fontWeight: 400, color: '#667085', marginTop: 8, fontSize: 13.5, lineHeight: 1.5 }}>Upload a photo of the new inspector&apos;s signature (dark pen on white paper). The white background is removed automatically, and it is saved for this inspector — next time you select him, it fills in by itself.</div>
        {sigMsg && <div style={{ fontWeight: 400, color: '#667085', marginTop: 4, fontSize: 13.5 }}>{sigMsg}</div>}
      </div>
      )}

      <label>Created by (your name)
        <input type="text" value={form.createdBy} placeholder="e.g. Mehtab" disabled={!!lockedBy} onChange={(e) => set('createdBy', e.target.value)} />
        {lockedBy
          ? <span style={{ fontWeight: 400, color: '#667085' }}>Signed in as {lockedBy} — new cards are saved under your name.</span>
          : <span style={{ fontWeight: 400, color: '#667085' }}>So the dashboard can show how many cards and certificates you created.</span>}
      </label>

      <div className="full"><button className="btn" type="submit" disabled={saving}>{saving ? 'Saving\u2026' : (submitLabel || 'Save')}</button></div>
    </form>
  );
}
