// The home page is the menu, and the menu is the water: the surface, then each category at its
// depth, in the owner's order, down to the bottom. src/lib/water.ts decides the colours.
import { useEffect, useState, type CSSProperties } from 'react';
import type { MenuItem } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { site } from '../content/site';
import { useContent } from '../lib/content';
import { depthWords, type Depth } from '../lib/depths';
import { itemImage, picture } from '../lib/images';
import { Link } from '../lib/router';
import { menu } from '../lib/store';
import { BOTTOM } from '../lib/water';
import { Dish, type Choose } from './Dish';
import { Hours } from './Hours';
import { ItemWindow } from './ItemWindow';
import { Turn } from './Line';
import { Photo } from './Picture';
import { Status } from './Status';
import { MenuLink, WAITING, sinkTo, useUi, useWater } from './ui';

export function Home() {
  const water = useWater();
  const { menu: m, status, error } = useReadable(menu);
  const c = useContent();
  const ui = useUi();
  const [chosen, setChosen] = useState<{ item: MenuItem; variantId?: string; depth: Depth } | null>(null);
  const ready = !!water;
  // A link from another page (/#at-rolls) arrives here once the menu is on the page.
  useEffect(() => {
    if (!water) return;
    const go = () => { const hash = location.hash.slice(1), id = hash === WAITING ? water.depths[0]?.id ?? '' : hash; if (id.startsWith('at-')) requestAnimationFrame(() => sinkTo(id)); };
    go();
    window.addEventListener('popstate', go);
    return () => window.removeEventListener('popstate', go);
  }, [ready]);

  const last = water?.depths[water.depths.length - 1]?.water.to ?? BOTTOM;
  return (
    <>
      <Surface />
      {!water && (
        <div className="depth on-light waiting" id={WAITING} style={{ '--from': '#80b9b3', '--to': '#80b9b3' } as CSSProperties}>
          <p role="status">{error && status === 'error' ? 'The menu did not load. Refresh the page, or call us to order.' : 'Loading the menu…'}</p>
        </div>
      )}
      {water && m && water.depths.map((d, i) => (
        <DepthOf key={d.cat.id} d={d} i={i} light={water.light} firstBottom={water.depths.findIndex((x, k) => k >= water.light && x.fathoms === null) === i} currency={m.currency}
          turn={i === water.light ? water.turn : null}
          choose={(item, variantId) => setChosen({ item, variantId, depth: d })} />
      ))}
      {water && water.light === water.depths.length && <Turn {...water.turn} />}
      <Air from={water && water.light < water.depths.length ? last : water?.turn.to ?? BOTTOM} />
      {chosen && m && (
        <ItemWindow key={`${chosen.item.id}${chosen.variantId ?? ''}`} item={chosen.item} variantId={chosen.variantId} depth={chosen.depth} currency={m.currency} advisory={c.text('raw.advisory')}
          onClose={(added) => { setChosen(null); if (added) ui.added(added); }} />
      )}
    </>
  );
}

/** The first screen: half air, half water. The waterline keeps its place at any window size (styles.css, "The surface"). */
function Surface() {
  const c = useContent();
  const { ordering } = useReadable(menu);
  const wide = c.image('top.wide'), tall = c.image('top.tall');
  const w = picture(wide), t = picture(tall);
  const alt = wide?.alt || tall?.alt || '';
  return (
    <section className="surface on-light" aria-labelledby="top-h" style={{ '--wide': `${site.waterline.wide}%`, '--tall': `${site.waterline.tall}%` } as CSSProperties}>
      <picture className="surface-photo">
        {t && <source media="(max-width: 1023px) and (orientation: portrait), (max-width: 599px)" type={t.avifSrcSet ? 'image/avif' : undefined} srcSet={t.avifSrcSet ?? t.srcSet ?? t.src} sizes="100vw" />}
        {w?.avifSrcSet && <source type="image/avif" srcSet={w.avifSrcSet} sizes="100vw" />}
        {w && <img src={w.src} srcSet={w.srcSet} sizes="100vw" alt={alt} fetchPriority="high" width={2560} height={1440} />}
      </picture>
      <h1 id="top-h" className="surface-h"><span className="above">{c.text('top.above')}</span> <span className="below">{c.text('top.below')}</span></h1>
      <div className="surface-start">
        <MenuLink className="btn">Start at the top</MenuLink>
        <div>
          {c.text('top.intro') && <p className="surface-intro">{c.text('top.intro')}</p>}
          {ordering && <Status status={ordering} />}
          {c.on('notice.show') && <p className="notice">{c.text('notice.text')}</p>}
        </div>
      </div>
    </section>
  );
}

/** How a depth is laid out: by its place on the way down, so any menu gets a varied page. */
const LAYOUTS = ['right', 'left', 'centre', 'zigzag', 'span'] as const;
const LEAD_SIZES = { right: '(min-width: 768px) 62vw, 112vw', left: '(min-width: 768px) 58vw, 112vw', centre: '(min-width: 768px) 88vw, 130vw', zigzag: '(min-width: 768px) 56vw, 112vw', span: '(min-width: 768px) 100vw, 130vw' };

function DepthOf({ d, i, light, firstBottom, currency, turn, choose }: { d: Depth; i: number; light: number; firstBottom: boolean; currency: string; turn: { from: string; to: string } | null; choose: Choose }) {
  const c = useContent();
  const bottom = i >= light && d.fathoms === null;
  const layout = bottom ? 'bed' : LAYOUTS[i % LAYOUTS.length]!;
  const pictured = d.cat.items.filter((x) => itemImage(x));
  const lead = bottom ? pictured[0] : pictured.find((x) => x.available) ?? pictured[0];
  const rest = bottom ? [] : pictured.filter((x) => x !== lead);
  const lines = d.cat.items.filter((x) => x !== lead && !rest.includes(x));
  const raw = d.cat.items.some((x) => x.description?.trimEnd().endsWith(site.rawMark));
  const still = firstBottom && !lead ? c.image('bottom.image') : null;
  const turnText = turn && light > 0;
  return (
    <>
      {turn && light > 0 && <Turn {...turn} />}
      {turnText && c.text('turn.title') && (
        <div className="six on-dark" data-fathoms={site.turnsAt} style={{ '--from': d.water.from } as CSSProperties}>
          <p className="six-title">{c.text('turn.title')}</p>
          {c.text('turn.text') && <p className="six-text">{c.text('turn.text')}</p>}
        </div>
      )}
      <section id={d.id} data-depth={d.fathoms ?? ''} aria-labelledby={`${d.id}-h`} className={`depth on-${d.water.theme} depth--${layout}${bottom && i % 2 ? ' is-flipped' : ''}`}
        style={{ '--from': d.water.from, '--to': d.water.to } as CSSProperties}>
        <header className="depth-head">
          <h2 id={`${d.id}-h`} tabIndex={-1}>{d.cat.name}</h2>
          {(d.fathoms !== null || d.ground) && <p className="depth-at">{d.fathoms !== null && <span className="depth-fm">{depthWords(d.fathoms)}</span>} {d.ground && <span>{d.ground}</span>}</p>}
          {d.cat.description && <p className="depth-text">{d.cat.description}</p>}
        </header>
        {lead && <Dish as="lead" item={lead} currency={currency} choose={choose} sizes={bottom ? '(min-width: 768px) 50vw, 100vw' : LEAD_SIZES[layout as keyof typeof LEAD_SIZES]} wide={layout === 'span'} contour={i} />}
        {still && <div className="bed-photo"><Photo path={still.path} alt={still.alt} sizes="(min-width: 768px) 50vw, 100vw" melt="oval" /></div>}
        {rest.length > 0 && (
          <div className={`rest rest--${Math.min(rest.length, 4)}`}>
            {rest.map((x, k) => <Dish key={x.id} as="dish" item={x} currency={currency} choose={choose} wide={layout !== 'centre' && k === 2} sizes="(min-width: 768px) 40vw, 92vw" />)}
          </div>
        )}
        {lines.length > 0 && <div className="lines-of">{lines.map((x) => <Dish key={x.id} as="line" item={x} currency={currency} choose={choose} />)}</div>}
        {raw && <p className="advisory">{c.text('raw.advisory')}</p>}
      </section>
    </>
  );
}

/** After the bottom: back up to the room. */
function Air({ from }: { from: string }) {
  const c = useContent();
  const { ordering } = useReadable(menu);
  const room = c.image('visit.image');
  const a = ordering?.business.address;
  return (
    <section className="air on-dark" aria-labelledby="air-h" style={{ '--from': from, '--to': BOTTOM } as CSSProperties}>
      <p className="air-chart"><Link to="/sounding-line"><span>{c.text('line.title')}</span> See the chart</Link></p>
      {room && <Photo path={room.path} alt={room.alt} sizes="100vw" melt="sides" className="air-photo" />}
      <div className="air-words">
        <h2 id="air-h">{c.text('visit.title')}</h2>
        <div>
          {a && <address>{a.line1}<br />{[a.locality, a.region].filter(Boolean).join(', ')} {a.postcode}</address>}
          <p>{c.text('visit.body')}</p>
          <p><Link to="/visit" className="under">Plan a visit</Link></p>
        </div>
        <Hours level={3} />
      </div>
    </section>
  );
}
