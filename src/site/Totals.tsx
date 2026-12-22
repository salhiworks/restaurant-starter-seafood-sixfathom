import type { Quote, QuoteEstimate } from '@profitstudio/restaurant-engine';
import { money } from '../lib/format';

/** The sums of an estimate (the order) or of the engine's quote (checkout). */
export function Totals({ q, label = 'Total' }: { q: QuoteEstimate | Quote; label?: string }) {
  const row = (name: string, amount: string, strong = false) => <div className={strong ? 'is-total' : undefined}><dt>{name}</dt><dd>{amount}</dd></div>;
  return (
    <dl className="totals" aria-label={label}>
      {row('Subtotal', money(q.subtotal, q.currency))}
      {q.method === 'delivery' && row(`Delivery${q.zone ? `, ${q.zone.name}` : ''}`, q.deliveryFee ? money(q.deliveryFee, q.currency) : 'Free')}
      {q.tax.amount > 0 && row(`${q.tax.label}${q.tax.included ? ', included' : ''}`, money(q.tax.amount, q.currency))}
      {row(label, money(q.total, q.currency), true)}
    </dl>
  );
}
