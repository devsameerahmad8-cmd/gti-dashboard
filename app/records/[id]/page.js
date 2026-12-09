'use client';
import { useEffect, useState, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { loadRecords, updateRecord, deleteRecord, fmtDate, verificationCode, verificationUrl, isWelder, normalizeTodo } from '../../../lib/store';
import { CardView, CardBackView, CardPrint, CertificateView, WelderCardView, WelderCertificateView } from '../../../components/Outputs';
import EntryTodoList from '../../../components/EntryTodoList';

export default function RecordPage({ params }) {
  const search = useSearchParams();
  const router = useRouter();
  const [rec, setRec] = useState(undefined); // undefined = loading, null = not found
  const [view, setView] = useState('card');
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [printTarget, setPrintTarget] = useState(null); // 'card' (front + back) | 'certificate' | null
  const autoPrinted = useRef(false);
  const isNew = search.get('new') === '1';
  useEffect(() => {
    loadRecords().then((list) => setRec(list.find((r) => r.id === params.id) || null));
    if (search.get('view') === 'certificate') setView('certificate');
  }, [params.id, search]);
  if (rec === undefined) return <div><h1>Loading…</h1><p>Looking up this record.</p></div>;
  if (!rec) return <div><h1>Not found</h1><p>No saved record with this ID in the system.</p><Link href="/cards">Back to Cards</Link></div>;

  function refresh() { loadRecords().then((list) => setRec(list.find((r) => r.id === params.id) || null)); }

  // Per-entry to-do list: ticking saves straight onto the record
  // (Firestore when configured, browser localStorage otherwise), so
  // ticks survive a refresh and a return visit. Update the screen
  // at once, then persist in the background.
  function onTodoToggle(i) {
    const next = normalizeTodo(rec.todo).map((v, idx) => (idx === i ? !v : v));
    setRec({ ...rec, todo: next });
    updateRecord(rec.id, { todo: next }).then((saved) => { if (saved) setRec(saved); });
  }

  function onDelete() {
    if (!window.confirm('Delete this record — ' + rec.name + ' (' + rec.certNo + ')? The Card and Certificate will be removed too.')) return;
    deleteRecord(rec.id).then(() => router.push('/cards'));
  }

  function onPdf(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.type !== 'application/pdf') { setMsg('Please choose a PDF file.'); return; }
    if (file.size > 5 * 1024 * 1024) { setMsg('PDF is too large — please use a file under 5 MB.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      updateRecord(rec.id, { certificatePdf: { name: file.name, dataUrl: String(reader.result) } }).then(() => {
        setMsg('PDF certificate uploaded: ' + file.name);
        refresh();
      });
    };
    reader.readAsDataURL(file);
  }

  // Print Card = front + back together. Print Certificate = certificate only.
  // The print-only block below is what actually goes to the printer; the
  // on-screen view is hidden while printing.
  // Certificate artwork (header photos, side art, logos) only exists in
  // the certificate view, so it may never have loaded before the user
  // prints — and the old wait (img.complete, 4s) printed blank anyway:
  // `complete` is true for broken images too, and the 4s fallback fired
  // before big photos finished on a slow connection. Preload the artwork
  // first, then wait until every print-only image has actually decoded
  // (complete AND naturalWidth > 0). Falls back after 10s so a missing
  // file can never block printing forever.
  const CERT_PRINT_IMAGES = [
    '/card-logos/cert-premium-shield.png',
    '/card-logos/gti-shield.png',
    '/card-logos/cert-premium-oshas.png',
    '/card-logos/cert-premium-osha.png',
    '/card-logos/cert-premium-star.png',
    '/card-logos/cert-premium-iosh.png',
    '/card-logos/examiner-signature-mehtab.png',
    '/card-logos/examiner-signature-ziad.png',
  ];
  function preloadImages(srcs) {
    return Promise.all(srcs.map((src) => new Promise((resolve) => {
      const img = new Image();
      img.onload = resolve; img.onerror = resolve; img.src = src;
    })));
  }
  function doPrint(which) {
    // Card only — the card print keeps the proven window.print() path:
    // the print-only block mounts <CardPrint> (front + back) and the
    // print stylesheet hides the screen view. Callers must pass 'card'.
    setPrintTarget(which);
    const started = Date.now();
    const tick = () => {
      const imgs = Array.from(document.querySelectorAll('.print-only img'));
      const ready = imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth > 0);
      if (ready || Date.now() - started > 10000) {
        window.print();
        setTimeout(() => setPrintTarget(null), 2000);
      } else {
        setTimeout(tick, 100);
      }
    };
    preloadImages(CERT_PRINT_IMAGES).then(() => setTimeout(tick, 200));
  }

  // Certificate print — DIRECT, certificate only, via a hidden same-origin
  // iframe (same pattern as the verification-result print, proven live
  // 2026-12-08). Why not window.print() here: window.print() prints the
  // whole page through the shared print stylesheet, and Chrome's print()
  // returns while the dialog is still open — so the 2s setPrintTarget(null)
  // clear could unmount the certificate mid-print, and anything the
  // stylesheet failed to hide (the card / dashboard page) could leak into
  // the output. The iframe document contains ONLY the certificate plus
  // the page stylesheets, so the printer can only ever see the certificate:
  // exactly one A4-landscape page, no card, no dashboard, no blanks.
  function printCertIframe(node) {
    if (!node) {
      window.print();
      setTimeout(() => setPrintTarget(null), 2000);
      return;
    }
    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(iframe);
    const doc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
    const win = iframe.contentWindow;
    if (!doc || !win) {
      iframe.remove();
      window.print();
      setTimeout(() => setPrintTarget(null), 2000);
      return;
    }
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((el) => el.outerHTML)
      .join('\n');
    doc.open();
    doc.write(
      '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Certificate</title>' +
        styles +
        '<style>@page{size:A4 landscape;margin:0}body{margin:0;background:#fff}' +
        '.dash-scope .cert{zoom:1 !important}</style>' +
        '</head><body><div class="dash-scope">' +
        node.outerHTML +
        '</div></body></html>',
    );
    doc.close();
    // The certificate artwork is same-origin / data URLs and already
    // cached from the parent page, so wait until the iframe's images
    // have actually decoded, then print the iframe alone.
    const started = Date.now();
    const tick = () => {
      const imgs = Array.from(doc.querySelectorAll('img'));
      const ready = imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth > 0);
      if (ready || Date.now() - started > 10000) {
        win.focus();
        win.print();
        setTimeout(() => { iframe.remove(); setPrintTarget(null); }, 3000);
      } else {
        setTimeout(tick, 100);
      }
    };
    setTimeout(tick, 200);
  }

  function doPrintCertificate() {
    // Mount the certificate in the print-only block first (exactly as
    // before), wait until its images — including the generated QR — have
    // decoded, then hand that node alone to the iframe printer.
    setPrintTarget('certificate');
    const started = Date.now();
    const tick = () => {
      const node = document.querySelector('.print-only .cert');
      const imgs = node ? Array.from(node.querySelectorAll('img')) : [];
      const ready = node && imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth > 0);
      if (ready || Date.now() - started > 10000) {
        printCertIframe(node);
      } else {
        setTimeout(tick, 100);
      }
    };
    preloadImages(CERT_PRINT_IMAGES).then(() => setTimeout(tick, 200));
  }

  function copyLink() {
    if (navigator.clipboard) navigator.clipboard.writeText(verificationUrl(rec));
    setCopied(true);
    setMsg('Verification link copied.');
    setTimeout(() => setCopied(false), 2500);
  }

  // From the Cards page: /records/<id>?print=card prints front + back at once.
  if (search.get('print') === 'card' && !autoPrinted.current && rec) {
    autoPrinted.current = true;
    setTimeout(() => doPrint('card'), 600);
  }

  const pdf = rec.certificatePdf;
  return (
    <div>
      <div className="screen-view">
        <h1>{rec.name}</h1>
        <p className="lead">{rec.trade} · {rec.company} · {rec.certNo} · Sticker {rec.stickerNo || '—'} · Reference {rec.referenceId || '—'} · Issued {fmtDate(rec.issueDate)} · Expiry {fmtDate(rec.expiryDate)} · Examiner {rec.examiner} · Verification {verificationCode(rec)}</p>

        {isNew && (
          <div className="success-panel no-print">
            <h2>✓ Card created for {rec.name}</h2>
            <p style={{ margin: '0 0 12px' }}>Your Card and Certificate are saved. Here is the verification link for this card — share it or scan the QR on the card.</p>
            <p style={{ margin: '0 0 14px' }}>
              <a className="verify-link" href={verificationUrl(rec)} target="_blank" rel="noreferrer">{verificationUrl(rec)}</a>
              {' '}<button className="btn ghost" type="button" onClick={copyLink}>{copied ? 'Copied ✓' : 'Copy link'}</button>
            </p>
            <div className="btn-row" style={{ marginBottom: 0 }}>
              <button className="btn" type="button" onClick={() => setView('card')}>View Card</button>
              <button className="btn ghost" type="button" onClick={() => setView('certificate')}>View Certificate</button>
              <button className="btn ghost" type="button" onClick={() => doPrint('card')}>Print Card — front &amp; back</button>
              <Link className="btn ghost" href="/cards">All Cards</Link>
            </div>
          </div>
        )}

        <EntryTodoList
          rec={rec}
          onToggle={onTodoToggle}
          onPreviewCard={() => setView('card')}
          onPrintCard={() => doPrint('card')}
          onPreviewCertificate={() => setView('certificate')}
          onPrintCertificate={() => doPrint('certificate')}
          verificationUrl={verificationUrl(rec)}
        />

        <div className="btn-row no-print">
          <button className={view === 'card' ? 'btn' : 'btn ghost'} onClick={() => setView('card')}>Card</button>
          <button className={view === 'certificate' ? 'btn' : 'btn ghost'} onClick={() => setView('certificate')}>Certificate</button>
          <button className="btn ghost" onClick={() => doPrint('card')}>Print Card — front &amp; back</button>
          <button className="btn ghost" onClick={doPrintCertificate}>Download / Print Certificate</button>
          <Link className="btn ghost" href={'/records/' + rec.id + '/edit'}>Edit</Link>
          <button className="btn danger" onClick={onDelete}>Delete</button>
          <Link className="btn ghost" href="/cards">All Cards</Link>
          <Link className="btn ghost" href="/certificates">All Certificates</Link>
        </div>

        <div className="panel no-print" style={{ marginBottom: 20 }}>
          <h2>Certificate PDF &amp; verification</h2>
          <p>Verification link: <a href={verificationUrl(rec)} target="_blank" rel="noreferrer">{verificationUrl(rec)}</a>
            {' '}<button className="btn ghost" type="button" onClick={copyLink}>{copied ? 'Copied ✓' : 'Copy link'}</button>
          </p>
          {pdf ? (
            <p>Uploaded PDF: <a href={pdf.dataUrl} download={pdf.name}>{pdf.name}</a>
              {' '}<button className="btn ghost" type="button" onClick={() => { updateRecord(rec.id, { certificatePdf: null }).then(() => { setMsg('PDF removed.'); refresh(); }); }}>Remove PDF</button>
            </p>
          ) : (
            <p>No PDF certificate uploaded yet.</p>
          )}
          <label>Upload PDF Certificate
            <input type="file" accept="application/pdf" onChange={onPdf} style={{ display: 'block', marginTop: 8 }} />
          </label>
          {msg && <p style={{ marginTop: 10 }}>{msg}</p>}
        </div>

        {view === 'card'
          ? (isWelder(rec) ? <WelderCardView rec={rec} /> : <CardView rec={rec} />)
          : (isWelder(rec) ? <WelderCertificateView rec={rec} /> : <CertificateView rec={rec} />)}
        {view === 'card' && (
          <div style={{ marginTop: 16 }}>
            <h2 style={{ fontSize: 17, margin: '0 0 8px' }}>Back of the card</h2>
            <CardBackView rec={rec} />
          </div>
        )}
        <p className="lead no-print" style={{ marginTop: 16 }}>
          {view === 'card'
            ? 'This is the Card — front above, back below. It has no signature. Print Card gives you both sides.'
            : 'This is the Certificate. The examiner\u2019s signature stays permanently on it.'}
        </p>
      </div>

      {printTarget && (
        <div className="print-only">
          {printTarget === 'card' ? <CardPrint rec={rec} /> : (isWelder(rec) ? <WelderCertificateView rec={rec} /> : <CertificateView rec={rec} />)}
        </div>
      )}
    </div>
  );
}
