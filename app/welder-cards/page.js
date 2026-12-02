'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { loadRecords, fmtDate } from '../../lib/store';

export default function WelderCardsPage() {
  const [records, setRecords] = useState([]);
  useEffect(() => { loadRecords().then(setRecords); }, []);
  const welders = records.filter((r) => /welder/i.test(r.trade || ''));
  return (
    <div>
      <h1>WelderCard</h1>
      <p className="lead">Cards for welders only — saved records whose trade is a welding trade.</p>
      <div className="btn-row"><Link className="btn" href="/new">+ New Entry</Link></div>
      {welders.length === 0 && <p>No records yet. No welder cards have been saved — add a New Entry with a welding trade (for example Welder) to see one here.</p>}
      {welders.length > 0 && (
        <table className="list">
          <thead><tr><th>Name</th><th>Trade</th><th>Company</th><th>Certificate No.</th><th>Expiry</th><th></th></tr></thead>
          <tbody>
            {welders.map((r) => (
              <tr key={r.id}>
                <td>{r.name}</td><td>{r.trade}</td><td>{r.company}</td><td>{r.certNo}</td><td>{fmtDate(r.expiryDate)}</td>
                <td><Link href={'/records/' + r.id}>View card</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
