// The order: in a drawer from any page, and as the /cart page. Its dishes, pickup or delivery, when,
// and the engine's estimate; checkout asks the engine for the real price.
import { useEffect, useMemo, useState } from 'react';
import type { FulfillmentMethod, OrderingStatus } from '@profitstudio/restaurant-engine';
import { messageFor } from '@profitstudio/restaurant-engine/storefront';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { client } from '../lib/engine';
import { dayLabel, money, price, timeIn } from '../lib/format';
import { navigate } from '../lib/router';
import { cart, menu } from '../lib/store';
import { Count } from './ItemWindow';
import { Status } from './Status';
import { Totals } from './Totals';
import { Cross, MenuLink } from './ui';

type Slots = OrderingStatus['methods']['pickup']['slots'];
const dateIn = (iso: string, tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
const plusDays = (date: string, n: number) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** The later days the restaurant takes orders for ("days ahead", at most a week). The engine lists one day's times per call. */
function useLaterDays(status: OrderingStatus | null): OrderingStatus[] {
  const [days, setDays] = useState<OrderingStatus[]>([]);
  useEffect(() => {
    const n = status?.accepting ? Math.min(status.scheduling.daysAhead, 7) : 0;
    if (!status || n < 1) { setDays([]); return; }
    let live = true;
    Promise.all(Array.from({ length: n }, (_, i) => client.getOrderingStatus(plusDays(status.date, i + 1))))
      .then((all) => { if (live) setDays(all.flatMap((r) => (r.ok ? [r.data] : []))); }, () => { if (live) setDays([]); });
    return () => { live = false; };
  }, [status]);
  return days;
}

export function OrderPage() { return <div className="page page--order"><OrderPanel /></div>; }

export function OrderPanel({ drawer = false, onClose }: { drawer?: boolean; onClose?(): void }) {
  const c = useReadable(cart);
  const { menu: m, ordering } = useReadable(menu);
  const later = useLaterDays(ordering ?? null);
  const estimate = useMemo(() => (m && ordering && c.lines.length ? cart.estimate(m, ordering) : null), [m, ordering, c]);
  const H = drawer ? 'h2' : 'h1';
  const head = (
    <div className="pane-head">
      <H id="order-h" className={drawer ? 'pane-title' : 'page-title'}>Your order</H>
      {drawer && <button type="button" className="round" aria-label="Close" onClick={onClose}><Cross /></button>}
    </div>
  );
  if (!c.lines.length) {
    return <div className="pane">{head}<div className="pane-scroll pane-empty"><p>Nothing in it yet. Everything you add from the menu waits here.</p><p><MenuLink className="btn" onGo={onClose}>See the menu</MenuLink></p></div></div>;
  }
  if (!m || !ordering) return <div className="pane">{head}<p role="status">Loading…</p></div>;
  const f = c.fulfillment;
  const way = ordering.methods[f.method];
  // When "as soon as possible" is not on offer (closed, or too late today), the order needs one of these times.
  const slots = [...way.slots, ...later.flatMap((d) => d.methods[f.method].slots)];
  const needsTime = !way.asap && !f.requestedAt;
  const needsArea = f.method === 'delivery' && !f.zoneId;
  // Paused or off: the status above says so, so the engine's refusal is said once, under the button it switches off.
  const refused = estimate && !estimate.ok && !ordering.accepting && estimate.error.code === ordering.refusal ? messageFor(estimate.error) : null;
  return (
    <div className="pane">
      {head}
      <div className="pane-scroll">
        <Status status={ordering} />
        <ul className="lines">
          {c.lines.map((l) => (
            <li key={l.key} className="line-of">
              <div>
                <p className="line-name">{l.display.name}</p>
                {(l.display.variantName || l.display.options.length > 0) && <p className="fine">{[l.display.variantName, ...l.display.options].filter(Boolean).join(', ')}</p>}
                {l.instructions && <p className="fine">“{l.instructions}”</p>}
              </div>
              <p className="num">{money(l.display.unitEstimate * l.quantity, m.currency)}</p>
              <Count label={`Quantity of ${l.display.name}`} name={l.display.name} value={l.quantity} onChange={(n) => cart.setQuantity(l.key, n)} onRemove={() => cart.remove(l.key)} />
            </li>
          ))}
        </ul>
        <HowAndWhen status={ordering} slots={slots} />
        {estimate && (estimate.ok ? <Totals q={estimate.data} label="Estimated total" /> : !refused && <p className="problem" role="alert">{messageFor(estimate.error)}</p>)}
      </div>
      <div className="pane-foot pane-foot--stack">
        <button type="button" className="btn btn--wide" disabled={!estimate?.ok || needsArea || needsTime} onClick={() => { onClose?.(); navigate('/checkout'); }}>
          <span>Go to checkout</span>{estimate?.ok && <span className="num">{money(estimate.data.total, estimate.data.currency)}</span>}
        </button>
        <p className="fine">{refused ?? (needsArea ? 'Choose your delivery area first.' : needsTime ? (slots.length ? 'Choose a time first.' : 'No times are available right now.') : 'Checkout confirms the final price.')}</p>
      </div>
    </div>
  );
}

function HowAndWhen({ status, slots }: { status: OrderingStatus; slots: Slots }) {
  const { fulfillment: f } = useReadable(cart);
  const way = status.methods[f.method];
  const tz = status.timeZone;
  const days = useMemo(() => {
    const by = new Map<string, Slots>();
    for (const s of slots) { const d = dateIn(s.at, tz); by.set(d, [...(by.get(d) ?? []), s]); }
    return by;
  }, [slots, tz]);
  const day = f.requestedAt ? dateIn(f.requestedAt, tz) : [...days.keys()][0];
  const zone = way.zones?.find((z) => z.id === f.zoneId);
  const set = (patch: Partial<typeof f>) => cart.setFulfillment({ ...f, ...patch });
  return (
    <div className="how">
      <fieldset className="pick">
        <legend><span className="pick-name">Pickup or delivery</span></legend>
        {(['pickup', 'delivery'] as FulfillmentMethod[]).filter((x) => status.methods[x].enabled).map((x) => (
          <label key={x} className="opt">
            <input type="radio" name="method" checked={f.method === x} onChange={() => cart.setFulfillment({ method: x, requestedAt: null, zoneId: null, postcode: null })} />
            <span className="opt-name">{x === 'pickup' ? 'Pickup' : 'Delivery'}</span>
            <span className="fine">about {status.methods[x].prepMinutes} min</span>
          </label>
        ))}
      </fieldset>
      {f.method === 'delivery' && way.zones && (
        <div className="pair">
          <div className="field">
            <label htmlFor="zone">Delivery area</label>
            <select id="zone" required value={f.zoneId ?? ''} onChange={(e) => set({ zoneId: e.target.value || null, postcode: null })}>
              <option value="">Choose your area</option>
              {way.zones.map((z) => <option key={z.id} value={z.id}>{z.name}, {z.fee ? price(z.fee, status.currency) : 'free'}{z.minimum ? ` (minimum ${price(z.minimum, status.currency)})` : ''}</option>)}
            </select>
          </div>
          {zone?.postcodeRequired && <div className="field"><label htmlFor="zip">ZIP code</label><input id="zip" required inputMode="numeric" autoComplete="postal-code" value={f.postcode ?? ''} onChange={(e) => set({ postcode: e.target.value })} /></div>}
        </div>
      )}
      <fieldset className="pick">
        <legend><span className="pick-name">When</span></legend>
        {way.asap && <label className="opt"><input type="radio" name="when" checked={!f.requestedAt} onChange={() => set({ requestedAt: null })} /><span className="opt-name">As soon as possible</span></label>}
        {slots.length > 0 && <label className="opt"><input type="radio" name="when" checked={!!f.requestedAt} onChange={() => set({ requestedAt: slots[0]!.at })} /><span className="opt-name">Schedule for later</span></label>}
        {!way.asap && !slots.length && <p className={status.accepting ? 'problem' : 'fine'}>{status.accepting ? `No times are available for ${f.method} right now.` : 'Times open again with online orders.'}</p>}
        {f.requestedAt && (
          <div className="pair">
            <div className="field"><label htmlFor="day">Day</label>
              <select id="day" value={day} onChange={(e) => set({ requestedAt: days.get(e.target.value)?.[0]?.at ?? null })}>{[...days.keys()].map((d) => <option key={d} value={d}>{dayLabel(d, tz, status.date)}</option>)}</select></div>
            <div className="field"><label htmlFor="time">Time</label>
              <select id="time" value={f.requestedAt} onChange={(e) => set({ requestedAt: e.target.value })}>{(days.get(day ?? '') ?? []).map((s) => <option key={s.at} value={s.at} disabled={s.remaining === 0}>{timeIn(s.at, tz)}{s.remaining === 0 ? ' (full)' : ''}</option>)}</select></div>
          </div>
        )}
      </fieldset>
    </div>
  );
}
