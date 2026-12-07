// CEO — Invoices. GTI keeps no invoices in this dashboard: a real empty
// state, no invented figures.
'use client';
import CeoBillingEmpty from '../../../components/CeoBillingEmpty';

export default function CeoInvoices() {
  return <CeoBillingEmpty title="Invoices" what="Invoices" dashHref="/ceo" />;
}
