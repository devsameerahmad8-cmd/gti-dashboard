'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { fmtDate, verificationCode, verificationUrl, isWelder } from '../lib/store';

export function Qr({ text, size = 120 }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    QRCode.toDataURL(text, { width: size, margin: 1 }).then(setSrc).catch(() => setSrc(''));
  }, [text, size]);
  if (!src) return <div style={{ width: size, height: size, background: '#eee', display: 'grid', placeItems: 'center', fontSize: 11, color: '#666' }}>QR</div>;
  return <img src={src} alt={'QR code for ' + text} width={size} height={size} />;
}

function Silhouette() {
  // Suited-person placeholder, like the reference card: grey face, dark
  // navy hair and suit, white shirt and tie. No external image.
  return (
    <svg viewBox="0 0 200 250" width="100%" height="100%" role="img" aria-label="No photo uploaded" preserveAspectRatio="xMidYMid slice">
      <rect width="200" height="250" fill="#dbe9f5" />
      <ellipse cx="100" cy="96" rx="44" ry="54" fill="#b9c4cf" />
      <ellipse cx="56" cy="98" rx="8" ry="14" fill="#b9c4cf" />
      <ellipse cx="144" cy="98" rx="8" ry="14" fill="#b9c4cf" />
      <path d="M52 92 Q50 34 100 32 Q150 34 148 92 Q146 66 128 58 Q140 78 132 84 Q128 56 100 54 Q72 56 68 84 Q60 78 72 58 Q54 66 52 92 Z" fill="#2b3a4a" />
      <path d="M100 150 L100 250 L20 250 Q22 196 58 176 Q82 164 100 150 Z" fill="#1f3350" />
      <path d="M100 150 L100 250 L180 250 Q178 196 142 176 Q118 164 100 150 Z" fill="#1f3350" />
      <path d="M82 158 L100 250 L118 158 L108 150 L92 150 Z" fill="#ffffff" />
      <path d="M94 160 L106 160 L110 176 L100 214 L90 176 Z" fill="#16233a" />
      <rect x="78" y="150" width="44" height="10" fill="#c3d2e0" />
    </svg>
  );
}

export function CardView({ rec }) {
  const rows = [
    ['CARD NO:', verificationCode(rec)],
    ['NAME:', rec.name],
    ['IQAMA / ID NO:', rec.iqama],
    ['CERTIFIED:', (rec.trade || '').toUpperCase()],
    ['ISSUED ON:', fmtDate(rec.issueDate)],
    ['VALID UNTIL:', fmtDate(rec.expiryDate)],
  ];
  return (
    <div className="idcard">
      <div className="idcard-head">
        <LogoImg src="/card-logos/gti-shield.png" alt="GTI shield" label="GTI" className="idcard-head-shield" />
        <div className="idcard-head-div" />
        <span className="idcard-head-title">Gulf Technical Inspection</span>
        <div className="idcard-head-swoosh" />
      </div>
      <div className="idcard-banner">OPERATOR COMPETENCY ID CARD</div>
      <div className="idcard-body">
        <div className="idcard-photo">
          {rec.photo
            ? <img src={rec.photo} alt={'Photo of ' + rec.name} />
            : <Silhouette />}
        </div>
        <div className="idcard-fields">
          {rows.map(([label, value]) => (
            <div className="idcard-row" key={label}>
              <span className="idcard-label">{label}</span>
              <span className="idcard-value">{value}</span>
            </div>
          ))}
        </div>
        <div className="idcard-qr">
          <Qr text={verificationUrl(rec)} size={104} />
          <div className="idcard-qr-code">{verificationCode(rec)}</div>
        </div>
      </div>
      <div className="idcard-foot">
        <span>Verify this card with Gulf Technical Inspection</span>
        <span className="idcard-foot-sep" />
        <span><strong>Gulf Technical Inspection | GTI</strong></span>
      </div>
    </div>
  );
}

/**
 * Front of the welder card — same GTI card shell as the operator card,
 * with the welder's qualification fields instead of the operator ones.
 * The card is small, so it shows the 10 fields that identify the welder
 * and the qualification; the remaining welder fields (Company, AWS
 * Standard, Testing W.O No, P. No, Dia & Thickness, Range Qualified,
 * F. No, Joint Type, Test Method, Place of Issue, Status) are on the
 * Certificate and on the record page, not on the card front.
 */
export function WelderCardView({ rec }) {
  const rows = [
    ['CARD NO:', verificationCode(rec)],
    ['NAME:', rec.name],
    ['IQAMA / ID NO:', rec.iqama],
    ['WELDING PROCESS:', rec.weldingProcess],
    ['TEST POSITION:', rec.testPosition],
    ['POSITIONS QUALIFIED:', rec.positionsQualified],
    ['WPS NO:', rec.wpsNo],
    ['ELECTRODE CLASS:', rec.electrodeClass],
    ['ISSUED ON:', fmtDate(rec.issueDate)],
    ['VALID UNTIL:', fmtDate(rec.expiryDate)],
  ];
  return (
    <div className="idcard idcard-welder">
      <div className="idcard-head">
        <LogoImg src="/card-logos/gti-shield.png" alt="GTI shield" label="GTI" className="idcard-head-shield" />
        <div className="idcard-head-div" />
        <span className="idcard-head-title">Gulf Technical Inspection</span>
        <div className="idcard-head-swoosh" />
      </div>
      <div className="idcard-banner">WELDER COMPETENCY ID CARD</div>
      <div className="idcard-body">
        <div className="idcard-photo">
          {rec.photo
            ? <img src={rec.photo} alt={'Photo of ' + rec.name} />
            : <Silhouette />}
        </div>
        <div className="idcard-fields">
          {rows.map(([label, value]) => (
            <div className="idcard-row" key={label}>
              <span className="idcard-label">{label}</span>
              <span className="idcard-value">{value}</span>
            </div>
          ))}
        </div>
        <div className="idcard-qr">
          <Qr text={verificationUrl(rec)} size={104} />
          <div className="idcard-qr-code">{verificationCode(rec)}</div>
        </div>
      </div>
      <div className="idcard-foot">
        <span>Verify this card with Gulf Technical Inspection</span>
        <span className="idcard-foot-sep" />
        <span><strong>Gulf Technical Inspection | GTI</strong></span>
      </div>
    </div>
  );
}

function LogoImg({ src, alt, label, className }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className={'cardback-logo-fallback ' + (className || '')}>{label}</span>;
  return <img src={src} alt={alt} className={className || ''} onError={() => setFailed(true)} />;
}

function ContactIcon({ kind }) {
  const common = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (kind === 'web') return (<svg {...common}><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3c3 3.6 3 14.4 0 18" /><path d="M12 3c-3 3.6-3 14.4 0 18" /></svg>);
  if (kind === 'mail') return (<svg {...common}><rect x="2" y="4" width="20" height="16" rx="2" /><path d="M2 7l10 6L22 7" /></svg>);
  return (<svg {...common}><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.45c.9.34 1.84.57 2.8.7A2 2 0 0 1 22 16.9z" /></svg>);
}

/**
 * Back of the operator card — exactly the approved v11 design:
 * white GTI shield top left in the navy header, the approved statement
 * verbatim, contacts + Vision 2030, bottom strip with IADC, IAF, IAS,
 * LEEA and the enhanced multi-colour star, navy footer
 * "Compliant with Saudi Regulation". No QR on the back — the QR lives
 * only on the front. Logos come from /card-logos/; a missing file falls
 * back to a clean text label, never a broken image.
 */
export function CardBackView({ rec }) {
  return (
    <div className="idcard idcard-back">
      <div className="cardback-head">
        <div className="cardback-shield">
          <LogoImg src="/card-logos/gti-shield.png" alt="GTI shield" label="GTI" className="cardback-shield-img" />
        </div>
        <div className="cardback-title">OPERATOR COMPETENCY ID CARD</div>
        <div className="cardback-head-swoosh" />
      </div>
      <div className="cardback-body">
        <p className="cardback-statement">
          This card confirms that the named individual has completed the competency assessment and/or training specified on the front of this card, as recorded by <strong>Gulf Technical Inspection (GTI)</strong>. This is not a Government Issued license.
        </p>
        <div className="cardback-middle">
          <div className="cardback-contacts">
            <div><ContactIcon kind="web" /><span>gulftechnicalinspection.com</span></div>
            <div><ContactIcon kind="mail" /><span>info@gulftechnicalinspection.com</span></div>
            <div><ContactIcon kind="phone" /><span>+966 50 962 4697</span></div>
          </div>
          <div className="cardback-vision">
            <LogoImg src="/card-logos/vision-2030.svg" alt="Vision 2030 — Kingdom of Saudi Arabia" label="VISION 2030" className="cardback-vision-img" />
            <span className="cardback-vision-text">KINGDOM OF SAUDI ARABIA</span>
          </div>
        </div>
        <div className="cardback-logos">
          <div className="cardback-logo-cell"><LogoImg src="/card-logos/iadc.png" alt="IADC" label="IADC" /></div>
          <div className="cardback-logo-cell"><LogoImg src="/card-logos/iaf.png" alt="IAF — International Accreditation Forum" label="IAF" /></div>
          <div className="cardback-logo-cell"><LogoImg src="/card-logos/ias.png" alt="IAS Accredited" label="IAS" /></div>
          <div className="cardback-logo-cell"><LogoImg src="/card-logos/leea.png" alt="LEEA" label="LEEA" /></div>
          <div className="cardback-logo-cell"><LogoImg src="/card-logos/star.png" alt="Star logo" label="★" /></div>
        </div>
      </div>
      <div className="cardback-foot">
        <span>© 2025 Gulf Technical Inspection&nbsp;&nbsp;•&nbsp;&nbsp;All Rights Reserved</span>
        <span className="cardback-foot-right">Compliant with Saudi Regulation</span>
      </div>
    </div>
  );
}

/** Front + back together, for printing the whole card. */
export function CardPrint({ rec }) {
  return (
    <div className="card-print">
      {isWelder(rec) ? <WelderCardView rec={rec} /> : <CardView rec={rec} />}
      <CardBackView rec={rec} />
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

/**
 * Welder certificate — same certificate shell, but the table lists every
 * welder field from the welder form, so nothing entered there is lost.
 */
export function WelderCertificateView({ rec }) {
  const rows = [
    ['Card No.', verificationCode(rec)],
    ['Symbol / I.D No.', rec.symbolId],
    ['Iqama / ID No.', rec.iqama],
    ['Company', rec.company],
    ['AWS Standard', rec.awsStandard],
    ['Testing W.O No.', rec.testingWoNo],
    ['Welding Process', rec.weldingProcess],
    ['Type', rec.welderType],
    ['WPS No.', rec.wpsNo],
    ['P. No.', rec.pNo],
    ['Dia & Thickness', rec.diaThickness],
    ['Range Qualified', rec.rangeQualified],
    ['Test Position', rec.testPosition],
    ['Positions Qualified', rec.positionsQualified],
    ['Electrode Class', rec.electrodeClass],
    ['F. No.', rec.fNo],
    ['Joint Type', rec.jointType],
    ['Test Method', rec.testMethod],
    ['Place of Issue', rec.placeOfIssue],
    ['Sticker No.', rec.stickerNo || '—'],
    ['Reference ID', rec.referenceId || '—'],
    ['Date of Issue', fmtDate(rec.issueDate)],
    ['Expiry Date', fmtDate(rec.expiryDate)],
    ['Status', rec.status || 'Enabled'],
  ];
  return (
    <div className="cert">
      <div className="cert-inner">
        <div className="cert-kicker">Gulf Technical Inspection</div>
        <h2>Welder Qualification Certificate</h2>
        <p className="cert-line">This is to certify that</p>
        <p className="cert-name">{rec.name}</p>
        <p className="cert-line">has been assessed and found competent as a</p>
        <p className="cert-trade">Welder — {rec.weldingProcess || '—'}</p>
        <table className="cert-table">
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label}><td>{label}</td><td>{value || '—'}</td></tr>
            ))}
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
