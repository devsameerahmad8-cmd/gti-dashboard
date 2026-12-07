// CEO — Payments. GTI keeps no payments in this dashboard: a real empty
// state, no invented figures.
'use client';
import CeoBillingEmpty from '../../../components/CeoBillingEmpty';

export default function CeoPayments() {
  return <CeoBillingEmpty title="Payments" what="Payments" dashHref="/ceo" />;
}
