// The frame of every public page: the line, the page, the seabed (footer), the order's drawer and
// the word that a dish was added.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MODE_NOTICES } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { demo, isSimulated } from '../lib/engine';
import { phone, price } from '../lib/format';
import { isBundledPicture, itemImage } from '../lib/images';
import { Link, navigate, usePath } from '../lib/router';
import { cart, forgetMyOrders, menu } from '../lib/store';
import { BOTTOM } from '../lib/water';
import { Line, PAGES, Turn } from './Line';
import { OrderPanel } from './Order';
import { MenuLink, UiContext, type Ui } from './ui';

/** Pages that are the order already: no order button on them. */
const ORDER_PAGES = ['/cart', '/checkout', '/order-placed'];
const PICTURES = ['top.wide', 'top.tall', 'bottom.image', 'line.lead', 'visit.image'];

export function Layout({ children }: { children: ReactNode }) {
  const { itemCount, lines } = useReadable(cart);
  const { menu: m } = useReadable(menu);
  const path = usePath().replace(/\/+$/, '') || '/';
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState<{ id: number; dish?: string; text?: string } | null>(null);
  const timer = useRef(0);
  const say = useCallback((s: { dish?: string; text?: string }) => {
    window.clearTimeout(timer.current);
    setSaid({ id: Date.now(), ...s });
    timer.current = window.setTimeout(() => setSaid(null), 4500);
  }, []);
  const openOrder = useCallback(() => {
    setSaid(null);
    if (location.pathname === '/checkout') navigate('/cart'); // checkout asks for the price again when it reopens
    else setOpen(true);
  }, []);
  const ui = useMemo<Ui>(() => ({ openOrder, added: (dish) => say({ dish }) }), [openOrder, say]);
  useEffect(() => { setOpen(false); setSaid((s) => (s?.dish ? null : s)); }, [path]);

  // The home page, the chart and the visit page bring their own water; every other page is light, with the turn before the seabed.
  const light = !['/', '/sounding-line', '/visit'].includes(path);
  // The engine's own line estimates; checkout shows the engine's quote.
  const estimate = lines.reduce((n, l) => n + l.display.unitEstimate * l.quantity, 0);
  const order = itemCount > 0 && !ORDER_PAGES.includes(path) ? { count: itemCount, total: m ? price(estimate, m.currency) : '' } : null;

  // Demo and preview: back to the fixture, in this browser only. Production folds it away.
  const reset = __RESTAURANT_MODE__ !== 'production' ? () => {
    if (!demo || !confirm('Reset the demo? Orders and changes made in this browser are removed.')) return;
    demo.reset(); cart.clear(); forgetMyOrders(); void menu.load();
    navigate('/');
    document.getElementById('main')?.focus({ preventScroll: true });
    say({ text: 'The demo is reset.' });
  } : undefined;

  return (
    <UiContext.Provider value={ui}>
      <div className="site" data-page={path === '/' ? 'home' : 'inner'}>
        <a className="skip" href="#main">Skip to content</a>
        <Line path={path} onOrder={openOrder} order={order} />
        {order && (
          <button type="button" className="btn order-btn" onClick={openOrder} aria-haspopup="dialog">
            <span>Your order</span> <span className="num">{order.total}</span><span className="sr-only">, {itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
          </button>
        )}
        <main id="main" tabIndex={-1}>{light ? <div className="on-light inner">{children}</div> : children}</main>
        {light && <Turn from="#dcebe8" to={BOTTOM} paper />}
        <Seabed reset={reset} />
        <Drawer open={open} onClose={() => setOpen(false)} />
        <div className="said" role="status" aria-live="polite">
          {said && (
            <div className="said-in" key={said.id}>
              {said.dish ? <><p><strong>{said.dish}</strong> is in your order.</p><button type="button" onClick={openOrder}>View order</button></> : <p>{said.text}</p>}
            </div>
          )}
        </div>
      </div>
    </UiContext.Provider>
  );
}

function Drawer({ open, onClose }: { open: boolean; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d?.open) d?.showModal();
    if (!open && d?.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="side side--order on-light" aria-labelledby="order-h" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      {open && <OrderPanel drawer onClose={() => ref.current?.close()} />}
    </dialog>
  );
}

function Seabed({ reset }: { reset?(): void }) {
  const c = useContent();
  const { menu: m, ordering } = useReadable(menu);
  // The bundled pictures are AI illustrations. A live site says so only while it still shows one of them.
  const bundled = useMemo(() => !isSimulated && (PICTURES.some((id) => isBundledPicture(c.image(id)?.path))
    || (m?.categories ?? []).some((cat) => cat.items.some((i) => isBundledPicture(itemImage(i))))), [c, m]);
  const a = ordering?.business.address;
  const links = c.list('footer.links').map((x) => x.link as { href: string; label?: string } | null).filter((l) => !!l);
  // What this website is, in the engine's words. Nothing sits over the website itself (docs/DEMO-PRESENTATION.md);
  // the build-time constant keeps it out of production.
  const notice = __RESTAURANT_MODE__ !== 'production' ? MODE_NOTICES[__RESTAURANT_MODE__ === 'demo' ? 'demo' : 'preview'] : null;
  return (
    <footer className="seabed on-dark">
      <p className="seabed-name">{c.text('brand.name')}</p>
      <div className="seabed-find">
        {a && <address>{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{[a.locality, a.region].filter(Boolean).join(', ')} {a.postcode}</address>}
        <div className="seabed-links">
          {ordering?.business.phone && <a href={`tel:${ordering.business.phone}`}>{phone(ordering.business.phone)}</a>}
          {links.map((l, i) => <a key={i} href={l.href} rel="noopener">{l.label || l.href.replace(/^(mailto|tel):/, '')}</a>)}
        </div>
        <nav className="seabed-links" aria-label="Footer">
          <MenuLink>Menu</MenuLink>
          {PAGES.map((p) => <Link key={p.to} to={p.to}>{p.label}</Link>)}
        </nav>
      </div>
      <div className="seabed-fine">
        {c.text('footer.note') && <p>{c.text('footer.note')}</p>}
        {notice && <p className="mode-note"><strong>{notice.title}.</strong> {notice.body}</p>}
        {isSimulated ? <p>The food and room images are AI illustrations made for this demo.</p> : bundled && <p>Illustrative food pictures made with AI.</p>}
        <p className="seabed-owner">
          <Link to="/admin">{__RESTAURANT_MODE__ === 'demo' ? 'Demo dashboard' : 'Restaurant dashboard'}</Link>
          {__RESTAURANT_MODE__ !== 'production' && <button type="button" onClick={reset}>{MODE_NOTICES.demo.reset}</button>}
        </p>
      </div>
    </footer>
  );
}
