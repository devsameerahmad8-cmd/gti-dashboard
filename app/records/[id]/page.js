'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { loadRecords, fmtDate, verificationCode } from '../../../lib/store';
import { CardView, CertificateView } from '../../../components/Outputs';

export default function RecordPage({ params }) {
  const search = useSearchParams();
  const [rec, setRec] = useState(null);
  const [view, setView] = useState('card');
  useEffect(() => {
    setRec(loadRecords().find((r) => r.id === params.id) || null);
    if (search.get('view') === 'certificate') setView('certificate');
  }, [params.id, search]);
  if (!rec) return <div><h1>Not found</h1><p>No saved record with this ID in this browser.</p><Link href="/cards">Back to Cards</Link></div>;
  return (
    <div>
      <h1>{rec.name}</h1>
      <p className="lead">{rec.trade} · {rec.company} · {rec.certNo} · Issued {fmtDate(rec.issueDate)} · Expiry {fmtDate(rec.expiryDate)} · Examiner {rec.examiner} · Verification {verificationCode(rec)}</p>
      <div className="btn-row no-print">
        <button className={view === 'card' ? 'btn' : 'btn ghost'} onClick={() => setView('card')}>Card</button>
        <button className={view === 'certificate' ? 'btn' : 'btn ghost'} onClick={() => setView('certificate')}>Certificate</button>
        <button className="btn ghost" onClick={() => window.print()}>Print</button>
        <Link className="btn ghost" href="/cards">All Cards</Link>
        <Link className="btn ghost" href="/certificates">All Certificates</Link>
      </div>
      {view === 'card' ? <CardView rec={rec} /> : <CertificateView rec={rec} />}
      <p className="lead no-print" style={{ marginTop: 16 }}>
        {view === 'card'
          ? 'This is the Card. It has no signature.'
          : 'This is the Certificate. The examiner\u2019s signature stays permanently on it.'}
      </p>
    </div>
  );
}
