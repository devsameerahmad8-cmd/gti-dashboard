'use client';
import { Qr } from './Outputs';
import { fmtDate, isWelder, verificationCode, verificationUrl } from '../lib/store';

// Public verification result — a clean GTI certificate card, in GTI's own
// navy/sand design (same display as the main site's /verification page,
// written with inline styles because this repo uses plain CSS, not Tailwind).
// This is what a QR scan lands on: photo, name, trade, certificate number,
// expiry, examiner signature, QR and the accreditation logos. It is NOT a
// copy of Inspectify's validation card.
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

export function VerificationCertificate({ record: rec }) {
  const welder = isWelder(rec);
  const status = statusOf(rec);
  const code = verificationCode(rec);
  const url = verificationUrl(rec);
  const tradeLine = welder ? 'Welder — ' + (rec.weldingProcess || '—') : (rec.trade || '').toUpperCase();

  const details = welder
    ? [
        ['Company', rec.company],
        ['ID / Iqama No.', rec.iqama],
        ['AWS Standard', rec.awsStandard || '—'],
        ['Welding Process', rec.weldingProcess || '—'],
        ['Test Position', rec.testPosition || '—'],
        ['Positions Qualified', rec.positionsQualified || '—'],
        ['WPS No.', rec.wpsNo || '—'],
        ['Electrode Class', rec.electrodeClass || '—'],
        ['Reference ID', rec.referenceId || '—'],
        ['Sticker No.', rec.stickerNo || '—'],
        ['Date of Issue', fmtDate(rec.issueDate)],
        ['Expiry Date', fmtDate(rec.expiryDate)],
        ['GTI Contact Number', '+966 50 962 4697'],
      ]
    : [
        ['Company', rec.company],
        ['ID / Iqama No.', rec.iqama],
        ['Employee No.', rec.employeeNo || '—'],
        ['Reference ID', rec.referenceId || '—'],
        ['Sticker No.', rec.stickerNo || '—'],
        ['Date of Issue', fmtDate(rec.issueDate)],
        ['Expiry Date', fmtDate(rec.expiryDate)],
        ['Examiner', rec.examiner || '—'],
        ['GTI Contact Number', '+966 50 962 4697'],
      ];

  return (
    <div style={{ overflow: 'hidden', border: '1px solid var(--border)', borderRadius: 16, background: '#fff', boxShadow: '0 1px 3px rgba(15,42,68,.08)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, background: 'var(--navy)', padding: '20px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img src="/card-logos/gti-shield.png" alt="GTI shield" style={{ height: 44, width: 44, objectFit: 'contain' }} />
          <div>
            <div style={{ color: '#fff', fontWeight: 800, fontSize: 18, lineHeight: 1.2 }}>Gulf Technical Inspection</div>
            <div style={{ color: 'rgba(255,255,255,.7)', fontSize: 11, fontWeight: 700, letterSpacing: '.28em', marginTop: 2 }}>CERTIFICATE VERIFICATION</div>
          </div>
        </div>
        <span style={{ flexShrink: 0, borderRadius: 999, padding: '6px 14px', fontSize: 12, fontWeight: 800, background: status === 'Valid' ? 'rgba(16,185,129,.25)' : 'rgba(245,158,11,.25)', color: status === 'Valid' ? '#6ee7b7' : '#fcd34d' }}>
          {status === 'Valid' ? '✓ Verified' : '✓ Verified — ' + status}
        </span>
      </div>

      <div style={{ padding: '32px 24px', textAlign: 'center' }}>
        {rec.photo ? (
          <img src={rec.photo} alt={'Photo of ' + rec.name} style={{ margin: '0 auto', height: 128, width: 128, borderRadius: 16, border: '1px solid var(--border)', objectFit: 'cover' }} />
        ) : (
          <div style={{ margin: '0 auto', height: 128, width: 128, borderRadius: 16, background: 'var(--navy)', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 32, fontWeight: 800 }}>{initials(rec.name)}</div>
        )}
        <p style={{ margin: '20px 0 0', fontSize: 22, fontWeight: 800, letterSpacing: '.04em', textTransform: 'uppercase', color: 'var(--navy)' }}>{rec.name}</p>
        <p style={{ margin: '12px 0 0', fontSize: 14, color: 'var(--muted)' }}>has completed training session in</p>
        <p style={{ margin: '4px 0 0', fontSize: 18, fontWeight: 800, letterSpacing: '.04em', textTransform: 'uppercase', color: 'var(--navy)' }}>{tradeLine}</p>
        <p style={{ margin: '16px 0 0', fontSize: 14, color: 'var(--muted)' }}>Certification number <strong style={{ color: 'var(--navy)' }}>{code}</strong></p>
        <p style={{ margin: '4px 0 0', fontSize: 14, color: 'var(--muted)' }}>will be expired on <strong style={{ color: status === 'Expired' ? '#b42318' : 'var(--navy)' }}>{dashDate(rec.expiryDate)}</strong></p>
        {status === 'Expired' ? (
          <p style={{ maxWidth: 480, margin: '12px auto 0', border: '1px solid #f5c66b', background: '#fffbeb', borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>This certificate has passed its expiry date. Contact the duty desk to check its current status.</p>
        ) : null}

        <div style={{ maxWidth: 560, margin: '28px auto 0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 24px', borderTop: '1px solid var(--border)', paddingTop: 24, textAlign: 'left' }}>
          {details.map(([label, value]) => (
            <div key={label}>
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.18em', textTransform: 'uppercase', color: '#3ba8d8' }}>{label}</div>
              <div style={{ marginTop: 2, fontSize: 14, fontWeight: 700, color: 'var(--navy)' }}>{value || '—'}</div>
            </div>
          ))}
        </div>

        <div style={{ maxWidth: 560, margin: '28px auto 0', display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 24, borderTop: '1px solid var(--border)', paddingTop: 24 }}>
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', fontSize: 24, color: 'var(--navy)' }}>{rec.examiner || '—'}</div>
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 4, marginTop: 4 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--navy)' }}>{rec.examiner || '—'}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>Examiner</div>
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <Qr text={url} size={110} />
            <div style={{ marginTop: 8, fontSize: 12, fontWeight: 800, color: 'var(--navy)' }}>{code}</div>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>Scan to verify</div>
          </div>
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--border)', background: 'var(--bg)', padding: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
          {[
            ['/card-logos/iadc.png', 'IADC'],
            ['/card-logos/iaf.png', 'IAF — International Accreditation Forum'],
            ['/card-logos/ias.png', 'IAS Accredited'],
            ['/card-logos/leea.png', 'LEEA'],
            ['/card-logos/star.png', 'Star logo'],
          ].map(([src, alt]) => (
            <img key={src} src={src} alt={alt} style={{ height: 32, objectFit: 'contain' }} />
          ))}
        </div>
        <p style={{ margin: '12px 0 0', textAlign: 'center', fontSize: 11, color: 'var(--muted)' }}>gulftechnicalinspection.com&nbsp;&nbsp;•&nbsp;&nbsp;info@gulftechnicalinspection.com&nbsp;&nbsp;•&nbsp;&nbsp;+966 50 962 4697</p>
      </div>
    </div>
  );
}
