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
      <div className="ih-examiner-label"><span>Examiner:</span> {name || '\u2014'}</div>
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

/* --- Wave artwork traced from the original card photos (2026-12-06, exact-match pass) ---
   Colours sampled with PIL from image-f9c3910a.png / image-b6471ecd.png:
   bright sky #22aafe / #0096f0, royal #0f5ce8, mid #0177d9 / #01479f,
   deep navy #003a77 / #00378d / #002f65, pale header #eaf3fc.
   Bottom wave top edge: measured per column (two troughs, deepest 3.4 mm
   below the banner, rising to 0.5 mm at the right edge) and smoothed with
   Catmull-Rom. Top-right wave: lower edge sampled the same way, sweeping
   from 1.2 mm down at 68% width to 5.2 mm at the right edge. Inline SVG
   (not clip-path) so WeasyPrint renders it the same as a browser. --- */
function TopWave({ uid = 'a' }) {
  // Header-only exact pass 2026-12-06, round 2: the smooth-curve version
  // bowed right at the top (edge at 70.9mm where the photo has 67.0mm)
  // and the swoosh read as a horizontal stripe. The ribbon edge is now
  // straight segments through the measured points (67.0,0.6), (70.1,1.6),
  // (77.4,3.0), (79.8,4.4), (82.0,5.7), (83.9,7.1), (85.3,8.5) mm —
  // at print size the 1.5mm segments read as a smooth curve. Gradient
  // runs deep #0443ca at the corner to bright #0096f0 at the lower edge
  // (sampled). The white swoosh is a thin diagonal streak parallel to
  // the ribbon, fading in from transparent at its (52.5,9.8) tip, not a
  // horizontal band; the pale block under it is removed.
  return (<svg className="ih-topwave" viewBox="0 0 356 132" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id={'ihTopWave-' + uid} gradientUnits="userSpaceOnUse" x1="356" y1="0" x2="200" y2="85"><stop offset="0" stopColor="#0443ca" /><stop offset="1" stopColor="#0096f0" /></linearGradient>
          <linearGradient id={'ihBand-' + uid} gradientUnits="userSpaceOnUse" x1="280" y1="88" x2="356" y2="132"><stop offset="0" stopColor="#8ec9f5" /><stop offset="1" stopColor="#d3e8f8" /></linearGradient>
          <linearGradient id={'ihSwoosh-' + uid} gradientUnits="userSpaceOnUse" x1="25" y1="0" x2="356" y2="0"><stop offset="0" stopColor="#ffffff" stopOpacity="0" /><stop offset=".55" stopColor="#ffffff" stopOpacity=".55" /><stop offset="1" stopColor="#ffffff" stopOpacity=".95" /></linearGradient></defs>
          <path d="M170,0 L356,0 L356,85 L339,71 L320,57 L298,44 L274,30 L201,16 L170,0 Z" fill={'url(#ihTopWave-' + uid + ')'} />
          <path d="M328,0 L356,0 L356,30 C348,20 338,9 328,0 Z" fill="#120697" opacity=".95" />
          <path d="M25,100 C140,93 260,95 356,101 L356,109 C260,104 140,102 25,108 Z" fill={'url(#ihSwoosh-' + uid + ')'} />
          <path d="M280,88 C300,95 330,100 356,104 L356,132 L295,132 C305,118 300,100 280,88 Z" fill={'url(#ihBand-' + uid + ')'} />
        </svg>
  );
}

function TradeBannerSvg({ uid = 'a' }) {
  return (<svg className="ih-trade-svg" viewBox="0 0 856 42" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id={'ihBannerGrad-' + uid} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="856" y2="0"><stop offset="0" stopColor="#00489e" /><stop offset=".5" stopColor="#03417b" /><stop offset="1" stopColor="#0157b4" /></linearGradient></defs>
          <path d="M0,0 L95,0 L55,42 L0,42 Z" fill="#0ea9fb" />
          <path d="M95,0 L761,0 L818,42 L55,42 Z" fill={'url(#ihBannerGrad-' + uid + ')'} />
          <path d="M761,0 L856,0 L856,42 L818,42 Z" fill="#0ea9fb" />
        </svg>
  );
}

// Bottom waves are cropped DIRECTLY from the reference photos
// (wave-front.png: front strip y787-839, 3.4mm; wave-back.png: back
// strip y755-839, 5.5mm) — the traced SVG waves were never as close as
// the photo itself. Decorative only; no text sits on them.
function BottomWave({ back }) {
  return (<img className={'ih-wave' + (back ? ' ih-wave-back' : '')} src={back ? '/card-logos/wave-back.png' : '/card-logos/wave-front.png'} alt="" aria-hidden="true" />);
}

export function CardView({ rec, uid = 'a' }) {
  const trade = (rec.trade || '').toUpperCase();
  return (
    <div className="idcard-haris">
      <div className="ih-head">
        <img src="/card-logos/gti-shield-ref.png" alt="GTI shield" className="ih-shield" />
        <div className="ih-head-div" />
        <div className="ih-head-text">
          <div className="ih-title">GULF TECHNICAL INSPECTION (GTI)</div>
          <div className="ih-sub">INSPECTION <span>|</span> TRAINING <span>|</span> CERTIFICATION</div>
        </div>
        <TopWave uid={uid} />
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
      <div className="ih-trade"><TradeBannerSvg uid={uid} /><span className="ih-trade-text">{trade}</span></div>
      <BottomWave />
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
export function WelderCardView({ rec, uid = 'a' }) {
  return <CardView rec={rec} uid={uid} />;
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
  return (<svg {...common} fill="currentColor" stroke="none"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>);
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
function StatementBoxFrame() {
  // Border with a GAP at the top where the Statement tab sits — exactly
  // like the reference crop: a visible #9acbf3 outline on the left,
  // right and bottom, and on the top edge either side of the tab, but NO
  // straight line across the top behind/through the tab. The old full
  // CSS border drew that line and it showed through at the tab's angled
  // ends. Units are 0.1mm: box 834 x 137, corner radius 20, stroke 5
  // (0.5mm). Gap 306-528 is the tab's width at the box top edge
  // (22.2mm, centred), so each top segment ends where the tab's angled
  // side crosses the top edge.
  return (<svg className="ihb-statement-frame" viewBox="0 0 834 137" preserveAspectRatio="none" aria-hidden="true"><path d="M306,2.5 L22.5,2.5 A20,20 0 0 0 2.5,22.5 L2.5,114.5 A20,20 0 0 0 22.5,134.5 L811.5,134.5 A20,20 0 0 0 831.5,114.5 L831.5,22.5 A20,20 0 0 0 811.5,2.5 L528,2.5" fill="none" stroke="#9acbf3" strokeWidth="5" /></svg>);
}

function StatementTab({ uid = 'a' }) {
  // Inline SVG (not clip-path): WeasyPrint 70 ignores clip-path, so a CSS
  // tab would render as a rectangle in the PDF. The SVG keeps the angled
  // sides in the browser AND in print. Gradient uses userSpaceOnUse (see
  // the wave comment above).
  // Cut measured from the back photo 2026-12-06: top 25.0mm wide, bottom
  // 21.25mm, 3.0mm tall; left cut 1.75mm, right cut 2.0mm (both slant
  // inward going down, ~30-34 deg from vertical). "Statement" 9pt
  // (cap 2.24mm), letter-spaced to 19.1mm wide, centred.
  return (<svg className="ihb-statement-tab" viewBox="0 0 250 30" aria-hidden="true">
          <defs><linearGradient id={'ihbTabGrad-' + uid} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="250" y2="0"><stop offset="0" stopColor="#02b7f8" /><stop offset="1" stopColor="#0154ca" /></linearGradient></defs>
          <polygon points="0,0 250,0 230,30 17.5,30" fill={'url(#ihbTabGrad-' + uid + ')'} />
          <text x="125" y="21" textAnchor="middle" fill="#ffffff" fontSize="20" fontWeight="900" letterSpacing="8" fontFamily="Arial, Helvetica, sans-serif">Statement</text>
        </svg>
  );
}

/**
 * Back of the GTI card — the design from the photo Sameer sent:
 * training line on top, LEEA / IAS / IAF / IADC / Vision 2030 logos,
 * navy contact bar, "Statement" tab with the statement box and the
 * "not a Government Issued license" pill. No QR on the back, no
 * "Inspected by" line, no card number / name, no "Compliant with
 * Saudi Regulation" footer — this back replaces the old v11 back.
 * The trade in the top line comes from the record.
 */
export function CardBackView({ rec, uid = 'a' }) {
  const trade = (rec.trade || '').toUpperCase();
  return (
    <div className="idcard-haris idcard-haris-back">
      <p className="ihb-top">The holder of this card has successfully completed the training session in <strong>{trade}</strong>.</p>
      <div className="ihb-logos">
        <div className="ihb-logo-cell"><LogoImg src="/card-logos/leea-ref.png" alt="LEEA" label="LEEA" /></div>
        <div className="ihb-logo-cell"><LogoImg src="/card-logos/ias-ref.png" alt="IAS Accredited Training Agency" label="IAS" /></div>
        <div className="ihb-logo-cell"><LogoImg src="/card-logos/iaf-ref.png" alt="IAF — International Accreditation Forum" label="IAF" /></div>
        <div className="ihb-logo-cell"><LogoImg src="/card-logos/iadc-ref.png" alt="IADC" label="IADC" /></div>
        <div className="ihb-logo-cell ihb-logo-vision"><LogoImg src="/card-logos/vision-2030-ref.png" alt="Vision 2030 — Kingdom of Saudi Arabia" label="VISION 2030" /></div>
      </div>
      <div className="ihb-contacts">
        <div className="ihb-contact"><ContactIcon kind="web" /><span className="ihb-contact-text"><strong>Website:</strong><span>gulftechnicalinspection.com</span></span></div>
        <div className="ihb-contact"><ContactIcon kind="phone" /><span className="ihb-contact-text"><strong>Phone:</strong><span className="ihb-contact-value-phone">+966 50 962 4697</span></span></div>
        <div className="ihb-contact"><ContactIcon kind="mail" /><span className="ihb-contact-text"><strong>Email:</strong><span>info@gulftechnicalinspection.com</span></span></div>
      </div>
      <StatementTab uid={uid} />
      <div className="ihb-statement-box">
        <StatementBoxFrame />
        <p>This card confirms that the named individual has completed the competency assessment and/or training specified on the front of this card, as recorded by Gulf Technical Inspection (GTI).</p>
        <div className="ihb-notgov">This is not a Government Issued license.</div>
      </div>
      <BottomWave back />
    </div>
  );
}

/** Front + back together, for printing the whole card. */
export function CardPrint({ rec }) {
  return (
    <div className="card-print">
      {isWelder(rec) ? <WelderCardView rec={rec} uid="p" /> : <CardView rec={rec} uid="p" />}
      <CardBackView rec={rec} uid="p" />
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
