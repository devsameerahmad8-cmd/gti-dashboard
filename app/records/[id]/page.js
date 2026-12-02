'use client';
import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { loadRecords, updateRecord, deleteRecord, fmtDate, verificationCode, verificationUrl } from '../../../lib/store';
import { CardView, CertificateView } from '../../../components/Outputs';

export default function RecordPage({ params }) {
  const search = useSearchParams();
  const router = useRouter();
  const [rec, setRec] = useState(undefined); // undefined = loading, null = not found
  const [view, setView] = useState('card');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    loadRecords().then((list) => setRec(list.find((r) => r.id === params.id) || null));
    if (search.get('view') === 'certificate') setView('certificate');
  }, [params.id, search]);
  if (rec === undefined) return <div><h1>Loading…</h1><p>Looking up this record.</p></div>;
  if (!rec) return <div><h1>Not found</h1><p>No saved record with this ID in the system.</p><Link href="/cards">Back to Cards</Link></div>;

  function refresh() { loadRecords().then((list) => setRec(list.find((r) => r.id === params.id) || null)); }

  function onDelete() {
    if (!window.confirm('Delete this record — ' + rec.name + ' (' + rec.certNo + ')? The Card and Certificate will be removed too.')) return;
    deleteRecord(rec.id).then(() => router.push('/cards'));
  }

  function onPdf(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.type !== 'application/pdf') { setMsg('Please choose a PDF file.'); return; }
    if (file.size > 5 * 1024 * 1024) { setMsg('PDF is too large — please use a file under 5 MB.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      updateRecord(rec.id, { certificatePdf: { name: file.name, dataUrl: String(reader.result) } }).then(() => {
        setMsg('PDF certificate uploaded: ' + file.name);
        refresh();
      });
    };
    reader.readAsDataURL(file);
  }

  function printView(which) {
    setView(which);
    setTimeout(() => window.print(), 150);
  }

  const pdf = rec.certificatePdf;
  return (
    <div>
      <h1>{rec.name}</h1>
      <p className="lead">{rec.trade} · {rec.company} · {rec.certNo} · Sticker {rec.stickerNo || '—'} · Reference {rec.referenceId || '—'} · Issued {fmtDate(rec.issueDate)} · Expiry {fmtDate(rec.expiryDate)} · Examiner {rec.examiner} · Verification {verificationCode(rec)}</p>
      <div className="btn-row no-print">
        <button className={view === 'card' ? 'btn' : 'btn ghost'} onClick={() => setView('card')}>Card</button>
        <button className={view === 'certificate' ? 'btn' : 'btn ghost'} onClick={() => setView('certificate')}>Certificate</button>
        <button className="btn ghost" onClick={() => printView('card')}>Download / Print Card</button>
        <button className="btn ghost" onClick={() => printView('certificate')}>Download / Print Certificate</button>
        <Link className="btn ghost" href={'/records/' + rec.id + '/edit'}>Edit</Link>
        <button className="btn danger" onClick={onDelete}>Delete</button>
        <Link className="btn ghost" href="/cards">All Cards</Link>
        <Link className="btn ghost" href="/certificates">All Certificates</Link>
      </div>

      <div className="panel no-print" style={{ marginBottom: 20 }}>
        <h2>Certificate PDF &amp; verification</h2>
        <p>Verification link: <a href={verificationUrl(rec)} target="_blank" rel="noreferrer">{verificationUrl(rec)}</a>
          {' '}<button className="btn ghost" type="button" onClick={() => { navigator.clipboard && navigator.clipboard.writeText(verificationUrl(rec)); setMsg('Verification link copied.'); }}>Copy link</button>
        </p>
        {pdf ? (
          <p>Uploaded PDF: <a href={pdf.dataUrl} download={pdf.name}>{pdf.name}</a>
            {' '}<button className="btn ghost" type="button" onClick={() => { updateRecord(rec.id, { certificatePdf: null }).then(() => { setMsg('PDF removed.'); refresh(); }); }}>Remove PDF</button>
          </p>
        ) : (
          <p>No PDF certificate uploaded yet.</p>
        )}
        <label>Upload PDF Certificate
          <input type="file" accept="application/pdf" onChange={onPdf} style={{ display: 'block', marginTop: 8 }} />
        </label>
        {msg && <p style={{ marginTop: 10 }}>{msg}</p>}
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
