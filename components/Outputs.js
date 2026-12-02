'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { fmtDate, verificationCode, verificationUrl } from '../lib/store';

export function Qr({ text, size = 120 }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    QRCode.toDataURL(text, { width: size, margin: 1 }).then(setSrc).catch(() => setSrc(''));
  }, [text, size]);
  if (!src) return <div style={{ width: size, height: size, background: '#eee', display: 'grid', placeItems: 'center', fontSize: 11, color: '#666' }}>QR</div>;
  return <img src={src} alt={'QR code for ' + text} width={size} height={size} />;
}

export function CardView({ rec }) {
  return (
    <div className="idcard">
      <div className="idcard-head">
        <div>
          <div className="idcard-title">Gulf Technical Inspection</div>
          <div className="idcard-sub">Operator Card</div>
        </div>
        <div className="idcard-badge">GTI</div>
      </div>
      <div className="idcard-body">
        <div className="idcard-photo">Photo</div>
        <div className="idcard-fields">
          <div><span>Name</span><strong>{rec.name}</strong></div>
          <div><span>Trade</span><strong>{rec.trade}</strong></div>
          <div><span>ID / Iqama</span><strong>{rec.iqama}</strong></div>
          <div><span>Company</span><strong>{rec.company}</strong></div>
          <div><span>Certificate No.</span><strong>{rec.certNo}</strong></div>
          <div><span>Sticker No.</span><strong>{rec.stickerNo || '—'}</strong></div>
          <div><span>Reference ID</span><strong>{rec.referenceId || '—'}</strong></div>
          <div><span>Valid Until</span><strong>{fmtDate(rec.expiryDate)}</strong></div>
        </div>
        <Qr text={verificationUrl(rec)} size={96} />
      </div>
      <div className="idcard-foot">
        <span>{verificationCode(rec)}</span>
        <span>+966 50 962 4697 · info@gulftechnicalinspection.com</span>
      </div>
    </div>
  );
}

export function CertificateView({ rec }) {
  return (
    <div className="cert">
      <div className="cert-inner">
        <div className="cert-kicker">Gulf Technical Inspection</div>
        <h2>Certificate of Competence</h2>
        <p className="cert-line">This is to certify that</p>
        <p className="cert-name">{rec.name}</p>
        <p className="cert-line">has been assessed and found competent as a</p>
        <p className="cert-trade">{rec.trade}</p>
        <table className="cert-table">
          <tbody>
            <tr><td>ID / Iqama No.</td><td>{rec.iqama}</td></tr>
            <tr><td>Employee No.</td><td>{rec.employeeNo}</td></tr>
            <tr><td>Company</td><td>{rec.company}</td></tr>
            <tr><td>Certificate No.</td><td>{rec.certNo}</td></tr>
            <tr><td>Sticker No.</td><td>{rec.stickerNo || '—'}</td></tr>
            <tr><td>Reference ID</td><td>{rec.referenceId || '—'}</td></tr>
            <tr><td>Date of Issue</td><td>{fmtDate(rec.issueDate)}</td></tr>
            <tr><td>Expiry Date</td><td>{fmtDate(rec.expiryDate)}</td></tr>
          </tbody>
        </table>
        <div className="cert-bottom">
          <div className="cert-sign">
            <div className="cert-signature">Mehtab Ur Rahman</div>
            <div className="cert-sign-label">Examiner — {rec.examiner}</div>
            <div className="cert-sign-note">Signature (permanent)</div>
          </div>
          <div className="cert-qr">
            <Qr text={verificationUrl(rec)} size={110} />
            <div>{verificationCode(rec)}</div>
            <div className="cert-verify">Verify at gulftechnicalinspection.com</div>
          </div>
        </div>
      </div>
    </div>
  );
}
