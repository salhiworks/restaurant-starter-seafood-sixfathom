// A dish's window: a pane of the water the dish lies in, from the right on wide screens and from
// below on phones. Sizes and options are ruled lines, as on a printed order form. The engine's
// selection controller checks every rule; this only shows them.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { MenuItem } from '@profitstudio/restaurant-engine';
import { useItemSelection } from '@profitstudio/restaurant-engine/react';
import { site } from '../content/site';
import type { Depth } from '../lib/depths';
import { money, price } from '../lib/format';
import { itemImage } from '../lib/images';
import { cart } from '../lib/store';
import { Photo } from './Picture';
import { calm, Cross } from './ui';

export function ItemWindow({ item, variantId, depth, currency, advisory, onClose }: {
  item: MenuItem; variantId?: string; depth: Depth; currency: string; advisory: string; onClose(added: string | null): void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const sel = useItemSelection(item);
  const added = useRef(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    ref.current?.showModal();
    if (variantId) sel.selection.chooseVariant(variantId);
    // Once, when the window opens (it is keyed by dish and size).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // After a refused "Add", the first thing still to choose comes into view and takes the focus.
  useEffect(() => {
    if (!tries) return;
    const el = ref.current?.querySelector<HTMLElement>('.problem');
    el?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
    el?.focus({ preventScroll: true });
  }, [tries]);
  const add = () => {
    const line = sel.selection.confirm();
    if (!line) { setTries((n) => n + 1); return; }
    cart.add(line);
    added.current = true;
    ref.current?.close();
  };
  const noSize = tries > 0 && item.variants.length > 0 && !sel.variantId && !!sel.problem;
  const other = tries > 0 && sel.problem && !noSize && !sel.groups.some((g) => g.problem);
  const path = itemImage(item);
  const raw = !!item.description?.trimEnd().endsWith(site.rawMark);
  const shut = () => ref.current?.close();
  return (
    <dialog ref={ref} className={`side side--dish on-${depth.water.theme}${path ? '' : ' no-photo'}`} aria-labelledby="dish-h" style={{ '--from': depth.water.from, '--to': depth.water.to } as CSSProperties}
      onClose={() => onClose(added.current ? item.name : null)} onClick={(e) => { if (e.target === e.currentTarget) shut(); }}>
      <form className="pane" onSubmit={(e) => { e.preventDefault(); add(); }} noValidate>
        <button type="button" className="round pane-close" aria-label="Close" onClick={shut}><Cross /></button>
        <div className="pane-scroll">
          {path && <Photo path={path} alt="" sizes="(min-width: 768px) 560px, 100vw" melt="oval" className="pane-photo" />}
          <div className="pane-words">
            <h2 id="dish-h" className="pane-title">{item.name}</h2>
            {item.description && <p>{item.description}</p>}
            {item.dietaryTags.length > 0 && <p className="fine">{item.dietaryTags.map((t) => t.label).join(', ')}</p>}
            <p className="fine">
              {item.allergenInfo !== 'provided' ? 'Allergen information not provided: ask us before you order.'
                : item.allergens.length === 0 ? 'No listed allergens.'
                : <><strong>Allergens:</strong> {item.allergens.map((a) => `${a.label}${a.level === 'may_contain' ? ' (may contain)' : ''}`).join(', ')}</>}
            </p>
            {raw && advisory && <p className="fine">{advisory}</p>}
          </div>

          {item.variants.length > 0 && (
            <fieldset className="pick" aria-invalid={noSize || undefined} aria-describedby={noSize ? 'size-p' : undefined}>
              <legend><span className="pick-name">How much</span> <span className="pick-rule">Choose 1</span></legend>
              {item.variants.map((v) => (
                <label key={v.id} className="opt">
                  <input type="radio" name="variant" checked={sel.variantId === v.id} disabled={!v.available} onChange={() => sel.selection.chooseVariant(v.id)} />
                  <span className="opt-name">{v.name}</span>
                  <span className={v.available ? 'num' : 'sold'}>{v.available ? price(v.price, currency) : 'Sold out'}</span>
                </label>
              ))}
              {noSize && <p id="size-p" className="problem" role="alert" tabIndex={-1}>{sel.problem}</p>}
            </fieldset>
          )}
          {sel.groups.map((g) => {
            const full = g.control === 'checkbox' && g.group.max !== null && g.selected.length >= g.group.max;
            return (
              <fieldset key={g.group.id} className="pick" aria-invalid={g.problem ? true : undefined} aria-describedby={g.problem ? g.ids.problem : undefined}>
                <legend id={g.ids.legend}><span className="pick-name">{g.group.name}</span> <span id={g.ids.rule} className="pick-rule">{g.rule}</span></legend>
                {g.group.options.map((o) => {
                  const on = g.selected.includes(o.id);
                  return (
                    <label key={o.id} className="opt">
                      <input type={g.control} name={`g-${g.group.id}`} checked={on} disabled={!o.available || (full && !on)} onChange={() => sel.selection.toggleOption(g.group.id, o.id)} />
                      <span className="opt-name">{o.name}</span>
                      {!o.available ? <span className="sold">Sold out</span> : o.priceDelta ? <span className="num">+{price(o.priceDelta, currency)}</span> : null}
                    </label>
                  );
                })}
                {g.problem && <p id={g.ids.problem} className="problem" tabIndex={-1}>{g.problem}</p>}
              </fieldset>
            );
          })}
          {item.allowInstructions && (
            <div className="field">
              <label htmlFor="dish-note">Note for the kitchen <span className="field-opt">(optional)</span></label>
              <textarea id="dish-note" rows={2} maxLength={200} value={sel.instructions} onChange={(e) => sel.selection.setInstructions(e.target.value)} />
            </div>
          )}
        </div>
        {other && <p className="problem pane-problem" role="alert" tabIndex={-1}>{sel.problem}</p>}
        <div className="pane-foot">
          <Count label="Quantity" value={sel.quantity} max={item.maxQuantity} onChange={(n) => sel.selection.setQuantity(n)} />
          <button type="submit" className="btn btn--wide"><span>Add to order</span>{sel.unitEstimate !== null && <span className="num">{money(sel.unitEstimate * sel.quantity, currency)}</span>}</button>
        </div>
      </form>
    </dialog>
  );
}

/** − 2 +. With `onRemove`, one fewer than one takes the line out. */
export function Count({ label, name, value, max, onChange, onRemove }: { label: string; name?: string; value: number; max?: number; onChange(n: number): void; onRemove?(): void }) {
  const of = name ? ` ${name}` : '';
  const removes = !!onRemove && value <= 1;
  return (
    <div className="count" role="group" aria-label={label}>
      <button type="button" aria-label={removes ? `Remove${of}` : `One fewer${of}`} disabled={!onRemove && value <= 1} onClick={() => (removes ? onRemove?.() : onChange(value - 1))}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d={removes ? 'M3.500 3.500l9 9M12.500 3.500l-9 9' : 'M3 8h10'} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </button>
      <output aria-live={onRemove ? undefined : 'polite'}>{value}</output>
      <button type="button" aria-label={`One more${of}`} disabled={max !== undefined && value >= max} onClick={() => onChange(value + 1)}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 8h10M8 3v10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </button>
    </div>
  );
}
