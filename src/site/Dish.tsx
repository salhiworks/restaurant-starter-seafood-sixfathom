// One dish on the page: as large as its photograph deserves, or a line of text when it has none.
// The name opens its window; each size is a line of its own that opens the window with that size chosen.
import type { MenuItem } from '@profitstudio/restaurant-engine';
import { price } from '../lib/format';
import { itemImage } from '../lib/images';
import { Photo } from './Picture';
import north from './contours/north.svg?url';
import east from './contours/east.svg?url';
import south from './contours/south.svg?url';
import west from './contours/west.svg?url';

const CONTOURS = [north, east, south, west];
export type Choose = (item: MenuItem, variantId?: string) => void;

export function Dish({ item, currency, choose, as, sizes, wide = false, contour }: {
  item: MenuItem; currency: string; choose: Choose; as: 'lead' | 'dish' | 'line'; sizes?: string; wide?: boolean; contour?: number;
}) {
  const path = as === 'line' ? null : itemImage(item);
  const from = item.variants.length ? Math.min(...item.variants.map((v) => v.price)) : item.price ?? 0;
  const sold = !item.available;
  return (
    <article className={`dish dish--${as}${path ? '' : ' no-photo'}${wide ? ' is-wide' : ''}${sold ? ' is-sold' : ''}`}>
      {path && (
        <div className="dish-photo">
          {contour !== undefined && <span className="contours" aria-hidden="true" style={{ '--chart': `url("${CONTOURS[contour % CONTOURS.length]}")` } as React.CSSProperties} />}
          <Photo path={path} alt="" sizes={sizes ?? '50vw'} melt={wide ? 'sides' : 'oval'} />
        </div>
      )}
      <div className="dish-words">
        <h3 className="dish-h">
          <button type="button" className="dish-name" disabled={sold} aria-haspopup="dialog" onClick={() => choose(item)}>
            {item.name}<span className="sr-only">, {sold ? 'sold out' : `${item.variants.length > 1 ? 'from ' : ''}${price(from, currency)}`}</span>
          </button>
        </h3>
        {item.description && <p className="dish-text">{item.description}</p>}
        <ul className="dish-prices">
          {item.variants.length > 0
            ? item.variants.map((v) => {
              const out = sold || !v.available;
              return (
                <li key={v.id}><button type="button" className="price-row" disabled={out} aria-haspopup="dialog" onClick={() => choose(item, v.id)}>
                  <span>{v.name}</span>{' '}<span className={out ? 'sold' : 'num'}>{out ? 'Sold out' : price(v.price, currency)}</span><span className="sr-only">, {item.name}</span>
                </button></li>
              );
            })
            : (
              <li><button type="button" className="price-row" disabled={sold} aria-haspopup="dialog" onClick={() => choose(item)}>
                <span>{sold ? 'Sold out' : 'Add'}</span>{' '}<span className="num">{price(from, currency)}</span><span className="sr-only">, {item.name}</span>
              </button></li>
            )}
        </ul>
      </div>
    </article>
  );
}
