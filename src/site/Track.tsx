// After the order. The same line, read the other way: the order starts on the bottom and is hauled
// up to the surface as the kitchen works. The engine decides every status.
import { useEffect, useState, type CSSProperties } from 'react';
import { readTrackingToken, trackingPath, type OrderStatus, type TrackedOrder } from '@profitstudio/restaurant-engine';
import { useReadable, useTracking } from '@profitstudio/restaurant-engine/react';
import { client, demo, isSimulated } from '../lib/engine';
import { money, phone, timeIn } from '../lib/format';
import { Link } from '../lib/router';
import { menu, myOrders } from '../lib/store';
import { SlipLine } from './Checkout';
import { Lead } from './Line';

const SAYS: Record<OrderStatus, string> = {
  received: 'Waiting for the restaurant to accept', accepted: 'Accepted', preparing: 'Being prepared', ready: 'Ready', out_for_delivery: 'Out for delivery',
  completed: 'Completed', rejected: 'Not accepted', cancelled: 'Cancelled', expired: 'Not accepted in time', no_show: 'Not picked up',
};
const WHY: Record<string, string> = {
  sold_out: 'Something you ordered sold out.', closing: 'The kitchen is closing.', too_busy: 'The kitchen is too busy right now.',
  outside_area: 'The address is outside the delivery area.', customer_request: 'Cancelled at your request.', test: 'This was a test order.',
};
const LOST: OrderStatus[] = ['rejected', 'cancelled', 'expired', 'no_show'];
const STEPS: Record<'pickup' | 'delivery', OrderStatus[]> = {
  pickup: ['received', 'accepted', 'preparing', 'ready', 'completed'], delivery: ['received', 'accepted', 'preparing', 'out_for_delivery', 'completed'],
};
const NAME: Partial<Record<OrderStatus, string>> = { received: 'Sent', accepted: 'Accepted', preparing: 'In the kitchen', ready: 'Ready', out_for_delivery: 'On its way', completed: 'Yours' };

const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
/** Times read as the restaurant's clock; the device's until the restaurant is known. */
function useTz() { const { ordering, menu: m } = useReadable(menu); return ordering?.timeZone ?? m?.timeZone ?? here; }

function useOrder() {
  const [token, setToken] = useState(() => readTrackingToken(location.hash));
  useEffect(() => { const on = () => setToken(readTrackingToken(location.hash)); window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  const t = useTracking(client, token, { pollMs: isSimulated ? 4000 : 15000 });
  // In a demo the dashboard, in this tab or another, shows at once.
  useEffect(() => demo?.subscribe(() => void t.tracker?.refresh()), [t.tracker]);
  return { token, ...t };
}

export function OrderPlaced() { return <Follow placed />; }
export function Track() { return <Follow />; }

function Follow({ placed = false }: { placed?: boolean }) {
  const { token, status, error, order: o } = useOrder();
  const tz = useTz();
  if (!token) return <NoOrder />;
  const lost = !!o && LOST.includes(o.status);
  return (
    <div className="page page--track">
      <div className="track-words">
        <h1 className="page-title">{placed ? 'Your order is in.' : 'Your order'}</h1>
        {isSimulated && <p className="fine" role="note">Demo order: no restaurant receives this.{placed ? ' It lives in this browser only.' : ''}</p>}
        {status === 'loading' && <p role="status">Loading your order…</p>}
        {status === 'not_found' && <p role="alert" className="problem">We could not find this order. Check that you opened the whole link from your confirmation.</p>}
        {error && o && <p className="fine" role="status">Could not refresh just now; showing the last update.</p>}
        {o && (
          <>
            <p className={`status-line${lost ? ' is-lost' : ''}`} role="status" aria-live="polite">
              <strong>{SAYS[o.status]}</strong>
              {lost && o.reason && WHY[o.reason] ? `. ${WHY[o.reason]}` : ''}
              {!lost && o.status !== 'completed' && <> <span className="status-when">{o.asap ? 'estimated' : 'scheduled for'} <span className="num">{timeIn(o.estimatedReadyAt, tz, !o.asap)}</span></span></>}
            </p>
            <p className="order-code">Order <span className="num">{o.code}</span></p>
            {placed && <p>Keep this page’s link to follow your order. Anyone with the link can see it, so share it only with people picking up for you.</p>}
            <p className="track-go">
              {placed && <Link to={trackingPath(token, '/track')} className="btn">Track this order</Link>}
              {__RESTAURANT_MODE__ === 'demo' && o.status !== 'completed' && <Link to="/admin#/orders" className="under">{placed ? 'View demo dashboard' : 'Move this order along in the demo dashboard'}</Link>}
            </p>
          </>
        )}
      </div>
      {o && !lost && <Haul o={o} tz={tz} />}
      {o && <Details o={o} />}
    </div>
  );
}

/** The order on the line: the first step at the bottom, the last at the surface. */
function Haul({ o, tz }: { o: TrackedOrder; tz: string }) {
  const steps = STEPS[o.method];
  const at = new Map(o.timeline.map((e) => [e.status, e.at]));
  const i = Math.max(steps.indexOf(o.status), 0);
  return (
    <div className="haul" style={{ '--up': i / (steps.length - 1) } as CSSProperties}>
      <span className="rope" aria-hidden="true" />
      <span className="lead" aria-hidden="true"><Lead /></span>
      <ol className="steps">
        {steps.map((s, k) => (
          <li key={s} className={`step ${k < 3 ? 'on-dark' : 'on-light'}${k === i ? ' is-now' : at.has(s) ? ' is-done' : ''}`} style={{ '--k': k / (steps.length - 1) } as CSSProperties} aria-current={k === i ? 'step' : undefined}>
            <span className="step-name">{NAME[s]}</span>{at.get(s) && <span className="num"> {timeIn(at.get(s)!, tz)}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Details({ o }: { o: TrackedOrder }) {
  return (
    <section className="track-details" aria-labelledby="what">
      <h2 id="what" className="small-head">What is coming</h2>
      <ul className="lines">{o.lines.map((l, i) => <SlipLine key={i} n={l.quantity} name={l.name} more={[l.variantName, ...l.options.map((x) => x.name)]} amount={money(l.lineTotal, o.currency)} />)}</ul>
      <p className="slip-line is-total"><span>Total</span> <span className="num">{money(o.total, o.currency)}</span></p>
      <p className="fine">{o.method === 'pickup' ? 'Pickup' : `Delivery${o.deliveryArea ? `, ${o.deliveryArea}` : ''}`}. You pay {o.payment.method === 'cash' ? 'cash' : 'by card'} in person.</p>
      {o.business.phone && <p className="fine">Questions? Call <a href={`tel:${o.business.phone}`}>{phone(o.business.phone)}</a>.</p>}
    </section>
  );
}

function NoOrder() {
  const mine = myOrders();
  return (
    <div className="page">
      <h1 className="page-title">Track an order</h1>
      <p className="page-lead">Open the link from your order confirmation to follow it.</p>
      {mine.length > 0 && (
        <>
          <h2 className="small-head">Orders from this browser</h2>
          <ul className="mine">{mine.map((o) => <li key={o.code}><Link to={trackingPath(o.token, '/track')} className="under">Order <span className="num">{o.code}</span></Link></li>)}</ul>
        </>
      )}
    </div>
  );
}
