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
function TopWave() {
  return (<svg className="ih-topwave" viewBox="0 0 386 132" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="ihTopWave" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="386" y2="0"><stop offset="0" stopColor="#0096f0" /><stop offset="1" stopColor="#0f5ce8" /></linearGradient></defs>
          <path d="M170,0 L386,0 L386,124.1 386.0,124.1 C383.3,122.7 376.0,118.5 370.0,115.5 C364.0,112.5 356.7,108.3 350.0,106.3 C343.3,104.3 336.7,106.0 330.0,103.6 C323.3,101.2 316.7,98.1 310.0,91.8 C303.3,85.5 296.7,76.5 290.0,66.0 C283.3,55.5 280.0,37.4 270.0,29.0 C260.0,20.6 243.3,19.9 230.0,15.8 C216.7,11.7 200.0,6.7 190.0,4.6 C180.0,2.5 173.3,3.3 170.0,3.0 Z" fill="url(#ihTopWave)" />
          <path d="M170.0,10.0 C173.3,10.3 180.0,9.5 190.0,11.6 C200.0,13.7 216.7,18.7 230.0,22.8 C243.3,26.9 260.0,27.6 270.0,36.0 C280.0,44.4 283.3,62.5 290.0,73.0 C296.7,83.5 303.3,92.5 310.0,98.8 C316.7,105.1 323.3,108.2 330.0,110.6 C336.7,113.0 343.3,111.3 350.0,113.3 C356.7,115.3 364.0,119.5 370.0,122.5 C376.0,125.5 383.3,129.7 386.0,131.1 L386.0,137.1 L370.0,128.5 L350.0,119.3 L330.0,116.6 L310.0,104.8 L290.0,79.0 L270.0,42.0 L230.0,28.8 L190.0,17.6 L170.0,16.0 Z" fill="#0177d9" opacity=".9" />
          <path d="M170.0,16.0 C173.3,16.3 180.0,15.5 190.0,17.6 C200.0,19.7 216.7,24.7 230.0,28.8 C243.3,32.9 260.0,33.6 270.0,42.0 C280.0,50.4 283.3,68.5 290.0,79.0 C296.7,89.5 303.3,98.5 310.0,104.8 C316.7,111.1 323.3,114.2 330.0,116.6 C336.7,119.0 343.3,117.3 350.0,119.3 C356.7,121.3 364.0,125.5 370.0,128.5 C376.0,131.5 383.3,135.7 386.0,137.1 L386.0,143.1 L370.0,134.5 L350.0,125.3 L330.0,122.6 L310.0,110.8 L290.0,85.0 L270.0,48.0 L230.0,34.8 L190.0,23.6 L170.0,22.0 Z" fill="#a8d4f8" opacity=".85" />
          <path d="M270,48 270.0,48.0 C273.3,54.2 283.3,74.5 290.0,85.0 C296.7,95.5 303.3,104.5 310.0,110.8 C316.7,117.1 323.3,120.2 330.0,122.6 C336.7,125.0 343.3,123.3 350.0,125.3 C356.7,127.3 364.0,131.5 370.0,134.5 C376.0,137.5 383.3,141.7 386.0,143.1 L386.0,150.1 L370.0,141.5 L350.0,132.3 L330.0,129.6 L310.0,117.8 L290.0,92.0 L270.0,55.0 Z" fill="#ffffff" opacity=".9" />
          <path d="M270,0 L386,0 L386,88 L383.2,84.5 L379.2,79.4 L374.7,73.8 L370.0,69.0 L365.3,65.1 L360.2,61.6 L355.1,58.3 L350.0,55.0 L345.0,52.1 L340.0,49.6 L335.0,46.5 L330.0,42.0 L325.0,34.9 L320.0,26.1 L315.0,17.4 L310.0,11.0 L305.0,7.6 L300.0,6.1 L295.0,5.6 L290.0,5.0 L284.5,4.4 L278.8,4.1 L273.6,4.1 L270.0,4.0 Z" fill="#014dbd" />
        </svg>
  );
}

function TradeBannerSvg() {
  return (<svg className="ih-trade-svg" viewBox="0 0 856 42" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="ihBannerGrad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="856" y2="0"><stop offset="0" stopColor="#00489e" /><stop offset=".5" stopColor="#03417b" /><stop offset="1" stopColor="#0157b4" /></linearGradient></defs>
          <path d="M0,0 L125,0 L80,42 L0,42 Z" fill="#0ea9fb" />
          <path d="M125,0 L787,0 L759,42 L80,42 Z" fill="url(#ihBannerGrad)" />
          <path d="M787,0 L856,0 L856,42 L759,42 Z" fill="#0ea9fb" />
        </svg>
  );
}

const WAVE_FRONT = { bright: "M0.0,1.4 C1.7,3.1 6.7,8.6 10.0,11.4 C13.3,14.2 16.7,16.5 20.0,18.0 C23.3,19.5 25.0,19.3 30.0,20.6 C35.0,21.9 41.7,24.6 50.0,25.9 C58.3,27.2 68.3,27.3 80.0,28.5 C91.7,29.7 100.0,32.6 120.0,33.1 C140.0,33.7 170.0,36.7 200.0,31.8 C230.0,26.8 266.7,8.1 300.0,3.4 C333.3,-1.3 366.7,-0.2 400.0,3.4 C433.3,7.0 466.7,20.1 500.0,25.2 C533.3,30.3 566.7,32.9 600.0,33.8 C633.3,34.7 675.0,31.9 700.0,30.5 C725.0,29.1 733.3,29.9 750.0,25.2 C766.7,20.5 786.7,5.8 800.0,2.1 C813.3,-1.6 821.7,2.1 830.0,2.8 C838.3,3.5 845.7,5.5 850.0,6.1 C854.3,6.6 855.0,6.1 856.0,6.1 L856.0,14.1 L850.0,14.1 L830.0,10.8 L800.0,10.1 L750.0,33.2 L700.0,38.5 L600.0,41.8 L500.0,33.2 L400.0,11.4 L300.0,11.4 L200.0,39.8 L120.0,41.1 L80.0,36.5 L50.0,33.9 L30.0,28.6 L20.0,26.0 L10.0,19.4 L0.0,9.4 Z", deep: "M0.0,9.4 C1.7,11.1 6.7,16.6 10.0,19.4 C13.3,22.2 16.7,24.5 20.0,26.0 C23.3,27.5 25.0,27.3 30.0,28.6 C35.0,29.9 41.7,32.6 50.0,33.9 C58.3,35.2 68.3,35.3 80.0,36.5 C91.7,37.7 100.0,40.6 120.0,41.1 C140.0,41.7 170.0,44.7 200.0,39.8 C230.0,34.9 266.7,16.1 300.0,11.4 C333.3,6.7 366.7,7.8 400.0,11.4 C433.3,15.0 466.7,28.1 500.0,33.2 C533.3,38.3 566.7,40.9 600.0,41.8 C633.3,42.7 675.0,39.9 700.0,38.5 C725.0,37.1 733.3,37.9 750.0,33.2 C766.7,28.5 786.7,13.8 800.0,10.1 C813.3,6.4 821.7,10.1 830.0,10.8 C838.3,11.5 845.7,13.5 850.0,14.1 C854.3,14.6 855.0,14.1 856.0,14.1 L856,47 L0,47 Z" };
const WAVE_BACK = { bright: "M0.0,0.2 C1.7,2.3 6.7,10.2 10.0,12.8 C13.3,15.4 16.7,14.9 20.0,16.0 C23.3,17.1 25.0,17.9 30.0,19.3 C35.0,20.7 41.7,22.8 50.0,24.6 C58.3,26.4 68.3,28.3 80.0,29.9 C91.7,31.6 100.0,33.3 120.0,34.5 C140.0,35.7 170.0,37.8 200.0,37.1 C230.0,36.4 266.7,32.6 300.0,30.5 C333.3,28.4 366.7,25.6 400.0,24.6 C433.3,23.6 466.7,23.0 500.0,24.6 C533.3,26.3 566.7,36.5 600.0,34.5 C633.3,32.5 675.0,15.3 700.0,12.8 C725.0,10.3 733.3,21.1 750.0,19.3 C766.7,17.5 786.7,5.1 800.0,2.2 C813.3,-0.6 821.7,2.5 830.0,2.2 C838.3,1.9 846.7,0.5 850.0,0.2 L850.0,8.2 L830.0,10.2 L800.0,10.2 L750.0,27.3 L700.0,20.8 L600.0,42.5 L500.0,32.6 L400.0,32.6 L300.0,38.5 L200.0,45.1 L120.0,42.5 L80.0,37.9 L50.0,32.6 L30.0,27.3 L20.0,24.0 L10.0,20.8 L0.0,8.2 Z", deep: "M0.0,8.2 C1.7,10.3 6.7,18.2 10.0,20.8 C13.3,23.4 16.7,22.9 20.0,24.0 C23.3,25.1 25.0,25.9 30.0,27.3 C35.0,28.7 41.7,30.8 50.0,32.6 C58.3,34.4 68.3,36.3 80.0,37.9 C91.7,39.6 100.0,41.3 120.0,42.5 C140.0,43.7 170.0,45.8 200.0,45.1 C230.0,44.4 266.7,40.6 300.0,38.5 C333.3,36.4 366.7,33.6 400.0,32.6 C433.3,31.6 466.7,31.0 500.0,32.6 C533.3,34.3 566.7,44.5 600.0,42.5 C633.3,40.5 675.0,23.3 700.0,20.8 C725.0,18.3 733.3,29.1 750.0,27.3 C766.7,25.5 786.7,13.1 800.0,10.2 C813.3,7.4 821.7,10.5 830.0,10.2 C838.3,9.9 846.7,8.5 850.0,8.2 L856,47 L0,47 Z" };
function BottomWave({ prefix, back }) {
  const w = back ? WAVE_BACK : WAVE_FRONT;
  return (<svg className="ih-wave" viewBox="0 0 856 47" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${prefix}Deep`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="856" y2="0"><stop offset="0" stopColor="#086fce" /><stop offset=".45" stopColor="#00378d" /><stop offset="1" stopColor="#0263c9" /></linearGradient>
        <linearGradient id={`${prefix}Bright`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="856" y2="0"><stop offset="0" stopColor="#22aafe" /><stop offset=".55" stopColor="#0096f0" /><stop offset="1" stopColor="#0f5ce8" /></linearGradient>
      </defs>
      <path d={w.deep} fill={`url(#${prefix}Deep)`} />
      <path d={w.bright} fill={`url(#${prefix}Bright)`} />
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
function StatementTab() {
  // Inline SVG (not clip-path): WeasyPrint 70 ignores clip-path, so a CSS
  // tab would render as a rectangle in the PDF. The SVG keeps the angled
  // sides in the browser AND in print. Gradient uses userSpaceOnUse (see
  // the wave comment above).
  // Cut measured from the back photo 2026-12-06: top 25.0mm wide, bottom
  // 21.25mm, 3.0mm tall; left cut 1.75mm, right cut 2.0mm (both slant
  // inward going down, ~30-34 deg from vertical). "Statement" 9pt
  // (cap 2.24mm), letter-spaced to 19.1mm wide, centred.
  return (<svg className="ihb-statement-tab" viewBox="0 0 250 30" aria-hidden="true">
          <defs><linearGradient id="ihbTabGrad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="250" y2="0"><stop offset="0" stopColor="#02b7f8" /><stop offset="1" stopColor="#0154ca" /></linearGradient></defs>
          <polygon points="0,0 250,0 230,30 17.5,30" fill="url(#ihbTabGrad)" />
          <text x="125" y="26" textAnchor="middle" fill="#ffffff" fontSize="31" fontWeight="900" letterSpacing="5.4" fontFamily="Arial, Helvetica, sans-serif">Statement</text>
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
export function CardBackView({ rec }) {
  const trade = (rec.trade || '').toUpperCase();
  return (
    <div className="idcard-haris idcard-haris-back">
      <p className="ihb-top">The holder of this card has successfully completed the training session in <strong>{trade}</strong>.</p>
      <div className="ihb-logos">
        <div className="ihb-logo-cell"><LogoImg src="/card-logos/leea.png" alt="LEEA" label="LEEA" /></div>
        <div className="ihb-logo-cell"><LogoImg src="/card-logos/ias.png" alt="IAS Accredited Training Agency" label="IAS" /></div>
        <div className="ihb-logo-cell"><LogoImg src="/card-logos/iaf.png" alt="IAF — International Accreditation Forum" label="IAF" /></div>
        <div className="ihb-logo-cell ihb-logo-iadc"><img src="/card-logos/iadc-flower.png" alt="" aria-hidden="true" className="ihb-logo-flower" /><div className="ihb-logo-iadc-text">IADC<sup>&reg;</sup></div></div>
        <div className="ihb-logo-cell ihb-logo-vision">{/* vision-2030-card.png is cropped from the card photo Sameer sent: the vector vision-2030.svg does not render in print/PDF renderers. */}<LogoImg src="/card-logos/vision-2030-card.png" alt="Vision 2030 — Kingdom of Saudi Arabia" label="VISION 2030" /></div>
      </div>
      <div className="ihb-contacts">
        <div className="ihb-contact"><ContactIcon kind="web" /><span className="ihb-contact-text"><strong>Website:</strong><span>gulftechnicalinspection.com</span></span></div>
        <div className="ihb-contact"><ContactIcon kind="phone" /><span className="ihb-contact-text"><strong>Phone:</strong><span className="ihb-contact-value-phone">+966 50 962 4697</span></span></div>
        <div className="ihb-contact"><ContactIcon kind="mail" /><span className="ihb-contact-text"><strong>Email:</strong><span>info@gulftechnicalinspection.com</span></span></div>
      </div>
      <StatementTab />
      <div className="ihb-statement-box">
        <p>This card confirms that the named individual has completed the competency assessment and/or training specified on the front of this card, as recorded by Gulf Technical Inspection (GTI).</p>
        <div className="ihb-notgov">This is not a Government Issued license.</div>
      </div>
      <BottomWave prefix="B" back />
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
