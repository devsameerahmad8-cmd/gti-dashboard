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
    Valid: { bg: 'linear-gradient(180deg,#159a6c,#0e7a55)', shadow: '0 10px 22px rgba(18,128,92,.35)', label: 'VALID CERTIFICATE' },
    Expired: { bg: 'linear-gradient(180deg,#c92a1d,#a11d12)', shadow: '0 10px 22px rgba(180,35,24,.35)', label: 'EXPIRED CERTIFICATE' },
    'Expiring soon': { bg: 'linear-gradient(180deg,#d97706,#b54708)', shadow: '0 10px 22px rgba(181,71,8,.35)', label: 'EXPIRING SOON' },
  }[status];
  const detailCell = { padding: '13px 14px', textAlign: 'center' };
  const detailLabel = { fontSize: 10, fontWeight: 800, letterSpacing: '.24em', color: '#a9871f' };
  const detailValue = { marginTop: 6, fontSize: 18, fontWeight: 900, color: '#08274c', overflowWrap: 'anywhere' };
  const corner = (style) => (
    <svg aria-hidden="true" width="54" height="54" viewBox="0 0 54 54" style={{ position: 'absolute', ...style }}>
      <path d="M2 52 V14 Q2 2 14 2 H52" fill="none" stroke="#0a2f57" strokeWidth="3" />
      <path d="M8 52 V18 Q8 8 18 8 H52" fill="none" stroke="#c9a227" strokeWidth="1.6" />
    </svg>
  );

  return (
    <>
      {/* Print: only this result card prints — no page header, form,
          buttons, footer or blank pages. The card is the whole print. */}
      <style>{`@media print {
  /* Download / print: the whole result on ONE A4 page (Sameer,
     2026-12-14). Everything except the card is removed, the card
     prints at a fixed desktop width scaled to fit the page —
     verified 1 page for operator, welder and long-name results. */
  @page { size: A4 portrait; margin: 8mm; }
  html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
  body *:not(:has(.verification-print-area)):not(.verification-print-area):not(.verification-print-area *) { display: none !important; }
  .verification-print-area { width: 820px; max-width: none; zoom: 0.78; margin: 0 auto !important; break-inside: avoid; page-break-inside: avoid; box-shadow: none !important; }
  .verification-print-area .vrf-details { grid-template-columns: repeat(4, 1fr) !important; }
  .verification-print-area .vrf-signrow { flex-wrap: nowrap !important; }
  .verification-print-area * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
}`}</style>
      {/* Mobile: perfect fit on phones (Sameer, 2026-12-15) — footer
          never clips, seal/QR/logos scale down, no sideways overflow.
          Screen only; desktop and print keep the designed sizes. */}
      <style>{`@media screen and (max-width: 560px) {
  .verification-print-area { border-radius: 16px !important; }
  .verification-print-area .vrf-pad { padding-left: 20px !important; padding-right: 20px !important; }
  .verification-print-area .vrf-company { font-size: 19px !important; letter-spacing: .03em !important; }
  .verification-print-area .vrf-tagline { font-size: 8.5px !important; letter-spacing: .2em !important; }
  .verification-print-area .vrf-certlabel { font-size: 9.5px !important; letter-spacing: .2em !important; }
  .verification-print-area .vrf-photo-wrap { width: 150px !important; }
  .verification-print-area .vrf-photo-halo { width: 190px !important; height: 190px !important; }
  .verification-print-area .vrf-photo-inner { width: 122px !important; height: 136px !important; margin: 0 auto !important; }
  .verification-print-area .vrf-name { font-size: 24px !important; overflow-wrap: anywhere !important; }
  .verification-print-area .vrf-trade { font-size: 16.5px !important; letter-spacing: .06em !important; overflow-wrap: anywhere !important; }
  .verification-print-area .vrf-details { margin-left: 20px !important; margin-right: 20px !important; grid-template-columns: repeat(2, 1fr) !important; }
  .verification-print-area .vrf-details > div { padding: 10px 8px !important; }
  .verification-print-area .vrf-status { margin-left: 20px !important; margin-right: 20px !important; }
  .verification-print-area .vrf-signrow { margin-left: 20px !important; margin-right: 20px !important; flex-direction: column !important; align-items: center !important; gap: 16px !important; }
  .verification-print-area .vrf-sig { text-align: center !important; min-width: 0 !important; }
  .verification-print-area .vrf-seal { width: 76px !important; height: 76px !important; }
  .verification-print-area .vrf-seal svg { width: 76px !important; height: 76px !important; }
  .verification-print-area .vrf-seal img { width: 30px !important; height: 30px !important; }
  .verification-print-area .vrf-seal-text { bottom: 12px !important; font-size: 6.5px !important; }
  .verification-print-area .vrf-qr { padding: 10px 12px !important; }
  .verification-print-area .vrf-qr svg, .verification-print-area .vrf-qr canvas, .verification-print-area .vrf-qr img { width: 84px !important; height: 84px !important; }
  .verification-print-area .vrf-logos { margin-left: 20px !important; margin-right: 20px !important; gap: 14px 18px !important; }
  .verification-print-area .vrf-logos img { height: 24px !important; max-width: 30% !important; }
  .verification-print-area .vrf-footer { margin: 16px 16px 16px !important; padding: 12px 14px !important; font-size: 11.5px !important; line-height: 1.75 !important; overflow-wrap: anywhere !important; }
  .verification-print-area .vrf-foot-part { display: block !important; }
  .verification-print-area .vrf-foot-dot { display: none !important; }
}`}</style>
    <div className="verification-print-area" style={{ position: 'relative', overflow: 'hidden', borderRadius: 20, background: 'radial-gradient(120% 90% at 50% 0%,#ffffff 55%,#f4f8fd 100%)', border: '1px solid #d9c27a', boxShadow: '0 24px 54px rgba(8,39,76,.20)', fontFamily: 'Arial, Helvetica, sans-serif', color: '#10233f' }}>
      {/* Gold double frame + corner flourishes */}
      <div aria-hidden="true" style={{ position: 'absolute', inset: 10, border: '1.5px solid #c9a227', borderRadius: 14, pointerEvents: 'none' }} />
      <div aria-hidden="true" style={{ position: 'absolute', inset: 15, border: '0.75px solid #e3c565', borderRadius: 11, pointerEvents: 'none' }} />
      {corner({ top: 10, left: 10 })}
      {corner({ top: 10, right: 10, transform: 'scaleX(-1)' })}
      {corner({ bottom: 10, left: 10, transform: 'scaleY(-1)' })}
      {corner({ bottom: 10, right: 10, transform: 'scale(-1,-1)' })}
      {/* One faint shield watermark behind the body */}
      <img src="/card-logos/gti-shield.png" alt="" aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '54%', transform: 'translate(-50%,-50%)', width: 380, opacity: 0.04, pointerEvents: 'none' }} />

      {/* Header: shield in a gold ring, company name, status pill */}
      <div className="vrf-pad" style={{ position: 'relative', padding: '26px 48px 0', textAlign: 'center' }}>
        <div style={{ width: 84, height: 84, margin: '0 auto', borderRadius: '50%', background: 'radial-gradient(circle at 50% 38%,#ffffff,#eef4fc)', border: '2px solid #c9a227', boxShadow: '0 0 0 5px #fff,0 0 0 6.5px #e3c565,0 10px 22px rgba(8,39,76,.16)', display: 'grid', placeItems: 'center' }}>
          <img src="/card-logos/gti-shield-ref.png" alt="GTI shield" style={{ width: 58, height: 58, objectFit: 'contain' }} />
        </div>
        <div style={{ marginTop: 18, fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 27, fontWeight: 700, letterSpacing: '.06em', color: '#08274c' }} className="vrf-company">GULF TECHNICAL INSPECTION</div>
        <div style={{ marginTop: 7, fontSize: 11, fontWeight: 700, letterSpacing: '.42em', color: '#c9a227' }} className="vrf-tagline">INSPECTION&nbsp;&nbsp;|&nbsp;&nbsp;TRAINING&nbsp;&nbsp;|&nbsp;&nbsp;CERTIFICATION</div>
        <div style={{ margin: '18px auto 0', display: 'flex', alignItems: 'center', gap: 12, maxWidth: 520 }}>
          <div style={{ flex: 1, height: 1, background: 'linear-gradient(90deg,transparent,#c9a227)' }} />
          <div style={{ width: 8, height: 8, background: '#c9a227', transform: 'rotate(45deg)', flexShrink: 0 }} />
          <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.34em', color: '#0a2f57', whiteSpace: 'nowrap' }} className="vrf-certlabel">CERTIFICATE VERIFICATION</div>
          <div style={{ width: 8, height: 8, background: '#c9a227', transform: 'rotate(45deg)', flexShrink: 0 }} />
          <div style={{ flex: 1, height: 1, background: 'linear-gradient(90deg,#c9a227,transparent)' }} />
        </div>
        <div style={{ marginTop: 18, display: 'inline-flex', alignItems: 'center', gap: 9, background: statusStyle.bg, color: '#fff', fontSize: 15, fontWeight: 900, letterSpacing: '.14em', padding: '10px 26px', borderRadius: 999, boxShadow: statusStyle.shadow + ',inset 0 0 0 1.5px rgba(255,255,255,.35)' }}>
          {status === 'Expired' ? (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" /></svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          )}
          {statusStyle.label}
        </div>
      </div>

      {/* Holder: arch photo in a gold frame, serif name, trade */}
      <div className="vrf-pad" style={{ position: 'relative', padding: '20px 48px 0', textAlign: 'center' }}>
        {/* Holder photo: layered gold arch frame, white mat, golden halo,
            shine — the hero image of the result (2026-12-14). */}
        <div className="vrf-photo-wrap" style={{ position: 'relative', width: 190, margin: '0 auto' }}>
          <div aria-hidden="true" className="vrf-photo-halo" style={{ position: 'absolute', left: '50%', top: '46%', transform: 'translate(-50%,-50%)', width: 250, height: 250, borderRadius: '50%', background: 'radial-gradient(circle,rgba(227,197,101,.38) 0%,rgba(227,197,101,.14) 45%,rgba(227,197,101,0) 70%)', pointerEvents: 'none' }} />
          <div style={{ position: 'relative', padding: 6, borderRadius: '88px 88px 18px 18px', background: 'linear-gradient(165deg,#f2dd9a 0%,#d9b64a 38%,#a9871f 72%,#e3c565 100%)', boxShadow: '0 22px 40px rgba(8,39,76,.28),inset 0 1px 0 rgba(255,255,255,.7)' }}>
            <div style={{ padding: 5, borderRadius: '82px 82px 14px 14px', background: '#fff', boxShadow: 'inset 0 0 0 1px #e7d194' }}>
              <div className="vrf-photo-inner" style={{ position: 'relative', width: 162, height: 180, borderRadius: '78px 78px 11px 11px', overflow: 'hidden', background: 'linear-gradient(180deg,#0d3a73,#08274c)', boxShadow: 'inset 0 0 0 1.5px rgba(201,162,39,.65)' }}>
                {rec.photo ? (
                  <img src={rec.photo} alt={'Photo of ' + rec.name} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 15%' }} />
                ) : (
                  <>
                    <img src="/card-logos/gti-shield.png" alt="" aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: 120, opacity: 0.14 }} />
                    <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: '#fff', fontSize: 54, fontWeight: 900, fontFamily: 'Georgia, serif', textShadow: '0 3px 14px rgba(0,0,0,.35)' }}>{initials(rec.name)}</div>
                  </>
                )}
                <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(115deg,rgba(255,255,255,.28) 0%,rgba(255,255,255,.06) 34%,rgba(255,255,255,0) 55%)', pointerEvents: 'none' }} />
              </div>
            </div>
          </div>
          <div aria-hidden="true" style={{ position: 'relative', margin: '14px auto 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            <div style={{ width: 44, height: 1.5, background: 'linear-gradient(90deg,transparent,#c9a227)' }} />
            <div style={{ width: 7, height: 7, background: '#c9a227', transform: 'rotate(45deg)' }} />
            <div style={{ width: 9, height: 9, background: '#0a2f57', transform: 'rotate(45deg)', border: '1.5px solid #c9a227' }} />
            <div style={{ width: 7, height: 7, background: '#c9a227', transform: 'rotate(45deg)' }} />
            <div style={{ width: 44, height: 1.5, background: 'linear-gradient(90deg,#c9a227,transparent)' }} />
          </div>
        </div>
        <div style={{ marginTop: 22, fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: 16, color: '#5b6b82' }}>This is to certify that</div>
        <div style={{ marginTop: 8, fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 33, fontWeight: 700, letterSpacing: '.04em', color: '#08274c', textTransform: 'uppercase', lineHeight: 1.15 }} className="vrf-name">{rec.name}</div>
        <div style={{ margin: '14px auto 0', width: 180, height: 2, background: 'linear-gradient(90deg,transparent,#c9a227,transparent)' }} />
        <div style={{ marginTop: 14, fontSize: 14.5, color: '#5b6b82' }}>has successfully completed the training session in</div>
        <div style={{ marginTop: 10, fontSize: 23, fontWeight: 900, letterSpacing: '.1em', color: '#0a2f57', textTransform: 'uppercase' }} className="vrf-trade">{tradeLine}</div>
      </div>

      {/* Detail strip */}
      <div className="vrf-details" style={{ position: 'relative', margin: '20px 48px 0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', borderTop: '1px solid #e7d194', borderBottom: '1px solid #e7d194' }}>
        <div style={{ ...detailCell, borderRight: '1px solid #f0e3ba' }}>
          <div style={detailLabel}>CERTIFICATE NO.</div>
          <div style={detailValue}>{rec.certNo || code}</div>
        </div>
        <div style={{ ...detailCell, borderRight: '1px solid #f0e3ba' }}>
          <div style={detailLabel}>DATE OF ISSUE</div>
          <div style={detailValue}>{dashDate(rec.issueDate)}</div>
        </div>
        <div style={{ ...detailCell, borderRight: '1px solid #f0e3ba' }}>
          <div style={detailLabel}>EXPIRY DATE</div>
          <div style={{ ...detailValue, color: status === 'Expired' ? '#b42318' : '#08274c' }}>{dashDate(rec.expiryDate)}</div>
        </div>
        <div style={detailCell}>
          <div style={detailLabel}>COMPANY</div>
          <div style={detailValue}>{rec.company || '—'}</div>
        </div>
        {welder ? (
          <>
            <div style={{ ...detailCell, borderRight: '1px solid #f0e3ba', borderTop: '1px solid #f0e3ba' }}>
              <div style={detailLabel}>WELDING PROCESS</div>
              <div style={detailValue}>{rec.weldingProcess || '—'}</div>
            </div>
            <div style={{ ...detailCell, borderTop: '1px solid #f0e3ba' }}>
              <div style={detailLabel}>WPS NO.</div>
              <div style={detailValue}>{rec.wpsNo || '—'}</div>
            </div>
          </>
        ) : null}
      </div>

      {/* Status note */}
      {status === 'Expired' ? (
        <div className="vrf-status" style={{ position: 'relative', margin: '16px 48px 0', background: '#fdecea', border: '1px solid #f5c6c0', borderRadius: 12, padding: '13px 18px', fontSize: 13.5, color: '#8a1f16', fontWeight: 600, textAlign: 'center' }}>
          This certificate expired on <strong>{dashDate(rec.expiryDate)}</strong>. Contact Gulf Technical Inspection at <strong>+966 50 962 4697</strong> to check its current status.
        </div>
      ) : status === 'Expiring soon' ? (
        <div className="vrf-status" style={{ position: 'relative', margin: '16px 48px 0', background: '#fffaeb', border: '1px solid #f5d9a8', borderRadius: 12, padding: '13px 18px', fontSize: 13.5, color: '#7a3a06', fontWeight: 600, textAlign: 'center' }}>
          This certificate is <strong>valid</strong> but expires soon, on <strong>{dashDate(rec.expiryDate)}</strong>. GTI Contact <strong>+966 50 962 4697</strong>
        </div>
      ) : (
        <div className="vrf-status" style={{ position: 'relative', margin: '16px 48px 0', background: '#e9f6f0', border: '1px solid #bfe3d2', borderRadius: 12, padding: '13px 18px', display: 'flex', gap: 11, alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="10" fill="#12805c" /><path d="M8 12.5l2.6 2.6L16 9.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <div style={{ fontSize: 13.5, color: '#0c5c40', fontWeight: 600 }}>This certificate is <strong>valid</strong> and recorded with Gulf Technical Inspection. GTI Contact <strong>+966 50 962 4697</strong></div>
        </div>
      )}

      {/* Signature, gold seal, QR */}
      <div className="vrf-signrow" style={{ position: 'relative', margin: '20px 48px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24, flexWrap: 'wrap' }}>
        <div className="vrf-sig" style={{ textAlign: 'left', minWidth: 200 }}>
          {sigSrc ? (
            <img src={sigSrc} alt={'Signature of ' + rec.examiner} style={{ height: 44, objectFit: 'contain' }} />
          ) : (
            <div style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: 27, color: '#08274c' }}>{rec.examiner || '—'}</div>
          )}
          <div style={{ marginTop: 8, borderTop: '2px solid #c9a227', paddingTop: 7 }}>
            <div style={{ fontSize: 13, fontWeight: 900, color: '#08274c', letterSpacing: '.04em' }}>{rec.examiner || '—'}</div>
            <div style={{ fontSize: 11.5, color: '#5b6b82', marginTop: 2 }}>Examiner — Cluster Director</div>
          </div>
        </div>
        <div aria-hidden="true" className="vrf-seal" style={{ position: 'relative', width: 104, height: 104, flexShrink: 0, margin: '0 auto' }}>
          <svg viewBox="0 0 104 104" width="104" height="104">
            <defs><radialGradient id="gti-seal" cx="50%" cy="38%" r="72%"><stop offset="0%" stopColor="#f2dd9a" /><stop offset="55%" stopColor="#d9b64a" /><stop offset="100%" stopColor="#a9871f" /></radialGradient></defs>
            <circle cx="52" cy="52" r="49" fill="url(#gti-seal)" />
            <circle cx="52" cy="52" r="49" fill="none" stroke="#8a6d14" strokeWidth="1.4" strokeDasharray="3 3.4" />
            <circle cx="52" cy="52" r="40" fill="none" stroke="#fff7dd" strokeWidth="1.6" />
            <circle cx="52" cy="52" r="36.5" fill="none" stroke="#8a6d14" strokeWidth="0.9" />
          </svg>
          <img src="/card-logos/gti-shield-ref.png" alt="" style={{ position: 'absolute', left: '50%', top: '44%', transform: 'translate(-50%,-50%)', width: 42, height: 42, objectFit: 'contain' }} />
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 17, textAlign: 'center', fontSize: 8.5, fontWeight: 900, letterSpacing: '.22em', color: '#5f4a08' }} className="vrf-seal-text">VERIFIED</div>
        </div>
        <div className="vrf-qr" style={{ textAlign: 'center', border: '1px solid #e7d194', borderRadius: 14, padding: '12px 14px', background: '#fffdf6' }}>
          <Qr text={url} size={104} />
          <div style={{ marginTop: 8, fontSize: 12.5, fontWeight: 900, color: '#08274c' }}>{code}</div>
          <div style={{ fontSize: 11, color: '#5b6b82', marginTop: 2 }}>Scan to verify</div>
        </div>
      </div>

      {/* Accreditation logos */}
      <div className="vrf-logos" style={{ position: 'relative', margin: '18px 48px 0', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 24 }}>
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

      {/* Navy contact footer */}
      <div className="vrf-footer" style={{ position: 'relative', margin: '20px 26px 20px', borderRadius: 12, background: 'linear-gradient(90deg,#061d3a,#08274c 55%,#0a3a73)', padding: '15px 24px', textAlign: 'center', fontSize: 12.5, color: '#dbe7f5', borderTop: '3px solid #c9a227' }}>
        <span className="vrf-foot-part"><strong style={{ color: '#e3c565' }}>gulftechnicalinspection.com</strong></span><span className="vrf-foot-dot">&nbsp;&nbsp;•&nbsp;&nbsp;</span><span className="vrf-foot-part">info@gulftechnicalinspection.com</span><span className="vrf-foot-dot">&nbsp;&nbsp;•&nbsp;&nbsp;</span><span className="vrf-foot-part">+966 50 962 4697</span>
      </div>
    </div>
    </>
  );
}
