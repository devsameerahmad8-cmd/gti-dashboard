'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { loadRecords, fmtDate, verificationCode, verificationUrl, isExpired } from '../../../lib/store';
import { Qr } from '../../../components/Outputs';

export default function VerifyPage({ params }) {
  const router = useRouter();
  const [rec, setRec] = useState(undefined); // undefined = loading, null = not found
  const [code, setCode] = useState('');
  useEffect(() => {
    const wanted = decodeURIComponent(params.code || '').trim().toUpperCase();
    loadRecords().then((list) => {
      const found = list.find((r) =>
        verificationCode(r).toUpperCase() === wanted || r.certNo.toUpperCase() === wanted
      ) || null;
      setRec(found);
    });
  }, [params.code]);

  if (rec === undefined) return <div><h1>Verifying…</h1><p>Looking up this certificate.</p></div>;

  return (
    <div>
      <h1>Certificate Verification</h1>
      <p className="lead">Gulf Technical Inspection — scan the QR code on a Card or Certificate, or open its verification link, to see the result here. No login needed.</p>
      <form className="form" style={{ display: 'block', maxWidth: 760, marginBottom: 20 }} onSubmit={(e) => { e.preventDefault(); if (code.trim()) router.push('/verify/' + encodeURIComponent(code.trim().toUpperCase())); }}>
        <label>Check a verification code
          <input type="text" value={code} placeholder="e.g. GTI-IRC2633456" onChange={(e) => setCode(e.target.value)} />
        </label>
        <div style={{ marginTop: 12 }}><button className="btn" type="submit">Verify</button></div>
      </form>

      {!rec && (
        <div className="panel" style={{ borderLeft: '4px solid #b42318' }}>
          <h2>Not found</h2>
          <p>No card or certificate was found for code <strong>{decodeURIComponent(params.code || '')}</strong> in this system. Please check the code and try again, or contact Gulf Technical Inspection at +966 50 962 4697 / info@gulftechnicalinspection.com.</p>
        </div>
      )}

      {rec && (
        <div>
          <div className="panel" style={{ borderLeft: '4px solid #067647', marginBottom: 20 }}>
            <h2>✓ Verified — card verified successfully</h2>
            <p>This certificate is genuine and was issued by Gulf Technical Inspection.</p>
            {isExpired(rec) && <p><strong>Note: this certificate has expired</strong> (expiry {fmtDate(rec.expiryDate)}).</p>}
          </div>
          <div className="panel" style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 260 }}>
              <table className="cert-table" style={{ margin: 0 }}>
                <tbody>
                  <tr><td>Name</td><td><strong>{rec.name}</strong></td></tr>
                  <tr><td>Trade</td><td>{rec.trade}</td></tr>
                  <tr><td>Company</td><td>{rec.company}</td></tr>
                  <tr><td>ID / Iqama No.</td><td>{rec.iqama}</td></tr>
                  <tr><td>Employee No.</td><td>{rec.employeeNo}</td></tr>
                  <tr><td>Certificate No.</td><td>{rec.certNo}</td></tr>
                  <tr><td>Sticker No.</td><td>{rec.stickerNo || '—'}</td></tr>
                  <tr><td>Reference ID</td><td>{rec.referenceId || '—'}</td></tr>
                  <tr><td>Date of Issue</td><td>{fmtDate(rec.issueDate)}</td></tr>
                  <tr><td>Expiry Date</td><td>{fmtDate(rec.expiryDate)}</td></tr>
                  <tr><td>Examiner</td><td>{rec.examiner}</td></tr>
                  <tr><td>City</td><td>{rec.city}</td></tr>
                  <tr><td>Verification Code</td><td>{verificationCode(rec)}</td></tr>
                </tbody>
              </table>
              {rec.certificatePdf && rec.certificatePdf.dataUrl ? (
                <p style={{ marginTop: 16 }}><a className="btn" href={rec.certificatePdf.dataUrl} download={rec.certificatePdf.name}>Operator Certificate — View / Download PDF</a></p>
              ) : (
                <p style={{ marginTop: 16 }}><a className="btn" href={'/records/' + rec.id + '?view=certificate'}>Operator Certificate</a>{' '}
                  <span style={{ fontSize: 13, color: '#667085' }}>Opens the certificate view for this record.</span></p>
              )}
            </div>
            <div style={{ textAlign: 'center' }}>
              <Qr text={verificationUrl(rec)} size={140} />
              <div style={{ fontSize: 12, fontWeight: 700, marginTop: 6 }}>{verificationCode(rec)}</div>
              <div style={{ fontSize: 12, color: '#667085', marginTop: 6 }}>This QR opens verification on<br />gulftechnicalinspection.com</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
