import { cloneElement, useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactElement, type ReactNode } from 'react';
import { MODE_NOTICES, trackingPath, type PaymentMethodCode } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { money, timeIn } from '../lib/format';
import { Link, navigate } from '../lib/router';
import { cart, checkout, menu, rememberOrder } from '../lib/store';
import { Status } from './Status';
import { Totals } from './Totals';
import { MenuLink } from './ui';

const PAY: Record<PaymentMethodCode, string> = { cash: 'Cash', card_in_person: 'Card, in person' };
// Fictional details for the demo only (555-01xx numbers are reserved for fiction).
const SAMPLE = { name: 'Robin Alder', phone: '+1 207 555 0142', email: 'robin@example.com', line1: '12 Pilot Hill Lane', line2: 'Apt 3', notes: 'Blue door, second floor' };
const EMPTY = { name: '', phone: '', email: '', line1: '', line2: '', notes: '', note: '', pay: '' as PaymentMethodCode | '' };

export function Checkout() {
  const st = useReadable(checkout);
  const c = useReadable(cart);
  const { ordering } = useReadable(menu);
  const [form, setForm] = useState(EMPTY);
  const trap = useRef<HTMLInputElement>(null);
  const errors = useRef<HTMLDivElement>(null);
  const tried = useRef(false);
  const placed = (code: string, token: string) => { rememberOrder(code, token); navigate(trackingPath(token, '/order-placed')); };
  // An order sent just before a lost connection is found again rather than placed twice.
  useEffect(() => {
    checkout.reset();
    void checkout.recover().then((r) => { if (r) placed(r.code, r.trackingToken); else void checkout.refreshQuote(); });
  }, []);
  useEffect(() => { if (st.error && tried.current) errors.current?.focus(); }, [st.error]);

  if (!c.lines.length && st.phase !== 'placing') {
    return <div className="page"><h1 className="page-title">Checkout</h1><p className="page-lead">Your order is empty.</p><p><MenuLink className="btn">See the menu</MenuLink></p></div>;
  }
  const q = st.quote;
  const method = q?.method ?? c.fulfillment.method;
  const tz = ordering?.timeZone ?? 'UTC';
  const pays = (ordering?.paymentMethods ?? []).filter((p) => p[method]);
  const pay = form.pay || pays[0]?.code;
  const bind = (k: keyof typeof EMPTY) => ({ value: form[k], onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value })) });
  const busy = st.phase === 'placing';
  // Paused or off: the status above the form says so; under the button it is said quietly.
  const refused = !!st.error && !!ordering && !ordering.accepting && st.error.error.code === ordering.refusal;
  const when = q && (q.asap ? `ready around ${timeIn(q.estimatedReadyAt, tz)}` : `for ${timeIn(q.requestedAt ?? q.estimatedReadyAt, tz, true)}`);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    tried.current = true;
    const r = await checkout.submit({
      customer: { name: form.name, phone: form.phone, email: form.email || null },
      deliveryAddress: method === 'delivery' ? { line1: form.line1, line2: form.line2 || null, notes: form.notes || null } : null,
      note: form.note,
      paymentMethod: pay ?? null,
    }, trap.current?.value);
    if (r) placed(r.code, r.trackingToken);
  };
  return (
    <div className="page page--checkout">
      <h1 className="page-title">Checkout</h1>
      {ordering && !ordering.accepting && <Status status={ordering} />}
      <p className="page-lead">{q && when ? `${q.method === 'pickup' ? 'Pickup on the wharf' : `Delivery${q.zone ? ` to ${q.zone.name}` : ''}`}, ${when}.` : '\u00a0'}</p>
      <div className="checkout">
        <form onSubmit={submit} noValidate aria-describedby={st.error ? 'co-err' : undefined}>
          {__RESTAURANT_MODE__ !== 'production' && <p><button type="button" className="quiet" onClick={() => setForm((f) => ({ ...f, ...SAMPLE }))}>Fill in sample details</button></p>}
          <fieldset className="part">
            <legend>Your details</legend>
            <Field label="Name" error={st.fields['customer.name']}><input {...bind('name')} autoComplete="name" required maxLength={80} /></Field>
            <div className="pair">
              <Field label="Phone" hint="Only about this order." error={st.fields['customer.phone']}><input {...bind('phone')} autoComplete="tel" inputMode="tel" required /></Field>
              <Field label="Email" optional={!ordering?.customer.emailRequired} error={st.fields['customer.email']}><input {...bind('email')} autoComplete="email" type="email" required={ordering?.customer.emailRequired} /></Field>
            </div>
          </fieldset>
          {method === 'delivery' && (
            <fieldset className="part">
              <legend>Delivery address</legend>
              <Field label="Street address" error={st.fields['deliveryAddress.line1']}><input {...bind('line1')} autoComplete="address-line1" required /></Field>
              <div className="pair">
                <Field label="Apartment, suite" optional error={st.fields['deliveryAddress.line2']}><input {...bind('line2')} autoComplete="address-line2" /></Field>
                <Field label="Directions for the driver" optional error={st.fields['deliveryAddress.notes']}><input {...bind('notes')} /></Field>
              </div>
            </fieldset>
          )}
          <fieldset className="part pick">
            <legend>Payment</legend>
            <p>You pay when you {method === 'pickup' ? 'pick up' : 'receive'} your order. Nothing is charged online.</p>
            {pays.map((p) => <label key={p.code} className="opt"><input type="radio" name="pay" checked={pay === p.code} onChange={() => setForm((f) => ({ ...f, pay: p.code }))} /><span className="opt-name">{PAY[p.code]}</span></label>)}
            {st.fields.paymentMethod && <p className="problem">{st.fields.paymentMethod}</p>}
          </fieldset>
          <Field label="Note for the kitchen" optional error={st.fields.note}><textarea {...bind('note')} rows={2} maxLength={500} /></Field>
          {checkout.honeypot && <div className="trap" aria-hidden="true"><label>Leave this empty<input ref={trap} type="text" {...checkout.honeypot} defaultValue="" /></label></div>}
          <div ref={errors} id="co-err" tabIndex={-1} role={st.error ? 'alert' : undefined}>
            {st.error && <p className={refused ? 'fine' : 'problem'}>{st.priceChanged ? 'The price changed since you opened checkout. Check the new total, then place the order again.' : st.error.message}</p>}
          </div>
          <div className="place-order">
            {/* Demo and preview: what placing this order does, said where it is placed (docs/DEMO-PRESENTATION.md). */}
            {__RESTAURANT_MODE__ !== 'production' && (
              <p id="co-demo" className="co-demo" role="note">
                {__RESTAURANT_MODE__ === 'demo'
                  ? <><strong>Demo order.</strong> No restaurant receives it and nothing is charged; it stays in this browser.</>
                  : <><strong>{MODE_NOTICES.preview.title}.</strong> {MODE_NOTICES.preview.body}</>}
              </p>
            )}
            <button type="submit" className="btn btn--wide co-place" aria-describedby={__RESTAURANT_MODE__ !== 'production' ? 'co-demo' : undefined} disabled={busy || st.phase === 'quoting' || !q}>
              <span>{busy ? 'Placing your order…' : 'Place order'}</span>{q && !busy && <span className="num">{money(q.total, q.currency)}</span>}
            </button>
          </div>
        </form>
        <Slip count={c.itemCount} total={q ? money(q.total, q.currency) : null}>
          {st.phase === 'quoting' && !q && <p role="status">Checking prices…</p>}
          <ul className="lines">
            {q ? q.lines.map((l, i) => <SlipLine key={i} n={l.quantity} name={l.name} more={[l.variantName, ...l.options.map((o) => o.name)]} amount={money(l.lineTotal, q.currency)} />)
              : c.lines.map((l) => <SlipLine key={l.key} n={l.quantity} name={l.display.name} more={[l.display.variantName, ...l.display.options]} amount={ordering ? money(l.display.unitEstimate * l.quantity, ordering.currency) : ''} />)}
          </ul>
          {q && <Totals q={q} />}
          <p><Link to="/cart" className="under">Change your order</Link></p>
        </Slip>
      </div>
    </div>
  );
}

export function SlipLine({ n, name, more, amount }: { n: number; name: string; more: (string | null | undefined)[]; amount: string }) {
  const rest = more.filter(Boolean).join(', ');
  return <li className="slip-line"><span><span className="num">{n}</span> × {name}{rest && <span className="fine"> {rest}</span>}</span><span className="num">{amount}</span></li>;
}

/** The order beside the form; on a narrow screen one line above it that opens. */
function Slip({ count, total, children }: { count: number; total: string | null; children: ReactNode }) {
  const narrow = useSyncExternalStore(
    (cb) => { const m = matchMedia('(max-width: 1023px)'); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); },
    () => matchMedia('(max-width: 1023px)').matches,
  );
  const [open, setOpen] = useState(false);
  return (
    <aside className="slip" aria-labelledby="slip-h">
      <h2 id="slip-h">
        {narrow
          ? <button type="button" className="slip-toggle" aria-expanded={open} aria-controls="slip-in" onClick={() => setOpen(!open)}><span>Your order, {count} {count === 1 ? 'item' : 'items'}</span>{total && <span className="num">{total}</span>}<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3.500 6l4.500 4.500L12.500 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg></button>
          : 'Your order'}
      </h2>
      <div id="slip-in" hidden={narrow && !open}>{children}</div>
    </aside>
  );
}

function Field({ label, hint, optional, error, children }: { label: string; hint?: string; optional?: boolean; error?: string; children: ReactElement<Record<string, unknown>> }) {
  const id = useId();
  const about = [hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}{optional && <span className="field-opt"> (optional)</span>}</label>
      {cloneElement(children, { id, 'aria-describedby': about, 'aria-invalid': error ? true : undefined })}
      {hint && <p id={`${id}-h`} className="fine">{hint}</p>}
      {error && <p id={`${id}-e`} className="problem">{error}</p>}
    </div>
  );
}
