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

  // Error correction 'H' (30%): the GTI shield sits in the centre of the
  // code, so the QR must survive a hole in the middle and still scan.
function QrWithLogo({ text, size = 200 }) {
  // QR with the GTI shield in the centre, like the card in the photo
  // Sameer sent. The shield sits on a small white patch so the code
  // stays readable. Encodes the plain verification URL (no code in the
  // link) — scanning just opens the verification page.
  const [qrSrc, setQrSrc] = useState('');
  useEffect(() => {
    QRCode.toDataURL(text, { width: size, margin: 1, errorCorrectionLevel: 'H' }).then(setQrSrc).catch(() => setQrSrc(''));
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
    || (isZiad ? '/card-logos/examiner-signature-ziad.png' : '')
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
   Catmull-Rom. Top-right wave: lower edge sampled per column, sweeping
   from ~0.9mm down at 68mm to 8.0mm at the right edge; no navy corner
   wedge — the reference corner has no #002f65 pixels (2026-12-07 re-measure).
   Inline SVG (not clip-path) so WeasyPrint renders it the same as a browser. --- */
function TopWave({ uid = 'a' }) {
  // Header wave, re-traced 2026-12-07 from the reference photo
  // (image-f9c3910a.png, card outer edge x=13..1266, y=16..834 in the
  // 1280x853 photo; x-scale 14.65 px/mm, y-scale 15.17 px/mm).
  // Bright ribbon: top edge from (66.5, 0) to the corner; lower edge
  // (66.8,0.5), (69.3,1.3), (71.9,2.1), (74.7,2.9), (78.0,3.3),
  // (80.2,4.5), (82.2,5.7), (83.4,6.5), (84.4,7.2), (84.8,7.7),
  // right edge at 8.0mm. 2026-12-07: the 76-78mm stretch was 0.7-1.2mm
  // too deep (render 3.47/3.89 vs ref ~2.9/3.2mm), so the (287,29) and
  // (320,37) points move up to (287,27) and (320,33); the rest of the
  // edge already matched within 0.3mm. Gradient deep #0144ac at the
  // corner (sampled (1,68,172) from the photo) to bright #0196f2 at
  // the lower edge. There is NO navy corner wedge in the reference:
  // a strict #002f65 mask finds no such pixels in the photo corner —
  // the dark tones there are the ribbon gradient itself — so the
  // wedge path is REMOVED (it was a visible dark triangle the ref
  // does not have).
  // Pale band: blunt left end at x=68.6mm, y 4.5-7.1mm; top edge
  // (73,5.0), (77.6,5.5), (81,5.5), (83.8,7.2), right edge 8.0mm;
  // bottom edge (71.2,10.2), (72.5,11.5), (73.4,12.5), right edge
  // 12.9mm. Gradient LIGHT at the tip #d9eafe to DEEP at the right
  // edge #9ed4f7. White swoosh follows the pale band's top edge. viewBox is
  // 0 0 396 132, positioned left:46mm width:39.6mm, so 1 unit = 0.1mm
  // and svg x = (card_x - 46) * 10, svg y = card_y * 10. Gradient IDs
  // stay unique per copy via uid (screen -a, print -p) — the Chrome
  // print bug from the last fix must NOT come back.
  return (<svg className="ih-topwave" viewBox="0 0 396 132" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id={'ihTopWave-' + uid} gradientUnits="userSpaceOnUse" x1="396" y1="0" x2="205" y2="80"><stop offset="0" stopColor="#0144ac" /><stop offset="1" stopColor="#0196f2" /></linearGradient>
          <linearGradient id={'ihBand-' + uid} gradientUnits="userSpaceOnUse" x1="226" y1="59" x2="396" y2="95"><stop offset="0" stopColor="#d9eafe" /><stop offset="1" stopColor="#9ed4f7" /></linearGradient></defs>
          <path d="M226,45 L270,50 L316,55 L350,55 L378,72 L396,80 L396,129 L340,128 L274,125 L265,115 L252,102 L226,71 Z" fill={'url(#ihBand-' + uid + ')'} />
          <path d="M205,0 L396,0 L396,80 L388,77 L384,72 L374,65 L362,57 L342,45 L320,33 L287,27 L259,21 L233,13 L208,5 Z" fill={'url(#ihTopWave-' + uid + ')'} />
          <path d="M230,50 C280,56 340,60 396,82" fill="none" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" opacity=".9" />
        </svg>
  );
}

function TradeBannerSvg({ uid = 'a' }) {
  // 2026-12-07: left wedge re-measured from the photo — solid bright
  // #1db1fb ends at 11.1mm at the top (pale rim to ~13.1mm), 10.2mm at
  // mid-height, 8.5mm at the bottom; the old top 14.9mm was ~1.5-2.7mm
  // too wide. Right wedge unchanged (solid bright 79.1/75.2mm matches
  // the ref 78.8/75.5mm within 0.3mm). Banner text RIGGER LEVEL II
  // renders 32.14mm wide, cap 2.37mm in the print render (ref 32.11mm)
  // and is centred in Chrome; the render's apparent right shift is a
  // WeasyPrint flex+absolute-SVG artefact, not the live site.
  return (<svg className="ih-trade-svg" viewBox="0 0 856 42" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id={'ihBannerGrad-' + uid} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="856" y2="0"><stop offset="0" stopColor="#00489e" /><stop offset=".5" stopColor="#03417b" /><stop offset="1" stopColor="#0157b4" /></linearGradient></defs>
          <path d="M0,0 L128,0 L85,42 L0,42 Z" fill="#1db1fb" />
          <path d="M128,0 L791,0 L752,42 L85,42 Z" fill={'url(#ihBannerGrad-' + uid + ')'} />
          <path d="M791,0 L856,0 L856,42 L752,42 Z" fill="#1db1fb" />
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
    <div className="idcard-haris idcard-haris-front">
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
        <img src="/card-logos/gti-shield-ref.png" alt="" aria-hidden="true" className="ih-watermark" />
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
          {rec.referenceId && rec.referenceId.startsWith('GR') ? (
            <div className="ih-field"><span className="ih-label">Card No.:</span><span className="ih-value">{rec.referenceId}</span></div>
          ) : null}
          <div className="ih-field"><span className="ih-label">Certificate No.:</span><span className="ih-value">{rec.certNo}</span></div>
          {/* Date style from the reference card Sameer sent 2026-12-14:
              the two labels side by side, the dates in red below them. */}
          <div className="ih-dates">
            <div className="ih-date-col">
              <div className="ih-label">Date of Issue:</div>
              <div className="ih-value-date">{fmtDate(rec.issueDate).replaceAll('/', '-')}</div>
            </div>
            <div className="ih-date-col">
              <div className="ih-label">Expiry Date:</div>
              <div className="ih-value-date">{fmtDate(rec.expiryDate).replaceAll('/', '-')}</div>
            </div>
          </div>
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

function StatementTab({ uid = 'a' }) {
  // 3D ribbon tab, measured from the reference back photo 2026-12-07:
  // 25.0mm wide x 3.05mm tall; top edge widest, both ends slant inward
  // going down (~31 deg from vertical, left cut 1.75mm, right cut 2.0mm),
  // corners softly rounded (~0.4mm). Gradient is 3D, not flat: bright
  // cyan #00c0f7 on the left deepening to #0447d3 on the right, with a
  // glossy white highlight across the top and a darker deep-blue bottom
  // edge, plus a soft drop shadow below. Text is white bold with a
  // faint dark-blue shadow, giving the raised 3D feel. Inline SVG (not
  // clip-path): WeasyPrint 70 ignores clip-path, so the SVG keeps the
  // angled sides in the browser AND in print. Gradients use
  // userSpaceOnUse (see the wave comment above).
  const tabPath = 'M 5,0 L 245,0 Q 250,0 248.8,4 L 233.5,26 Q 232,30 228,30 L 21.5,30 Q 17.5,30 16.2,26 L 1.2,4 Q 0,0 5,0 Z';
  return (<svg className="ihb-statement-tab" viewBox="0 0 250 30" aria-hidden="true">
          <defs>
            <linearGradient id={'ihbTabGrad-' + uid} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="250" y2="0"><stop offset="0" stopColor="#00c0f7" /><stop offset="0.35" stopColor="#0089ec" /><stop offset="0.62" stopColor="#0067dd" /><stop offset="0.85" stopColor="#0053d8" /><stop offset="1" stopColor="#0447d3" /></linearGradient>
            <linearGradient id={'ihbTabGloss-' + uid} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="30"><stop offset="0" stopColor="#ffffff" stopOpacity="0.55" /><stop offset="0.22" stopColor="#ffffff" stopOpacity="0.18" /><stop offset="0.45" stopColor="#ffffff" stopOpacity="0.02" /><stop offset="0.7" stopColor="#001a4d" stopOpacity="0" /><stop offset="1" stopColor="#001a4d" stopOpacity="0.32" /></linearGradient>
            <clipPath id={'ihbTabClip-' + uid}><path d={tabPath} /></clipPath>
            <filter id={'ihbTabBlur-' + uid} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.5" /></filter>
          </defs>
          <g transform="translate(0.6,1.6)" filter={'url(#ihbTabBlur-' + uid + ')'}><path d={tabPath} fill="#001133" opacity="0.2" /></g>
          <path d={tabPath} fill={'url(#ihbTabGrad-' + uid + ')'} />
          <g clipPath={'url(#ihbTabClip-' + uid + ')'}>
            <path d={tabPath} fill={'url(#ihbTabGloss-' + uid + ')'} />
            <rect x="0" y="0" width="250" height="2.5" fill="#ffffff" opacity="0.45" />
            <rect x="0" y="27.5" width="250" height="2.5" fill="#002a6e" opacity="0.25" />
          </g>
          <text x="125" y="25.4" textAnchor="middle" fill="#002f6e" opacity="0.45" fontSize="25" fontWeight="900" letterSpacing="1" fontFamily="Arial, Helvetica, sans-serif">Statement</text>
          <text x="125" y="24" textAnchor="middle" fill="#ffffff" fontSize="25" fontWeight="900" letterSpacing="1" fontFamily="Arial, Helvetica, sans-serif">Statement</text>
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
        <div className="ihb-logo-cell"><LogoImg src="/card-logos/leea-trans.png" alt="LEEA" label="LEEA" /></div>
        <div className="ihb-logo-cell"><LogoImg src="/card-logos/ias-trans.png" alt="IAS Accredited Training Agency" label="IAS" /></div>
        <div className="ihb-logo-cell"><LogoImg src="/card-logos/iaf-trans.png" alt="IAF — International Accreditation Forum" label="IAF" /></div>
        <div className="ihb-logo-cell"><LogoImg src="/card-logos/iadc-trans.png" alt="IADC" label="IADC" /></div>
        <div className="ihb-logo-cell ihb-logo-vision"><LogoImg src="/card-logos/vision-2030-trans.png" alt="Vision 2030 — Kingdom of Saudi Arabia" label="VISION 2030" /></div>
      </div>
      <div className="ihb-contacts">
        <div className="ihb-contact"><ContactIcon kind="web" /><span className="ihb-contact-text"><strong>Website:</strong><span>gulftechnicalinspection.com</span></span></div>
        <div className="ihb-contact"><ContactIcon kind="phone" /><span className="ihb-contact-text"><strong>Phone:</strong><span className="ihb-contact-value-phone">+966 50 962 4697</span></span></div>
        <div className="ihb-contact"><ContactIcon kind="mail" /><span className="ihb-contact-text"><strong>Email:</strong><span>info@gulftechnicalinspection.com</span></span></div>
      </div>
      <StatementTab uid={uid} />
      <div className="ihb-statement-box">
        {/* Background as an inline SVG rect (not just a CSS gradient):
            Sameer's print/download showed the box fill missing — a CSS
            gradient is a *background*, and Chrome/Safari print drops
            backgrounds unless print-color-adjust is honoured. An SVG
            <rect> fill is painted as a graphic, like the Statement tab
            and the wave/banner SVGs, so it survives print even with
            "background graphics" off. Radial gradient (light centre #eef5fd, deeper edges #d3e9f8),
            measured from the reference photo; the CSS gradient stays
            on top for the screen look. Text/pill sit above it (z-index 1). */}
        <svg className="ihb-statement-bg" viewBox="0 0 827 141" preserveAspectRatio="none" aria-hidden="true"><defs><radialGradient id={'ihbStmtBg-' + uid} cx="50%" cy="45%" r="75%"><stop offset="0%" stopColor="#f8fbfc" /><stop offset="55%" stopColor="#e6f1fb" /><stop offset="100%" stopColor="#d3e9f8" /></radialGradient></defs><rect x="0" y="0" width="827" height="141" rx="20" fill={'url(#ihbStmtBg-' + uid + ')'} /></svg>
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

/* --- GTI certificate, "better look" premium design approved by Sameer
   2026-12-09 (preview ~/workspace/gti-card-print-fix/cert-better-look/
   cert-card-blue/better.html). Gold triple frame, card-blue corner
   ribbons (#0F5CE8 -> #22AAFE, matching the ID card wave/banner), big
   serif title, gold flourish around the name, navy trade ribbon, gold
   seal, QR in a gold frame, "Scan to verify" + verification URL under
   it. Header GTI shield enlarged (30.5mm), transparent — no white tile,
   no gold ring, just a soft light halo behind it; OSHAS/OSHA/star/IOSH enlarged (16mm) in white tiles
   with gold borders. Details include Expiry Date. Side lattice towers
   shortened (68mm, 7 X-braces) so they end above the QR — no lattice
   floats beside it. All artwork is <img>/inline SVG (never a CSS
   background) so it survives print with "background graphics" off.
   Named @page "cert" prints exactly one A4-landscape page. Every value
   comes from the record — no demo data. The QR points to the
   verification page, like the card QR. --- */

function CertTower({ className }) {
  // Lattice tower measured from the premium PDF at 300 dpi (mm):
  // wide flat roof — apex (16.2, 0) sits above the LEFT upright, base
  // y 12.45 spans x 0-38.9; uprights x 15.9 / 23.65 from y 7.28 to 68;
  // 7 square X-braces, pitch 7.75, first cell top y 13.7; no
  // horizontal rungs. Stroke is the PDF's own pale blue #E4EFF6, 0.35mm.
  // Shortened from 93.6mm so the towers end above the QR (bottom-right
  // fix, 2026-12-09) — no lattice beside the QR or the logos row.
  const cells = [];
  for (let i = 0; i < 7; i++) {
    const y0 = 13.7 + i * 7.75, y1 = y0 + 7.75;
    cells.push(<line key={'a' + i} x1="15.9" y1={y0} x2="23.65" y2={y1} />);
    cells.push(<line key={'b' + i} x1="23.65" y1={y0} x2="15.9" y2={y1} />);
  }
  return (
    <svg className={className} viewBox="0 0 38.9 68" preserveAspectRatio="none" aria-hidden="true">
      <g fill="none" stroke="#E4EFF6" strokeWidth="0.35">
        <path d="M0 12.45 L16.2 0 L38.9 12.45" />
        <line x1="0" y1="12.45" x2="38.9" y2="12.45" />
        <line x1="15.9" y1="7.28" x2="15.9" y2="68" />
        <line x1="23.65" y1="7.28" x2="23.65" y2="68" />
        {cells}
      </g>
    </svg>
  );
}

function CertFlourish() {
  return (
    <svg className="cert-flourish" viewBox="0 0 120 14" aria-hidden="true">
      <g stroke="#c9a227" strokeWidth="1.4" fill="none">
        <line x1="0" y1="5" x2="46" y2="5" />
        <line x1="0" y1="9" x2="46" y2="9" />
        <line x1="74" y1="5" x2="120" y2="5" />
        <line x1="74" y1="9" x2="120" y2="9" />
      </g>
      <g fill="#c9a227">
        <rect x="56" y="3" width="8" height="8" transform="rotate(45 60 7)" />
        <circle cx="50" cy="7" r="1.6" />
        <circle cx="70" cy="7" r="1.6" />
      </g>
    </svg>
  );
}

function CertSeal() {
  return (
    <svg width="24mm" height="27.6mm" viewBox="0 0 100 115" aria-hidden="true">
      <defs>
        <linearGradient id="certGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6e27a" />
          <stop offset=".5" stopColor="#c9a227" />
          <stop offset="1" stopColor="#f6e27a" />
        </linearGradient>
      </defs>
      <polygon points="50,78 40,112 50,104 60,112" fill="url(#certGold)" />
      <polygon points="50,78 28,110 42,100 50,104" fill="#b8860b" />
      <polygon points="50,78 72,110 58,100 50,104" fill="#b8860b" />
      <circle cx="50" cy="42" r="34" fill="url(#certGold)" />
      <circle cx="50" cy="42" r="34" fill="none" stroke="#8a6d1f" strokeWidth="1.5" strokeDasharray="3 3" />
      <circle cx="50" cy="42" r="26" fill="#fdf6d8" stroke="#8a6d1f" strokeWidth="1" />
      <polygon points="50,22 55,36 70,36 58,45 62,60 50,51 38,60 42,45 30,36 45,36" fill="#c9a227" />
    </svg>
  );
}

function CertSignature({ rec }) {
  const name = (rec.examiner || '').trim();
  const uploaded = (rec.examinerSignature || '').trim();
  const plain = name.toLowerCase().replace(/^engr\.?\s*/, '').trim();
  const sigSrc = uploaded
    || (plain === 'mehtab ur rahman' ? '/card-logos/examiner-signature-mehtab.png' : '')
    || (plain === 'ziad' ? '/card-logos/examiner-signature-ziad.png' : '')
  return (
    <>
      <div className="cert-sign-imgwrap">{sigSrc ? <img src={sigSrc} alt={'Signature of ' + name} className="cert-sign-img" /> : null}</div>
      <div className="cert-sign-line" />
      {name ? <div className="cert-sign-name">{name}</div> : null}
      <div className="cert-sign-role">Trainer</div>
    </>
  );
}

function CertShell({ rec, title, tradeLine, details, compact }) {
  return (
    <div className={'cert' + (compact ? ' cert-compact' : '')}>
      <svg className="cert-ribbons" viewBox="0 0 297 210" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="certCardBlue" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0F5CE8" />
            <stop offset="1" stopColor="#22AAFE" />
          </linearGradient>
          <linearGradient id="certCardBlue2" x1="1" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#0F5CE8" />
            <stop offset="1" stopColor="#22AAFE" />
          </linearGradient>
        </defs>
        <polygon points="0,0 62,0 0,62" fill="url(#certCardBlue)" />
        <polygon points="0,0 54,0 0,54" fill="#e8f1fb" opacity="0.35" />
        <line x1="0" y1="58" x2="58" y2="0" stroke="#c0c8d0" strokeWidth="1.4" />
        <line x1="0" y1="62" x2="62" y2="0" stroke="#08274c" strokeWidth="0.8" />
        <polygon points="297,210 235,210 297,148" fill="url(#certCardBlue2)" />
        <polygon points="297,210 243,210 297,156" fill="#e8f1fb" opacity="0.35" />
        <line x1="297" y1="152" x2="239" y2="210" stroke="#c0c8d0" strokeWidth="1.4" />
        <line x1="297" y1="148" x2="235" y2="210" stroke="#08274c" strokeWidth="0.8" />
      </svg>
      <div className="cert-f1" aria-hidden="true" />
      <div className="cert-f2" aria-hidden="true" />
      <div className="cert-f3" aria-hidden="true" />
      <div className="cert-corner" style={{ left: '6.6mm', top: '6.6mm' }} aria-hidden="true" />
      <div className="cert-corner" style={{ right: '6.6mm', top: '6.6mm' }} aria-hidden="true" />
      <div className="cert-corner" style={{ left: '6.6mm', bottom: '6.6mm' }} aria-hidden="true" />
      <div className="cert-corner" style={{ right: '6.6mm', bottom: '6.6mm' }} aria-hidden="true" />
      <div className="cert-head">
        <svg className="cert-head-swoosh" viewBox="0 0 278.6 36" preserveAspectRatio="none" aria-hidden="true">
          <polygon points="190,0 240,0 215,36 165,36" fill="#0a2f57" />
          <polygon points="240,0 250,0 225,36 215,36" fill="#08274c" />
        </svg>
        <div className="cert-head-tile"><img src="/card-logos/cert-premium-shield.png" alt="Gulf Technical Inspection" /></div>
        <div className="cert-head-title">GULF TECHNICAL INSPECTION (GTI)</div>
        <div className="cert-head-sub">INSPECTION&nbsp;/&nbsp;TRAINING&nbsp;/&nbsp;CERTIFICATION</div>
      </div>
      <div className="cert-head-rule" aria-hidden="true" />
      <img className="cert-wm" src="/card-logos/gti-shield.png" alt="" aria-hidden="true" />
      <CertTower className="cert-tower cert-tower-l" />
      <CertTower className="cert-tower cert-tower-r" />
      <div className="cert-body">
        <h2 className="cert-title">{title}</h2>
        <div className="cert-award-row">
          <CertFlourish />
          <span className="cert-award">This is awarded to</span>
          <CertFlourish />
        </div>
        <p className="cert-name">{(rec.name || '').toUpperCase()}</p>
        <p className="cert-line">has completed the training as</p>
        <div className="cert-trade"><span>{tradeLine}</span></div>
        <div className={compact ? 'cert-details-grid' : 'cert-details'}>
          {details.map((d) => (
            <div className="cert-detail-cell" key={d.label}>
              <div className="cert-detail-label">{d.label}</div>
              <div className="cert-detail-value">{d.value || '\u2014'}</div>
            </div>
          ))}
        </div>
        <div className="cert-bottom">
          <div className="cert-sign"><CertSignature rec={rec} /></div>
          <div className="cert-seal"><CertSeal /></div>
          <div className="cert-qrbox">
            <div className="cert-qrframe"><QrWithLogo text={verificationUrl(rec)} size={120} /></div>
            <div className="cert-qr-cap">Scan to verify</div>
            <div className="cert-qr-url">gulftechnicalinspection.com/verification</div>
          </div>
        </div>
        <div className="cert-logos">
          <div className="cert-logo-tile"><img src="/card-logos/cert-premium-oshas.png" alt="OSHAS" /></div>
          <span className="cert-logo-dot" aria-hidden="true" />
          <div className="cert-logo-tile"><img src="/card-logos/cert-premium-osha.png" alt="OSHA" /></div>
          <span className="cert-logo-dot" aria-hidden="true" />
          <div className="cert-logo-tile"><img src="/card-logos/cert-premium-star.png" alt="" aria-hidden="true" /></div>
          <span className="cert-logo-dot" aria-hidden="true" />
          <div className="cert-logo-tile"><img src="/card-logos/cert-premium-iosh.png" alt="IOSH" /></div>
        </div>
      </div>
      <div className="cert-foot">
        <svg className="cert-foot-swoosh" viewBox="0 0 60 15.5" preserveAspectRatio="none" aria-hidden="true">
          <polygon points="14,0 34,0 26,15.5 6,15.5" fill="#0a2f57" />
          <polygon points="8,0 14,0 6,15.5 0,15.5" fill="#08274c" />
        </svg>
        <span>gulftechnicalinspection.com <i>|</i> +966 50 962 4697 <i>|</i> info@gulftechnicalinspection.com</span>
      </div>
    </div>
  );
}

export function CertificateView({ rec }) {
  const details = [
    { label: 'ID NO.', value: rec.iqama },
    ...(rec.referenceId && rec.referenceId.startsWith('GR') ? [{ label: 'CARD NO.', value: rec.referenceId }] : []),
    { label: 'CERTIFICATE NO.', value: rec.certNo },
    { label: 'ISSUE DATE', value: fmtDate(rec.issueDate).replaceAll('/', '-') },
    { label: 'EXPIRY DATE', value: fmtDate(rec.expiryDate).replaceAll('/', '-') },
  ];
  return (
    <CertShell
      rec={rec}
      title="CERTIFICATE OF TRAINING"
      tradeLine={(rec.trade || '').toUpperCase()}
      details={details}
    />
  );
}

export function WelderCertificateView({ rec }) {
  const details = [
    { label: 'Card No.', value: verificationCode(rec) },
    { label: 'Symbol / I.D No.', value: rec.symbolId },
    { label: 'Welding Process', value: rec.weldingProcess },
    { label: 'WPS No.', value: rec.wpsNo },
    { label: 'Test Position', value: rec.testPosition },
    { label: 'Electrode Class', value: rec.electrodeClass },
    { label: 'Issue Date', value: fmtDate(rec.issueDate).replaceAll('/', '-') },
    { label: 'Expiry Date', value: fmtDate(rec.expiryDate).replaceAll('/', '-') },
  ];
  return (
    <CertShell
      rec={rec}
      title="CERTIFICATE OF TRAINING"
      tradeLine={'WELDER \u2014 ' + (rec.weldingProcess || '\u2014')}
      details={details}
      compact
    />
  );
}