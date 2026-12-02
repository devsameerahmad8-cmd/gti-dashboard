'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { loadRecords, deleteRecord, fmtDate } from '../../lib/store';

export default function CardsPage() {
  const router = useRouter();
  const [records, setRecords] = useState([]);
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [company, setCompany] = useState('');
  const [examiner, setExaminer] = useState('');
  useEffect(() => { loadRecords().then(setRecords); }, []);
  function refresh() { loadRecords().then(setRecords); }
  function onDelete(r) {
    if (!window.confirm('Delete this card — ' + r.name + ' (' + r.certNo + ')?')) return;
    deleteRecord(r.id).then(refresh);
  }
  const cities = [...new Set(records.map((r) => r.city).filter(Boolean))].sort();
  const companies = [...new Set(records.map((r) => r.company).filter(Boolean))].sort();
  const examiners = [...new Set(records.map((r) => r.examiner).filter(Boolean))].sort();
  const query = q.trim().toLowerCase();
  const filtered = records.filter((r) =>
    (!city || r.city === city) &&
    (!company || r.company === company) &&
    (!examiner || r.examiner === examiner) &&
    (!query || [r.name, r.iqama, r.certNo, r.stickerNo, r.referenceId, r.company, r.trade, r.examiner].join(' ').toLowerCase().includes(query))
  );
  return (
    <div className="cards-page">
      <header className="page-head">
        <div>
          <h1>Cards</h1>
          <p className="lead">Operator cards — one per saved person. Open a card to print it. The signature is not on the card.</p>
        </div>
        <div className="page-head-side">
          <span className="count-pill">{records.length} {records.length === 1 ? 'card' : 'cards'}</span>
          <Link className="btn" href="/new">+ New Entry</Link>
        </div>
      </header>

      <section className="panel filters-panel" aria-label="Filter cards">
        <div className="filters-grid">
          <label>Search
            <input type="search" value={q} placeholder="Name, ID, certificate, sticker…" onChange={(e) => setQ(e.target.value)} />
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
        <p className="filter-count">{filtered.length} of {records.length} cards shown.</p>
      </section>

      <div className="table-card">
        <table className="list cards-table">
          <thead><tr><th>Name</th><th>Trade</th><th>Company</th><th>Certificate No.</th><th>Sticker</th><th>Expiry</th><th className="actions-col">Actions</th></tr></thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td className="cell-name">{r.name}</td>
                <td>{r.trade}</td>
                <td>{r.company}</td>
                <td className="cell-code">{r.certNo}</td>
                <td className="cell-code">{r.stickerNo || '—'}</td>
                <td>{fmtDate(r.expiryDate)}</td>
                <td>
                  <div className="row-actions">
                    <Link className="btn-action btn-action-view" href={'/records/' + r.id}>View card</Link>
                    <Link className="btn-action btn-action-print" href={'/records/' + r.id + '?print=card'}>Print card</Link>
                    <Link className="btn-action btn-action-edit" href={'/records/' + r.id + '/edit'}>Edit</Link>
                    <button type="button" className="btn-action btn-action-delete" onClick={() => onDelete(r)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="empty-state">No cards match. {records.length === 0 ? 'No cards yet.' : ''}</p>}
      </div>
    </div>
  );
}
