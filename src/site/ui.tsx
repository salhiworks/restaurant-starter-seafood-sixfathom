// What every page can ask of the frame around it: open the order, say a dish was added, and take
// people to a depth of the menu from any page.
import { createContext, useContext, useMemo, type MouseEvent, type ReactNode } from 'react';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { depthsOf, type Water } from '../lib/depths';
import { navigate } from '../lib/router';
import { menu } from '../lib/store';

export type Ui = { openOrder(): void; added(name: string): void };
export const UiContext = createContext<Ui | null>(null);
export function useUi(): Ui {
  const ui = useContext(UiContext);
  if (!ui) throw new Error('useUi outside <Layout>');
  return ui;
}

/** The menu's depths, or null until the menu has loaded. */
export function useWater(): Water | null {
  const { menu: m } = useReadable(menu);
  const list = useContent().list('depths.list');
  return useMemo(() => (m ? depthsOf(m, list) : null), [m, list]);
}

export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Scrolls to a depth and moves the keyboard to its heading (without a second jump). */
export function sinkTo(id: string): boolean {
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  document.getElementById(`${id}-h`)?.focus({ preventScroll: true });
  return true;
}

/** The start of the menu while it is still loading. */
export const WAITING = 'menu';

/** A link to a part of the home page: a scroll when it is this page, a page change (then a scroll) elsewhere. */
export function DepthLink({ id, onGo, children, ...rest }: { id: string; className?: string; children: ReactNode; onGo?(): void; 'aria-current'?: 'location' }) {
  return (
    <a href={`/#${id}`} {...rest} onClick={(e: MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      onGo?.();
      if (location.pathname !== '/' || !sinkTo(id)) navigate(`/#${id}`);
      else if (id === WAITING) history.replaceState(history.state, '', `/#${id}`); // Home finishes the way once the menu is there
    }}>{children}</a>
  );
}
/** To the start of the menu. */
export function MenuLink({ className, children, onGo }: { className?: string; children: ReactNode; onGo?(): void }) {
  const first = useWater()?.depths[0]?.id ?? WAITING;
  return <DepthLink id={first} className={className} onGo={onGo}>{children}</DepthLink>;
}

export function Cross() {
  return <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M4.5 4.5l11 11M15.5 4.5l-11 11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>;
}
