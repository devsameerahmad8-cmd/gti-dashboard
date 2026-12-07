'use client';
import { Qr } from './Outputs';
import { fmtDate, isWelder, verificationCode, verificationUrl } from '../lib/store';

// Public verification result — rebuilt 2026-12-08 to look like the
// certificate-style validation result Sameer sent: a thin dark frame with
// teal/dark corner accents, GTI logo centred at the top, photo, underlined
// name, trade, certification number and expiry, two signatures at the
// bottom with the QR in the centre and the accreditation logos below it, plus a faint repeated
// GTI shield watermark across the background behind all content.
//
// GTI branding only — GTI shield and GTI contacts throughout. It is NOT
// a copy of Inspectify's validation card: no Inspectify name, logo or
// watermark anywhere. The sticker number is a lookup key only and is
// NEVER shown in the result; the GTI contact number (+966 50 962 4697)
// stays visible in the result, as Sameer asked.
// Same display as the main site's /verification page, written with
// inline styles because this repo uses plain CSS, not Tailwind.
function dashDate(iso) {
  const d = fmtDate(iso);
  return d === '—' ? d : d.replaceAll('/', '-');
}

function statusOf(rec) {
  if (!rec.expiryDate) return 'Valid';
  const expiry = new Date(rec.expiryDate + 'T00:00:00');
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  if (expiry < now) return 'Expired';
  const daysLeft = Math.ceil((expiry.getTime() - now.getTime()) / 86400000);
  if (daysLeft <= 30) return 'Expiring soon';
  return 'Valid';
}

function initials(name) {
  return (name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
}

// Signature image for the record's examiner: an uploaded signature wins;
// otherwise Mehtab Ur Rahman and Engr. Ziad use their saved signature
// images. Any other examiner falls back to script text.
function examinerSigSrc(rec) {
  const name = (rec.examiner || '').trim();
  const uploaded = (rec.examinerSignature || '').trim();
  const plain = name.toLowerCase().replace(/^engr\.?\s*/, '').trim();
  if (uploaded) return uploaded;
  if (plain === 'mehtab ur rahman') return '/card-logos/examiner-signature-mehtab.png';
  if (plain === 'ziad') return '/card-logos/examiner-signature-ziad.png';
  return '';
}

// Teal + dark-navy diagonal corner accent, like the framed validation
// result Sameer sent (teal band with a dark corner triangle). Flip it
// for the bottom-right corner.
function Corner({ flip }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 110 110" style={{ position: 'absolute', width: 110, height: 110, pointerEvents: 'none', ...(flip ? { right: 0, bottom: 0, transform: 'rotate(180deg)' } : { top: 0, left: 0 }) }}>
      <polygon points="0,0 46,0 0,46" fill="#16233a" />
      <polygon points="0,64 64,0 86,0 0,86" fill="#1fbfa5" />
      <polygon points="0,86 86,0 92,0 0,92" fill="#16233a" opacity="0.25" />
    </svg>
  );
}

// Print ONLY the verification result card (never the whole page).
// Copies the result into a hidden same-origin iframe that contains just
// the card plus the page's stylesheets, then prints that document.
// This avoids the page furniture and the offset/blank-page problems of
// hiding the page with print CSS.
export function printVerificationResult() {
  if (typeof document === 'undefined') return;
  const node = document.querySelector('.verification-print-area');
  if (!node) {
    window.print();
    return;
  }
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
  if (!doc) {
    iframe.remove();
    window.print();
    return;
  }
  const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
    .map((el) => el.outerHTML)
    .join('\n');
  doc.open();
  doc.write(
    '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Verification Result</title>' +
      styles +
      '<style>@page{size:A4;margin:12mm}body{margin:0;background:#fff}' +
      '.verification-print-area{position:static !important;max-width:170mm !important;margin:0 auto !important;box-shadow:none !important}' +
      '.verification-print-area *{visibility:visible !important}</style>' +
      '</head><body>' +
      node.outerHTML +
      '</body></html>',
  );
  doc.close();
  const win = iframe.contentWindow;
  if (!win) {
    iframe.remove();
    window.print();
    return;
  }
  win.focus();
  // Images are same-origin/data URLs and already cached from the parent
  // page, so a short pause is enough for them to paint in the iframe.
  setTimeout(() => {
    win.print();
    setTimeout(() => iframe.remove(), 3000);
  }, 400);
}

export function VerificationCertificate({ record: rec }) {
  const welder = isWelder(rec);
  const status = statusOf(rec);
  const code = verificationCode(rec);
  const url = verificationUrl(rec);
  const tradeLine = welder ? 'Welder — ' + (rec.weldingProcess || '—') : (rec.trade || '').toUpperCase();
  const sigSrc = examinerSigSrc(rec);

  return (
    <>
      {/* Print: only this result card prints — no page header, form,
          buttons, footer or blank pages. The card is the whole print. */}
      <style>{`@media print {
  @page { size: A4; margin: 12mm; }
  body * { visibility: hidden !important; }
  .verification-print-area, .verification-print-area * { visibility: visible !important; }
  .verification-print-area { position: absolute !important; left: 0; right: 0; top: 0; width: 100%; max-width: 170mm; margin: 0 auto !important; }
  .verification-print-watermark { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
}`}</style>
    <div className="verification-print-area" style={{ position: 'relative', overflow: 'hidden', border: '1.5px solid #16233a', borderRadius: 6, background: '#fff', boxShadow: '0 1px 3px rgba(15,42,68,.08)' }}>
      <Corner />
      <Corner flip />

      {/* Faint GTI shield watermark, repeated across the background behind
          all content — low opacity so no text is hidden. */}
      <div aria-hidden="true" className="verification-print-watermark" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.03, backgroundImage: 'url(/card-logos/gti-shield.png)', backgroundRepeat: 'repeat', backgroundSize: '120px 120px', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }} />

      {/* GTI header, centred like the reference */}
      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '28px 40px 0', textAlign: 'center' }}>
        <img src="/card-logos/gti-shield-ref.png" alt="GTI shield" style={{ height: 48, width: 48, objectFit: 'contain' }} />
        <div style={{ marginTop: 8, fontSize: 20, fontWeight: 800, letterSpacing: '.04em', color: 'var(--navy)' }}>GULF TECHNICAL INSPECTION</div>
        <div style={{ marginTop: 4, fontSize: 11, fontWeight: 700, letterSpacing: '.3em', color: '#3ba8d8' }}>INSPECTION&nbsp;|&nbsp;TRAINING&nbsp;|&nbsp;CERTIFICATION</div>
      </div>

      {/* Certificate body */}
      <div style={{ position: 'relative', zIndex: 1, padding: '24px 32px 32px', textAlign: 'center' }}>
        {rec.photo ? (
          <img src={rec.photo} alt={'Photo of ' + rec.name} style={{ margin: '0 auto', height: 132, width: 112, borderRadius: 8, border: '1px solid var(--border)', objectFit: 'cover' }} />
        ) : (
          <div style={{ margin: '0 auto', height: 132, width: 112, borderRadius: 8, background: 'var(--navy)', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 32, fontWeight: 800, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>{initials(rec.name)}</div>
        )}
        <p style={{ display: 'inline-block', margin: '20px 0 0', borderBottom: '2px solid var(--navy)', paddingBottom: 4, fontSize: 22, fontWeight: 800, letterSpacing: '.04em', textTransform: 'uppercase', color: 'var(--navy)' }}>{rec.name}</p>
        <p style={{ margin: '12px 0 0', fontSize: 14, color: 'var(--muted)' }}>has completed training session in</p>
        <p style={{ margin: '4px 0 0', fontSize: 18, fontWeight: 800, letterSpacing: '.04em', textTransform: 'uppercase', color: 'var(--navy)' }}>{tradeLine}</p>
        <p style={{ margin: '16px 0 0', fontSize: 14, color: 'var(--muted)' }}>Certification number <strong style={{ color: 'var(--navy)' }}>{rec.certNo || code}</strong></p>
        <p style={{ margin: '4px 0 0', fontSize: 14, color: 'var(--muted)' }}>will be expired on <strong style={{ color: status === 'Expired' ? '#b42318' : 'var(--navy)' }}>{dashDate(rec.expiryDate)}</strong>.</p>
        <p style={{ margin: '8px 0 0', fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>GTI Contact <strong style={{ color: 'var(--navy)' }}>+966 50 962 4697</strong></p>
        {welder ? (
          <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--muted)' }}>Welding Process: <strong style={{ color: 'var(--navy)' }}>{rec.weldingProcess || '—'}</strong>&nbsp;•&nbsp; WPS No.: <strong style={{ color: 'var(--navy)' }}>{rec.wpsNo || '—'}</strong></p>
        ) : null}
        {status === 'Expired' ? (
          <p style={{ maxWidth: 480, margin: '12px auto 0', border: '1px solid #f5c66b', background: '#fffbeb', borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>This certificate has passed its expiry date. Contact the duty desk to check its current status.</p>
        ) : null}

        {/* One signature only — the record's examiner (Cluster Director). */}
        <div style={{ maxWidth: 560, margin: '28px auto 0', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 24, borderTop: '1px solid var(--border)', paddingTop: 20 }}>
          <div style={{ textAlign: 'left' }}>
            {sigSrc ? (
              <img src={sigSrc} alt={'Signature of ' + rec.examiner} style={{ height: 36, objectFit: 'contain' }} />
            ) : (
              <div style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: 24, color: 'var(--navy)' }}>{rec.examiner || '—'}</div>
            )}
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 4, marginTop: 4 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--navy)' }}>{rec.examiner || '—'}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>Cluster Director</div>
            </div>
          </div>
          <div style={{ flexShrink: 0, textAlign: 'center' }}>
            <Qr text={url} size={104} />
            <div style={{ marginTop: 8, fontSize: 12, fontWeight: 800, color: 'var(--navy)' }}>{code}</div>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>Scan to verify</div>
          </div>
        </div>

        {/* Accreditation logos */}
        <div style={{ marginTop: 24, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
          {[
            ['/card-logos/iadc-trans.png', 'IADC'],
            ['/card-logos/ias-trans.png', 'IAS Accredited'],
            ['/card-logos/iaf-trans.png', 'IAF — International Accreditation Forum'],
            ['/card-logos/leea-trans.png', 'LEEA'],
            ['/card-logos/vision-2030-trans.png', 'Vision 2030'],
          ].map(([src, alt]) => (
            <img key={src} src={src} alt={alt} style={{ height: 32, objectFit: 'contain' }} />
          ))}
        </div>
        <p style={{ margin: '16px 0 0', textAlign: 'center', fontSize: 11, color: 'var(--muted)' }}>gulftechnicalinspection.com&nbsp;&nbsp;•&nbsp;&nbsp;info@gulftechnicalinspection.com&nbsp;&nbsp;•&nbsp;&nbsp;+966 50 962 4697</p>
      </div>
    </div>
    </>
  );
}
