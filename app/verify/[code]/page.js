'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { VerificationCertificate, printVerificationResult } from '../../../components/VerificationCertificate';

export default function VerifyPage({ params }) {
  const router = useRouter();
  const [rec, setRec] = useState(undefined); // undefined = loading, null = not found
  const [code, setCode] = useState('');
  useEffect(() => {
    const wanted = decodeURIComponent(params.code || '').trim();
    // Server-side lookup: returns only this record's displayed fields,
    // never the whole register (audit F3).
    fetch('/api/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: wanted }),
    })
      .then((r) => (r.ok ? r.json().catch(() => null) : null))
      .then((j) => setRec((j && j.record) || null))
      .catch(() => setRec(null));
  }, [params.code]);

  if (rec === undefined) return (
    <div style={{ maxWidth: 880, margin: '0 auto', padding: '48px 20px', textAlign: 'center', fontFamily: 'Arial, Helvetica, sans-serif' }}>
      <h1 style={{ color: '#08274c', fontSize: 26 }}>Verifying…</h1>
      <p style={{ color: '#5b6b82' }}>Looking up this certificate.</p>
    </div>
  );

  return (
    <div style={{ maxWidth: 880, margin: '0 auto', padding: '36px 20px 56px', fontFamily: 'Arial, Helvetica, sans-serif' }}>
      <div style={{ textAlign: 'center', marginBottom: 22 }}>
        <h1 style={{ margin: 0, color: '#08274c', fontSize: 30, fontWeight: 900, letterSpacing: '.02em' }}>Certificate Verification</h1>
        <p style={{ margin: '10px auto 0', maxWidth: 640, color: '#5b6b82', fontSize: 14.5, lineHeight: 1.55 }}>Gulf Technical Inspection — scan the QR code on a Card or Certificate, or open its verification link, to see the result here. No login needed.</p>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (code.trim()) router.push('/verify/' + encodeURIComponent(code.trim().toUpperCase())); }}
        style={{ display: 'flex', gap: 10, flexWrap: 'wrap', background: '#fff', border: '1px solid #dce7f5', borderRadius: 14, padding: 14, boxShadow: '0 8px 24px rgba(8,39,76,.08)', marginBottom: 24 }}>
        <input type="text" value={code} placeholder="Check a verification code — e.g. GTI-IRC2000000" onChange={(e) => setCode(e.target.value)}
          style={{ flex: 1, minWidth: 240, fontSize: 15, padding: '12px 14px', border: '1px solid #c9d8ec', borderRadius: 10, outline: 'none', color: '#10233f' }} />
        <button type="submit" style={{ background: 'linear-gradient(90deg,#08274c,#0a3a73)', color: '#fff', border: 'none', borderBottom: '3px solid #c9a227', borderRadius: 10, padding: '12px 30px', fontSize: 15, fontWeight: 900, letterSpacing: '.04em', cursor: 'pointer' }}>Verify</button>
      </form>

      {!rec && (
        <div style={{ background: '#fdecea', border: '1px solid #f5c6c0', borderLeft: '5px solid #b42318', borderRadius: 14, padding: '18px 22px' }}>
          <h2 style={{ margin: 0, color: '#8a1f16', fontSize: 19 }}>Not found</h2>
          <p style={{ margin: '8px 0 0', color: '#5b3a36', fontSize: 14.5, lineHeight: 1.55 }}>No card or certificate was found for code <strong>{decodeURIComponent(params.code || '')}</strong> in this system. Please check the code and try again, or contact Gulf Technical Inspection at +966 50 962 4697 / info@gulftechnicalinspection.com.</p>
        </div>
      )}

      {rec && (
        <div>
          <VerificationCertificate record={rec} />
          <p style={{ marginTop: 18, textAlign: 'center' }}>
            <button type="button" onClick={() => printVerificationResult()}
              style={{ background: 'linear-gradient(90deg,#08274c,#0a3a73)', color: '#fff', border: 'none', borderBottom: '3px solid #c9a227', borderRadius: 10, padding: '12px 34px', fontSize: 15, fontWeight: 900, letterSpacing: '.04em', cursor: 'pointer' }}>Print result</button>
          </p>
        </div>
      )}
    </div>
  );
}
