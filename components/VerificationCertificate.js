'use client';
import { Qr } from './Outputs';
import { fmtDate, isWelder, verificationCode, verificationUrl } from '../lib/store';

// Public verification result — redesigned 2026-12-14 at Sameer's request:
// NOT like Inspectify. GTI's own premium look — deep navy header band with
// the shield in a gold ring, a clear VALID / EXPIRED status pill, gold
// frame, photo in a gold frame, trade ribbon, detail boxes, signature +
// QR, accreditation logos and a navy contact footer. No teal corners.
//
// GTI branding only — GTI shield and GTI contacts throughout. The sticker
// number is a lookup key only and is NEVER shown in the result; the GTI
// contact number (+966 50 962 4697) stays visible, as Sameer asked.
// Same display on both sites, written with inline styles so the print
// iframe (which copies stylesheets) renders it identically.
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
  const statusStyle = {
    Valid: { bg: '#12805c', label: 'VALID' },
    Expired: { bg: '#b42318', label: 'EXPIRED' },
    'Expiring soon': { bg: '#b54708', label: 'EXPIRING SOON' },
  }[status];
  const detailBox = { background: '#f2f6fc', border: '1px solid #dce7f5', borderRadius: 12, padding: '13px 16px' };
  const detailLabel = { fontSize: 10, fontWeight: 800, letterSpacing: '.2em', color: '#7a8aa3' };
  const detailValue = { marginTop: 5, fontSize: 17, fontWeight: 900, color: '#08274c', overflowWrap: 'anywhere' };

  return (
    <>
      {/* Print: only this result card prints — no page header, form,
          buttons, footer or blank pages. The card is the whole print. */}
      <style>{`@media print {
  @page { size: A4; margin: 12mm; }
  body * { visibility: hidden !important; }
  .verification-print-area, .verification-print-area * { visibility: visible !important; }
  .verification-print-area { position: absolute !important; left: 0; right: 0; top: 0; width: 100%; max-width: 170mm; margin: 0 auto !important; }
  .verification-print-area * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
}`}</style>
    <div className="verification-print-area" style={{ position: 'relative', overflow: 'hidden', borderRadius: 18, background: '#fff', border: '1px solid #d9c27a', boxShadow: '0 18px 44px rgba(8,39,76,.16)', fontFamily: 'Arial, Helvetica, sans-serif', color: '#10233f' }}>
      {/* Navy header band: shield in a gold ring, company name, status pill */}
      <div style={{ position: 'relative', background: 'linear-gradient(115deg,#061d3a 0%,#08274c 45%,#0a3a73 78%,#0f5ce8 130%)', padding: '22px 28px 20px', display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#fff', border: '2px solid #c9a227', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
          <img src="/card-logos/gti-shield-ref.png" alt="GTI shield" style={{ width: 46, height: 46, objectFit: 'contain' }} />
        </div>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ fontSize: 23, fontWeight: 900, letterSpacing: '.03em', color: '#fff', lineHeight: 1.15 }}>GULF TECHNICAL INSPECTION</div>
          <div style={{ marginTop: 5, fontSize: 11, fontWeight: 700, letterSpacing: '.32em', color: '#e3c565' }}>INSPECTION&nbsp;|&nbsp;TRAINING&nbsp;|&nbsp;CERTIFICATION</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '.28em', color: '#bcd8f5' }}>CERTIFICATE VERIFICATION</div>
          <div style={{ marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 7, background: statusStyle.bg, color: '#fff', fontSize: 14, fontWeight: 900, letterSpacing: '.08em', padding: '7px 16px', borderRadius: 999 }}>
            {status === 'Expired' ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" /></svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            )}
            {statusStyle.label}
          </div>
        </div>
      </div>
      <div style={{ height: 4, background: 'linear-gradient(90deg,#c9a227,#e3c565 45%,#c9a227)' }} />

      {/* One faint shield watermark behind the body */}
      <img src="/card-logos/gti-shield.png" alt="" aria-hidden="true" className="verification-print-watermark" style={{ position: 'absolute', left: '50%', top: '56%', transform: 'translate(-50%,-50%)', width: 340, opacity: 0.045, pointerEvents: 'none' }} />

      {/* Holder: photo in a gold frame, name, trade ribbon */}
      <div style={{ position: 'relative', padding: '28px 32px 8px', display: 'flex', gap: 26, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ padding: 5, borderRadius: 16, background: 'linear-gradient(160deg,#e3c565,#c9a227)', flexShrink: 0, margin: '0 auto' }}>
          {rec.photo ? (
            <img src={rec.photo} alt={'Photo of ' + rec.name} style={{ display: 'block', width: 132, height: 152, borderRadius: 12, objectFit: 'cover' }} />
          ) : (
            <div style={{ width: 132, height: 152, borderRadius: 12, background: '#0a2f57', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 40, fontWeight: 900 }}>{initials(rec.name)}</div>
          )}
        </div>
        <div style={{ flex: 1, minWidth: 260 }}>
          <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.26em', color: '#c9a227' }}>CERTIFICATE HOLDER</div>
          <div style={{ marginTop: 6, fontSize: 30, fontWeight: 900, letterSpacing: '.02em', color: '#08274c', textTransform: 'uppercase', lineHeight: 1.15 }}>{rec.name}</div>
          <div style={{ marginTop: 8, fontSize: 14, color: '#5b6b82' }}>has successfully completed the training session in</div>
          <div style={{ marginTop: 12, display: 'inline-block', background: 'linear-gradient(90deg,#08274c,#0a3a73)', color: '#fff', fontSize: 17, fontWeight: 900, letterSpacing: '.06em', textTransform: 'uppercase', padding: '10px 20px', borderRadius: 10, borderBottom: '3px solid #c9a227' }}>{tradeLine}</div>
        </div>
      </div>

      {/* Detail boxes */}
      <div style={{ position: 'relative', padding: '20px 32px 4px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: 12 }}>
        <div style={detailBox}>
          <div style={detailLabel}>CERTIFICATE NO.</div>
          <div style={detailValue}>{rec.certNo || code}</div>
        </div>
        <div style={detailBox}>
          <div style={detailLabel}>DATE OF ISSUE</div>
          <div style={detailValue}>{dashDate(rec.issueDate)}</div>
        </div>
        <div style={detailBox}>
          <div style={detailLabel}>EXPIRY DATE</div>
          <div style={{ ...detailValue, color: status === 'Expired' ? '#b42318' : '#08274c' }}>{dashDate(rec.expiryDate)}</div>
        </div>
        <div style={detailBox}>
          <div style={detailLabel}>COMPANY</div>
          <div style={detailValue}>{rec.company || '—'}</div>
        </div>
        {welder ? (
          <>
            <div style={detailBox}>
              <div style={detailLabel}>WELDING PROCESS</div>
              <div style={detailValue}>{rec.weldingProcess || '—'}</div>
            </div>
            <div style={detailBox}>
              <div style={detailLabel}>WPS NO.</div>
              <div style={detailValue}>{rec.wpsNo || '—'}</div>
            </div>
          </>
        ) : null}
      </div>

      {/* Status note */}
      {status === 'Expired' ? (
        <div style={{ position: 'relative', margin: '16px 32px 0', background: '#fdecea', border: '1px solid #f5c6c0', borderRadius: 12, padding: '12px 16px', fontSize: 13.5, color: '#8a1f16', fontWeight: 600 }}>
          This certificate expired on <strong>{dashDate(rec.expiryDate)}</strong>. Contact Gulf Technical Inspection at <strong>+966 50 962 4697</strong> to check its current status.
        </div>
      ) : status === 'Expiring soon' ? (
        <div style={{ position: 'relative', margin: '16px 32px 0', background: '#fffaeb', border: '1px solid #f5d9a8', borderRadius: 12, padding: '12px 16px', fontSize: 13.5, color: '#7a3a06', fontWeight: 600 }}>
          This certificate is <strong>valid</strong> but expires soon, on <strong>{dashDate(rec.expiryDate)}</strong>. GTI Contact <strong>+966 50 962 4697</strong>
        </div>
      ) : (
        <div style={{ position: 'relative', margin: '16px 32px 0', background: '#e6f4ee', border: '1px solid #bfe3d2', borderRadius: 12, padding: '12px 16px', display: 'flex', gap: 10, alignItems: 'center' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="10" fill="#12805c" /><path d="M8 12.5l2.6 2.6L16 9.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <div style={{ fontSize: 13.5, color: '#0c5c40', fontWeight: 600 }}>This certificate is <strong>valid</strong> and recorded with Gulf Technical Inspection. GTI Contact <strong>+966 50 962 4697</strong></div>
        </div>
      )}

      {/* Signature + QR */}
      <div style={{ position: 'relative', margin: '22px 32px 0', paddingTop: 20, borderTop: '1px solid #e3ebf5', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24, flexWrap: 'wrap' }}>
        <div>
          {sigSrc ? (
            <img src={sigSrc} alt={'Signature of ' + rec.examiner} style={{ height: 42, objectFit: 'contain' }} />
          ) : (
            <div style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: 26, color: '#08274c' }}>{rec.examiner || '—'}</div>
          )}
          <div style={{ marginTop: 6, borderTop: '2px solid #c9a227', paddingTop: 6, minWidth: 190 }}>
            <div style={{ fontSize: 13, fontWeight: 900, color: '#08274c' }}>{rec.examiner || '—'}</div>
            <div style={{ fontSize: 11.5, color: '#5b6b82', marginTop: 2 }}>Examiner — Cluster Director</div>
          </div>
        </div>
        <div style={{ textAlign: 'center', border: '1px solid #dce7f5', borderRadius: 14, padding: '12px 14px', background: '#fff' }}>
          <Qr text={url} size={104} />
          <div style={{ marginTop: 8, fontSize: 12.5, fontWeight: 900, color: '#08274c' }}>{code}</div>
          <div style={{ fontSize: 11, color: '#5b6b82', marginTop: 2 }}>Scan to verify</div>
        </div>
      </div>

      {/* Accreditation logos */}
      <div style={{ position: 'relative', margin: '24px 32px 0', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 22 }}>
        {[
          ['/card-logos/iadc-trans.png', 'IADC'],
          ['/card-logos/ias-trans.png', 'IAS Accredited'],
          ['/card-logos/iaf-trans.png', 'IAF — International Accreditation Forum'],
          ['/card-logos/leea-trans.png', 'LEEA'],
          ['/card-logos/vision-2030-trans.png', 'Vision 2030'],
        ].map(([src, alt]) => (
          <img key={src} src={src} alt={alt} style={{ height: 34, objectFit: 'contain' }} />
        ))}
      </div>

      {/* Navy contact footer */}
      <div style={{ position: 'relative', marginTop: 24, background: 'linear-gradient(90deg,#061d3a,#08274c 55%,#0a3a73)', padding: '14px 28px', textAlign: 'center', fontSize: 12.5, color: '#dbe7f5' }}>
        <strong style={{ color: '#e3c565' }}>gulftechnicalinspection.com</strong>&nbsp;&nbsp;•&nbsp;&nbsp;info@gulftechnicalinspection.com&nbsp;&nbsp;•&nbsp;&nbsp;+966 50 962 4697
      </div>
    </div>
    </>
  );
}
