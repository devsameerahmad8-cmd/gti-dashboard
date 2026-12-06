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

function QrWithLogo({ text, size = 200 }) {
  // QR with the GTI shield in the centre, like the card in the photo
  // Sameer sent. The shield sits on a small white patch so the code
  // stays readable. Encodes the plain verification URL (no code in the
  // link) — scanning just opens the verification page.
  const [qrSrc, setQrSrc] = useState('');
  useEffect(() => {
    QRCode.toDataURL(text, { width: size, margin: 1 }).then(setQrSrc).catch(() => setQrSrc(''));
  }, [text, size]);
  if (!qrSrc) return <div className="ih-qr-wrap ih-qr-missing">QR</div>;
  return (
    <div className="ih-qr-wrap">
      <img src={qrSrc} alt={'QR code for ' + text} />
      <span className="ih-qr-centre"><img src="/card-logos/gti-shield.png" alt="" aria-hidden="true" /></span>
    </div>
  );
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

// Examiner signature in the bottom row of the card front (Haris design).
// The name comes from the record's examiner field; the signature comes
// from the record's examinerSignature field (an uploaded image).
// Priority: an uploaded signature for this record wins; otherwise Mehtab
// Ur Rahman gets his saved signature image, and Engr. Ziad gets his
// (cropped from the card photo Sameer sent, public/card-logos/
// examiner-signature-ziad.png); any other examiner without an uploaded
// signature is shown in script text instead.
function ExaminerSignature({ rec }) {
  const name = (rec.examiner || '').trim();
  const uploaded = (rec.examinerSignature || '').trim();
  const plain = name.toLowerCase().replace(/^engr\.?\s*/, '').trim();
  const isMehtab = plain === 'mehtab ur rahman';
  const isZiad = plain === 'ziad';
  const sigSrc = uploaded
    || (isMehtab ? '/card-logos/examiner-signature-mehtab.png' : '')
    || (isZiad ? '/card-logos/examiner-signature-ziad.png' : '');
  return (
    <>
      {sigSrc
        ? <img src={sigSrc} alt={'Signature of ' + name} className="ih-examiner-signature" />
        : <div className="ih-examiner-script">{name || '\u2014'}</div>}
      <div className="ih-examiner-label">Examiner: {name || '\u2014'}</div>
    </>
  );
}

/**
 * Front of the GTI card — the design from the photo Sameer sent
 * (Muhammad Haris, Rigger Level II): blue/white, GTI shield header,
 * fields on the left with the photo on the right, QR + certificate
 * dates + examiner signature in the bottom row, trade banner at the
 * bottom. Every value comes from the record — nothing is hard-coded
 * to the sample. Card size is exactly 85.6 x 54 mm (CR80), on screen
 * and in print, so printing looks the same as the website.
 */

/* --- Wave artwork traced from the original card photos (2026-12-06) ---
   Colours sampled with PIL from image-f9c3910a.png / image-b6471ecd.png:
   bright sky #22aafe / #0096f0, royal #0f5ce8, mid #0177d9 / #01479f,
   deep navy #003a77 / #00378d / #002f65, pale header #eaf3fc.
   Bottom wave top edge: measured per column (two troughs, deepest 3.4 mm
   below the banner, rising to 0.5 mm at the right edge) and smoothed with
   Catmull-Rom. Top-right wave: lower edge sampled the same way, sweeping
   from 1.2 mm down at 68% width to 5.2 mm at the right edge. Inline SVG
   (not clip-path) so WeasyPrint renders it the same as a browser. --- */
function TopWave() {
  return (<svg className="ih-topwave" viewBox="0 0 176 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="ihTopWave" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="176" y2="100"><stop offset="0" stopColor="#0096f0" /><stop offset="1" stopColor="#0f5ce8" /></linearGradient></defs>
          <path d="M0,12 C50,16 90,24 120,33 C145,40 165,46 176,52 L176,0 L0,0 Z" fill="url(#ihTopWave)" />
          <path d="M0,16 C50,20 90,28 120,37 C145,44 165,48 176,54 L176,60 C160,54 140,48 115,40 C85,31 45,24 0,20 Z" fill="#0177d9" opacity=".9" />
          <path d="M118,0 H176 V16 C162,11 140,5 118,0 Z" fill="#0a2a5e" />
          <path d="M176,0 L176,18 C140,26 100,38 62,56 L34,50 C84,32 132,16 176,0 Z" fill="#ffffff" opacity=".85" />
        </svg>
  );
}

function TradeBannerSvg() {
  return (<svg className="ih-trade-svg" viewBox="0 0 856 44" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="ihBannerGrad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="856" y2="0"><stop offset="0" stopColor="#003a77" /><stop offset=".5" stopColor="#004391" /><stop offset="1" stopColor="#004596" /></linearGradient></defs>
          <path d="M0,0 L95,0 L60,44 L0,44 Z" fill="#14a3f9" />
          <path d="M95,0 L760,0 L725,44 L60,44 Z" fill="url(#ihBannerGrad)" />
          <path d="M760,0 L856,0 L856,44 L725,44 Z" fill="#14a3f9" />
          <rect x="0" y="0" width="856" height="2.5" fill="#22aafe" opacity=".55" />
        </svg>
  );
}

function BottomWave({ prefix }) {
  return (<svg className="ih-wave" viewBox="0 0 856 55" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${prefix}Deep`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="856" y2="0"><stop offset="0" stopColor="#086fce" /><stop offset=".45" stopColor="#00378d" /><stop offset="1" stopColor="#0263c9" /></linearGradient>
        <linearGradient id={`${prefix}Bright`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="856" y2="0"><stop offset="0" stopColor="#22aafe" /><stop offset=".55" stopColor="#0096f0" /><stop offset="1" stopColor="#0f5ce8" /></linearGradient>
      </defs>
      <path d="M0,17 C2.2,17.0 6.3,15.0 13,17 C19.7,19.0 31.0,25.8 40,29 C49.0,32.2 58.0,34.5 67,36 C76.0,37.5 85.2,37.7 94,38 C102.8,38.3 111.2,37.3 120,38 C128.8,38.7 138.0,41.5 147,42 C156.0,42.5 165.0,41.5 174,41 C183.0,40.5 192.2,39.8 201,39 C209.8,38.2 218.2,36.7 227,36 C235.8,35.3 245.0,35.7 254,35 C263.0,34.3 270.0,32.7 281,32 C292.0,31.3 306.8,31.3 320,31 C333.2,30.7 346.7,30.5 360,30 C373.3,29.5 386.5,28.5 400,28 C413.5,27.5 429.7,26.8 441,27 C452.3,27.2 459.0,28.3 468,29 C477.0,29.7 486.2,30.0 495,31 C503.8,32.0 512.2,33.8 521,35 C529.8,36.2 539.0,37.2 548,38 C557.0,38.8 566.0,40.3 575,40 C584.0,39.7 593.2,36.0 602,36 C610.8,36.0 619.2,39.3 628,40 C636.8,40.7 646.0,41.5 655,40 C664.0,38.5 673.0,31.7 682,31 C691.0,30.3 700.2,35.7 709,36 C717.8,36.3 721.5,34.7 735,33 C748.5,31.3 772.0,29.3 790,26 C808.0,22.7 832.0,15.2 843,13 C854.0,10.8 853.8,13.0 856,13 L856,55 L0,55 Z" fill={`url(#${prefix}Deep)`} />
      <path d="M0,9 C2.2,9.0 6.3,7.0 13,9 C19.7,11.0 31.0,17.8 40,21 C49.0,24.2 58.0,26.5 67,28 C76.0,29.5 85.2,29.7 94,30 C102.8,30.3 111.2,29.3 120,30 C128.8,30.7 138.0,33.5 147,34 C156.0,34.5 165.0,33.5 174,33 C183.0,32.5 192.2,31.8 201,31 C209.8,30.2 218.2,28.7 227,28 C235.8,27.3 245.0,27.7 254,27 C263.0,26.3 270.0,24.7 281,24 C292.0,23.3 306.8,23.3 320,23 C333.2,22.7 346.7,22.5 360,22 C373.3,21.5 386.5,20.5 400,20 C413.5,19.5 429.7,18.8 441,19 C452.3,19.2 459.0,20.3 468,21 C477.0,21.7 486.2,22.0 495,23 C503.8,24.0 512.2,25.8 521,27 C529.8,28.2 539.0,29.2 548,30 C557.0,30.8 566.0,32.3 575,32 C584.0,31.7 593.2,28.0 602,28 C610.8,28.0 619.2,31.3 628,32 C636.8,32.7 646.0,33.5 655,32 C664.0,30.5 673.0,23.7 682,23 C691.0,22.3 700.2,27.7 709,28 C717.8,28.3 721.5,26.7 735,25 C748.5,23.3 772.0,21.3 790,18 C808.0,14.7 832.0,7.2 843,5 C854.0,2.8 853.8,5.0 856,5 L856,17 C853.8,17.0 854.0,14.8 843,17 C832.0,19.2 808.0,26.7 790,30 C772.0,33.3 748.5,35.3 735,37 C721.5,38.7 717.8,40.3 709,40 C700.2,39.7 691.0,34.3 682,35 C673.0,35.7 664.0,42.5 655,44 C646.0,45.5 636.8,44.7 628,44 C619.2,43.3 610.8,40.0 602,40 C593.2,40.0 584.0,43.7 575,44 C566.0,44.3 557.0,42.8 548,42 C539.0,41.2 529.8,40.2 521,39 C512.2,37.8 503.8,36.0 495,35 C486.2,34.0 477.0,33.7 468,33 C459.0,32.3 452.3,31.2 441,31 C429.7,30.8 413.5,31.5 400,32 C386.5,32.5 373.3,33.5 360,34 C346.7,34.5 333.2,34.7 320,35 C306.8,35.3 292.0,35.3 281,36 C270.0,36.7 263.0,38.3 254,39 C245.0,39.7 235.8,39.3 227,40 C218.2,40.7 209.8,42.2 201,43 C192.2,43.8 183.0,44.5 174,45 C165.0,45.5 156.0,46.5 147,46 C138.0,45.5 128.8,42.7 120,42 C111.2,41.3 102.8,42.3 94,42 C85.2,41.7 76.0,41.5 67,40 C58.0,38.5 49.0,36.2 40,33 C31.0,29.8 19.7,23.0 13,21 C6.3,19.0 2.2,21.0 0,21 Z" fill={`url(#${prefix}Bright)`} />
    </svg>
  );
}

export function CardView({ rec }) {
  const trade = (rec.trade || '').toUpperCase();
  return (
    <div className="idcard-haris">
      <div className="ih-head">
        <img src="/card-logos/gti-shield.png" alt="GTI shield" className="ih-shield" />
        <div className="ih-head-div" />
        <div className="ih-head-text">
          <div className="ih-title">GULF TECHNICAL INSPECTION (GTI)</div>
          <div className="ih-sub">INSPECTION <span>|</span> TRAINING <span>|</span> CERTIFICATION</div>
        </div>
        <TopWave />
      </div>
      <div className="ih-body">
        <img src="/card-logos/gti-shield.png" alt="" aria-hidden="true" className="ih-watermark" />
        <div className="ih-fields">
          <div className="ih-field"><span className="ih-label">Name:</span><span className="ih-value ih-value-name">{rec.name}</span></div>
          <div className="ih-field"><span className="ih-label">Iqama / Passport / ID No.:</span><span className="ih-value">{rec.iqama}</span></div>
          <div className="ih-field"><span className="ih-label">Employee No.:</span><span className="ih-value">{rec.employeeNo || 'NA'}</span></div>
          <div className="ih-field"><span className="ih-label">Co. Name:</span><span className="ih-value">{rec.company}</span></div>
        </div>
        <div className="ih-photo">
          {rec.photo
            ? <img src={rec.photo} alt={'Photo of ' + rec.name} />
            : <Silhouette />}
        </div>
      </div>
      <div className="ih-bottom">
        <div className="ih-qr"><QrWithLogo text={verificationUrl(rec)} size={200} /></div>
        <div className="ih-cert">
          <div className="ih-field"><span className="ih-label">Certificate No.:</span><span className="ih-value">{rec.certNo}</span></div>
          <div className="ih-field"><span className="ih-label">Date of Issue:</span><span className="ih-value ih-value-date">{fmtDate(rec.issueDate).replaceAll('/', '-')}</span></div>
          <div className="ih-field"><span className="ih-label">Expiry Date:</span><span className="ih-value ih-value-date">{fmtDate(rec.expiryDate).replaceAll('/', '-')}</span></div>
        </div>
        <div className="ih-examiner"><ExaminerSignature rec={rec} /></div>
      </div>
      <div className="ih-trade"><TradeBannerSvg /><span className="ih-trade-text">{trade}</span></div>
      <BottomWave prefix="F" />
    </div>
  );
}

/**
 * Front of the welder card — same GTI card shell and same field layout
 * as the operator card above (one design for every card), with the
 * welder's own values. The welder qualification fields (Welding
 * Process, Test Position, WPS No, Electrode Class, AWS Standard, etc.)
 * are on the Certificate and on the record page, not on the card front.
 */
export function WelderCardView({ rec }) {
  return <CardView rec={rec} />;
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
/**
 * Back of the GTI card — the design from the photo Sameer sent:
 * training line on top, LEEA / IAS / IAF / IADC / Vision 2030 logos,
 * navy contact bar, "Statement" tab with the statement box and the
 * "not a Government Issued license" pill. No QR on the back, no
 * "Inspected by" line, no card number / name, no "Compliant with
 * Saudi Regulation" footer — this back replaces the old v11 back.
 * The trade in the top line comes from the record.
 */
export function CardBackView({ rec }) {
  const trade = (rec.trade || '').toUpperCase();
  return (
    <div className="idcard-haris idcard-haris-back">
      <p className="ihb-top">The holder of this card has successfully completed the training session in <strong>{trade}</strong>.</p>
      <div className="ihb-logos">
        <div className="ihb-logo-cell"><LogoImg src="/card-logos/leea.png" alt="LEEA" label="LEEA" /></div>
        <div className="ihb-logo-cell"><LogoImg src="/card-logos/ias.png" alt="IAS Accredited Training Agency" label="IAS" /></div>
        <div className="ihb-logo-cell"><LogoImg src="/card-logos/iaf.png" alt="IAF — International Accreditation Forum" label="IAF" /></div>
        <div className="ihb-logo-cell"><LogoImg src="/card-logos/iadc.png" alt="IADC" label="IADC" /></div>
        <div className="ihb-logo-cell ihb-logo-vision">{/* vision-2030-card.png is cropped from the card photo Sameer sent: the vector vision-2030.svg does not render in print/PDF renderers. */}<LogoImg src="/card-logos/vision-2030-card.png" alt="Vision 2030 — Kingdom of Saudi Arabia" label="VISION 2030" /></div>
      </div>
      <div className="ihb-contacts">
        <div className="ihb-contact"><ContactIcon kind="web" /><span className="ihb-contact-text"><strong>Website:</strong><span>gulftechnicalinspection.com</span></span></div>
        <div className="ihb-contact"><ContactIcon kind="phone" /><span className="ihb-contact-text"><strong>Phone:</strong><span>+966 50 962 4697</span></span></div>
        <div className="ihb-contact"><ContactIcon kind="mail" /><span className="ihb-contact-text"><strong>Email:</strong><span>info@gulftechnicalinspection.com</span></span></div>
      </div>
      <div className="ihb-statement-tab">Statement</div>
      <div className="ihb-statement-box">
        <p>This card confirms that the named individual has completed the competency assessment and/or training specified on the front of this card, as recorded by Gulf Technical Inspection (GTI).</p>
        <div className="ihb-notgov">This is not a Government Issued license.</div>
      </div>
      <BottomWave prefix="B" />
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
