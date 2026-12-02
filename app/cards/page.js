'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { loadRecords, fmtDate } from '../../lib/store';

export default function CardsPage() {
  const [records, setRecords] = useState([]);
  useEffect(() => setRecords(loadRecords()), []);
  return (
    <div>
      <h1>Cards</h1>
      <p className="lead">Operator cards — one per saved person. Open a card to print it. The signature is not on the card.</p>
      <div className="btn-row"><Link className="btn" href="/new">+ New Entry</Link></div>
      <table className="list">
        <thead><tr><th>Name</th><th>Trade</th><th>Company</th><th>Certificate No.</th><th>Expiry</th><th></th></tr></thead>
        <tbody>
          {records.map((r) => (
            <tr key={r.id}>
              <td>{r.name}</td><td>{r.trade}</td><td>{r.company}</td><td>{r.certNo}</td><td>{fmtDate(r.expiryDate)}</td>
              <td><Link href={'/records/' + r.id}>View card</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
      {records.length === 0 && <p>No cards yet.</p>}
    </div>
  );
}
