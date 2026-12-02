'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { loadRecords, fmtDate } from '../../lib/store';

export default function CertificatesPage() {
  const [records, setRecords] = useState([]);
  useEffect(() => setRecords(loadRecords()), []);
  return (
    <div>
      <h1>Certificates</h1>
      <p className="lead">Certificates — one per saved person, separate from Cards. The examiner&rsquo;s signature stays permanently on the certificate.</p>
      <div className="btn-row"><Link className="btn" href="/new">+ New Entry</Link></div>
      <table className="list">
        <thead><tr><th>Name</th><th>Trade</th><th>Company</th><th>Certificate No.</th><th>Issued</th><th>Expiry</th><th></th></tr></thead>
        <tbody>
          {records.map((r) => (
            <tr key={r.id}>
              <td>{r.name}</td><td>{r.trade}</td><td>{r.company}</td><td>{r.certNo}</td><td>{fmtDate(r.issueDate)}</td><td>{fmtDate(r.expiryDate)}</td>
              <td><Link href={'/records/' + r.id + '?view=certificate'}>View certificate</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
      {records.length === 0 && <p>No certificates yet.</p>}
    </div>
  );
}
