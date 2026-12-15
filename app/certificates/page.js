'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { loadRecordsLite, deleteRecord, getRecord, fmtDate } from '../../lib/store';

export default function CertificatesPage() {
  const [records, setRecords] = useState([]);
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [company, setCompany] = useState('');
  const [examiner, setExaminer] = useState('');
  useEffect(() => { loadRecordsLite().then(setRecords); }, []);
  function refresh() { loadRecordsLite().then(setRecords); }
  function onDelete(r) {
    if (!window.confirm('Delete this certificate — ' + r.name + ' (' + r.certNo + ')?')) return;
    deleteRecord(r.id).then(refresh);
  }
  // Lite list carries only the PDF name; fetch the one record (with the
  // file) only when someone actually downloads it.
  async function downloadPdf(r) {
    const full = await getRecord(r.id, { fresh: true }).catch(() => null);
    const pdf = full && full.certificatePdf;
    if (!pdf || !pdf.dataUrl) { window.alert('PDF file is not available in this browser.'); return; }
    const a = document.createElement('a');
    a.href = pdf.dataUrl; a.download = pdf.name || 'certificate.pdf'; a.click();
  }
  const cities = [...new Set(records.map((r) => r.city).filter(Boolean))].sort();
  const companies = [...new Set(records.map((r) => r.company).filter(Boolean))].sort();
  const examiners = [...new Set(records.map((r) => r.examiner).filter(Boolean))].sort();
  const query = q.trim().toLowerCase();
  const filtered = records.filter((r) =>
    (!city || r.city === city) &&
    (!company || r.company === company) &&
    (!examiner || r.examiner === examiner) &&
    (!query || [r.name, r.iqama, r.certNo, r.referenceId, r.company, r.trade, r.examiner].join(' ').toLowerCase().includes(query))
  );
  return (
    <div>
      <h1>Certificates</h1>
      <p className="lead">Certificates — one per saved person, separate from Cards. The examiner&rsquo;s signature stays permanently on the certificate.</p>
      <div className="btn-row"><Link className="btn" href="/new">+ New Entry</Link></div>
      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="form" style={{ border: 0, padding: 0, maxWidth: 'none' }}>
          <label>Search
            <input type="search" value={q} placeholder="Name, ID, certificate…" onChange={(e) => setQ(e.target.value)} />
          </label>
          <label>City
            <select value={city} onChange={(e) => setCity(e.target.value)}>
              <option value="">All cities</option>
              {cities.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label>Company
            <select value={company} onChange={(e) => setCompany(e.target.value)}>
              <option value="">All companies</option>
              {companies.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label>Inspector
            <select value={examiner} onChange={(e) => setExaminer(e.target.value)}>
              <option value="">All inspectors</option>
              {examiners.map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
        </div>
        <p style={{ marginTop: 10 }}>{filtered.length} of {records.length} certificates shown.</p>
      </div>
      <table className="list stack-table">
        <thead><tr><th>Name</th><th>Trade</th><th>Company</th><th>Certificate No.</th><th>Issued</th><th>Expiry</th><th>PDF</th><th></th></tr></thead>
        <tbody>
          {filtered.map((r) => (
            <tr key={r.id}>
              <td data-label="Name">{r.name}</td><td data-label="Trade">{r.trade}</td><td data-label="Company">{r.company}</td><td data-label="Certificate No.">{r.certNo}</td><td data-label="Issued">{fmtDate(r.issueDate)}</td><td data-label="Expiry">{fmtDate(r.expiryDate)}</td>
              <td data-label="PDF">{r.certificatePdf && r.certificatePdf.name ? <button type="button" className="link-btn" onClick={() => downloadPdf(r)}>PDF</button> : '—'}</td>
              <td data-label="Actions">
                <Link href={'/records/' + r.id + '?view=certificate'}>View certificate</Link>
                {' · '}<Link href={'/records/' + r.id + '/edit'}>Edit</Link>
                {' · '}<button type="button" className="link-btn" onClick={() => onDelete(r)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {filtered.length === 0 && <p>No certificates match. {records.length === 0 ? 'No certificates yet.' : ''}</p>}
    </div>
  );
}
