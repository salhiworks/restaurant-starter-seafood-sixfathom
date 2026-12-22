// The sounding line: the site's navigation. One mark per part of the menu, a lead that sits at the
// real scroll position, and the depth under the name read from it. From 768 px it hangs down the
// left edge; on a phone the same line runs in the page's margin, and the bar at the thumb says the
// depth and opens the whole line. The scroll only ever moves the lead; it is never taken over.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { depthWords, type Water } from '../lib/depths';
import { phone } from '../lib/format';
import { Link } from '../lib/router';
import { menu } from '../lib/store';
import { crossing } from '../lib/water';
import { Status } from './Status';
import { Cross, DepthLink, useWater } from './ui';

export const PAGES = [{ to: '/sounding-line', label: 'How deep is dinner?' }, { to: '/visit', label: 'Visit' }, { to: '/track', label: 'Track an order' }];

/** Where people are looking, as a share of the window's height: the lead is at the depth found there. */
const EYE = 0.42;
export type Sounding = { words: string; at: number };

/**
 * Reads the depth from the scroll. Writes the lead's place (--p, 0–1 down the line) and the height
 * at which the water turns dark (--cut) straight to the page, so scrolling never re-renders React;
 * the words change a few times on the way down and come back as state.
 */
function useSounding(water: Water | null, path: string): Sounding {
  const [now, setNow] = useState<Sounding>({ words: depthWords(0), at: -1 });
  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;
    const read = () => {
      frame = 0;
      const vh = window.innerHeight;
      // The turn: above it text is dark, below it light. Each label takes the side its middle is on.
      const turn = [...document.querySelectorAll<HTMLElement>('[data-turn]')].find((el) => el.offsetHeight > 0);
      let cross = document.querySelector('[data-all-dark]') ? -1 : vh * 9;
      if (turn) { const r = turn.getBoundingClientRect(); cross = r.top + r.height * Number(turn.dataset.turn); }
      for (const el of document.querySelectorAll<HTMLElement>('.rail .line, .margin')) el.style.setProperty('--cut', `${Math.round(cross - el.getBoundingClientRect().top)}px`);
      for (const el of document.querySelectorAll<HTMLElement>('[data-ink]')) {
        const r = el.getBoundingClientRect();
        if (!r.height) continue;
        const below = r.top + r.height / 2 - cross;
        el.dataset.ink = below > 0 ? 'light' : 'dark';
        el.toggleAttribute('data-near', Math.abs(below) < r.height / 2 + 28); // on the turn itself neither colour is enough alone (styles.css)
      }
      const parts = [...document.querySelectorAll<HTMLElement>('[data-depth]')];
      if (!parts.length) { // the menu is on its way, or this is another page
        const words = path === '/' ? depthWords(0) : '';
        root.style.setProperty('--p', '0'); setNow((o) => (o.at === -1 && o.words === words ? o : { words, at: -1 })); return;
      }
      const eye = vh * EYE;
      const end = root.scrollHeight - window.scrollY - vh * (1 - EYE); // where the eye is once the page is at its end
      const tops = [Math.min(eye, -window.scrollY + eye), ...parts.map((p) => p.getBoundingClientRect().top), Math.max(end, 1)];
      let i = 0;
      while (i < tops.length - 2 && tops[i + 1]! <= eye) i++;
      const t = Math.min(Math.max((eye - tops[i]!) / Math.max(tops[i + 1]! - tops[i]!, 1), 0), 1);
      root.style.setProperty('--p', ((i + t) / (tops.length - 1)).toFixed(4));
      const at = i - 1;
      const f = parts.map((p) => (p.dataset.depth ? Number(p.dataset.depth) : null));
      const here = at < 0 ? 0 : f[at];
      const next = f[at + 1] ?? null;
      let deep = here ?? 0;
      if (here !== null && here !== undefined && at >= 0 && next !== null) {
        // The words where the water turns say a depth themselves ("Six fathoms."): the reading passes it there.
        const said = document.querySelector<HTMLElement>('[data-fathoms]');
        const r = said?.getBoundingClientRect();
        const six = Number(said?.dataset.fathoms);
        const a = tops[i]!, b = tops[i + 1]!;
        if (r && six > here && six < next && r.top > a && r.bottom <= b + 1) {
          const m = r.top + r.height * 0.4;
          deep = eye < m ? here + ((six - here) * (eye - a)) / Math.max(m - a, 1) : six + ((next - six) * (eye - m)) / Math.max(b - m, 1);
        } else deep = here + (next - here) * t;
      }
      const words = here === null || here === undefined ? 'The bottom' : depthWords(Math.round(deep));
      setNow((o) => (o.words === words && o.at === at ? o : { words, at }));
    };
    const ask = () => { if (!frame) frame = requestAnimationFrame(read); };
    ask();
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    const grown = new ResizeObserver(ask);
    grown.observe(document.body);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', ask); window.removeEventListener('resize', ask); grown.disconnect(); };
  }, [water, path]);
  return now;
}

function Mark({ water, i, now, onGo }: { water: Water; i: number; now: Sounding; onGo?(): void }) {
  const d = water.depths[i]!;
  return (
    <DepthLink id={d.id} onGo={onGo} className="mark" aria-current={now.at === i ? 'location' : undefined}>
      <span className="mark-name" data-ink="dark">{d.cat.name}</span>
      {d.fathoms !== null && <span className="mark-at" data-ink="dark"><span className="sr-only">, </span>{d.fathoms}<span className="sr-only"> {d.fathoms === 1 ? 'fathom' : 'fathoms'}</span></span>}
    </DepthLink>
  );
}

const place = (i: number, n: number): CSSProperties => ({ top: `${((i + 1) / (n + 1)) * 100}%` });

export function Line({ path, onOrder, order }: { path: string; onOrder(): void; order: { total: string; count: number } | null }) {
  const water = useWater();
  const now = useSounding(water, path);
  const { ordering } = useReadable(menu);
  const c = useContent();
  const n = water?.depths.length ?? 0;
  const [open, setOpen] = useState(false);
  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open && !sheet.current?.open) sheet.current?.showModal(); }, [open]);
  useEffect(() => { sheet.current?.close(); }, [path]);
  const shut = () => sheet.current?.close();
  const home = path === '/';
  const here = home && now.at >= 0 ? water?.depths[now.at]?.cat.name : null;
  return (
    <>
      <header className="rail">
        <Link to="/" className="name" data-ink="dark">{c.text('brand.name')}<span className="sr-only">, home</span></Link>
        <p className="reading" data-ink="dark" aria-hidden={home || undefined}>{home ? now.words : c.text('brand.place')}</p>
        <nav className="line" aria-label="Menu, by depth">
          <span className="rope" aria-hidden="true" />
          <span className="rope rope--out" aria-hidden="true" />
          <span className="lead" aria-hidden="true"><Lead /></span>
          {water && <ol>{water.depths.map((d, i) => <li key={d.id} style={place(i, n)}><Mark water={water} i={i} now={now} /></li>)}</ol>}
        </nav>
        <nav className="rail-pages" aria-label="Pages">
          {PAGES.map((p) => <Link key={p.to} to={p.to} data-ink="dark" aria-current={path === p.to ? 'page' : undefined}>{p.label}</Link>)}
        </nav>
      </header>

      <div className="margin" aria-hidden="true">
        <span className="rope" /><span className="rope rope--out" />
        {Array.from({ length: n }, (_, i) => <span key={i} className="tick" data-ink="dark" style={place(i, n)} />)}
        <span className="lead"><Lead /></span>
      </div>

      <div className="bar">
        <button type="button" className="bar-depth" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
          <svg viewBox="0 0 12 24" width="12" height="24" aria-hidden="true"><path d="M6 0v12" stroke="currentColor" strokeWidth="1.5" /><path d="M4 11h4l1.4 10L6 24l-3.400-3z" fill="var(--accent)" /></svg>
          <span><span className="bar-words">{home && now.words ? now.words : 'Menu'}</span>{' '}<span className="bar-name">{here ?? (home ? 'Menu and pages' : 'and pages')}</span></span>
        </button>
        {order && <button type="button" className="btn bar-order" onClick={onOrder} aria-haspopup="dialog"><span>View order</span> <span className="num">{order.total}</span></button>}
      </div>

      <dialog ref={sheet} className="depths" aria-label="Menu and pages" onClose={() => setOpen(false)} onClick={(e) => { if (e.target === e.currentTarget) shut(); }}>
        {open && (
          <div className="depths-in">
            <div className="depths-top"><p className="depths-name">{c.text('brand.name')}</p><button type="button" className="round" aria-label="Close" onClick={shut}><Cross /></button></div>
            <nav aria-label="Menu, by depth">
              <ol className="depths-line">{water?.depths.map((d, i) => (
                <li key={d.id}><DepthLink id={d.id} onGo={shut} aria-current={home && now.at === i ? 'location' : undefined}><span>{d.cat.name}</span>{d.fathoms !== null && <span className="depths-at">{depthWords(d.fathoms)}</span>}</DepthLink></li>
              ))}</ol>
            </nav>
            <nav className="depths-pages" aria-label="Pages">{PAGES.map((p) => <Link key={p.to} to={p.to} onClick={shut} aria-current={path === p.to ? 'page' : undefined}>{p.label}</Link>)}</nav>
            {ordering && <Status status={ordering} />}
            {ordering?.business.phone && <p className="fine">About an order: <a href={`tel:${ordering.business.phone}`}>{phone(ordering.business.phone)}</a></p>}
          </div>
        )}
      </dialog>
    </>
  );
}

/** The weight on the end of the line. */
export function Lead() {
  return <svg viewBox="0 0 16 40" width="16" height="40"><path d="M8 0v7" stroke="currentColor" strokeWidth="2" /><circle cx="8" cy="8" r="2.600" fill="none" stroke="var(--accent)" strokeWidth="2" /><path d="M5.200 11h5.600L13.600 34 8 39.500 2.400 34z" fill="var(--accent)" /></svg>;
}

/**
 * The stretch where the water turns from light to dark. No text ever stands on it. From the pale pages
 * it goes by way of the green and the blue (`paper`; styles.css has the same stops), or it would turn grey.
 */
export function Turn({ from, to, className = '', paper = false }: { from: string; to: string; className?: string; paper?: boolean }) {
  const at = paper ? 0.24 + 0.38 * crossing('#7cb5af', '#184859') : crossing(from, to);
  return <div className={`turn${paper ? ' turn--paper' : ''} ${className}`.trim()} data-turn={at.toFixed(3)} style={{ '--from': from, '--to': to } as CSSProperties} aria-hidden="true" />;
}
