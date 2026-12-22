import { useEffect } from 'react';
import { ContentProvider, useContent } from './lib/content';
import { demo } from './lib/engine';
import { usePath } from './lib/router';
import { menu } from './lib/store';
import { Admin } from './site/Admin';
import { Checkout } from './site/Checkout';
import { Home } from './site/Home';
import { Layout } from './site/Layout';
import { OrderPage } from './site/Order';
import { Story } from './site/Story';
import { OrderPlaced, Track } from './site/Track';
import { MenuLink } from './site/ui';
import { Visit } from './site/Visit';

const PAGES: Record<string, { title: string; view(): React.JSX.Element }> = {
  '/': { title: '', view: () => <Home /> },
  '/sounding-line': { title: 'How deep is dinner?', view: () => <Story /> },
  '/visit': { title: 'Visit', view: () => <Visit /> },
  '/cart': { title: 'Your order', view: () => <OrderPage /> },
  '/checkout': { title: 'Checkout', view: () => <Checkout /> },
  '/order-placed': { title: 'Order placed', view: () => <OrderPlaced /> },
  '/track': { title: 'Track your order', view: () => <Track /> },
  '/admin': { title: 'Dashboard', view: () => <Admin /> },
};

function Lost() {
  return (
    <div className="page">
      <h1 className="page-title">Nothing down here.</h1>
      <p className="page-lead">This address does not lead anywhere on the website. The menu starts at the surface.</p>
      <p><MenuLink className="btn">See the menu</MenuLink></p>
    </div>
  );
}

function Title({ path }: { path: string }) {
  const name = useContent().text('brand.name');
  useEffect(() => {
    const t = PAGES[path]?.title;
    if (t === '') return; // the home page keeps index.html's title (the defaults carry the SEO)
    document.title = `${t ?? 'Not found'} · ${name}`;
  }, [path, name]);
  return null;
}

export function App() {
  const path = usePath().replace(/\/+$/, '') || '/';
  // The menu and the ordering status stay fresh: on every page change and, in the demo, whenever the dashboard edits them.
  useEffect(() => { void menu.load(); }, [path]);
  useEffect(() => demo?.subscribe(() => void menu.load()), []);
  if (path === '/admin') return <Admin />;
  return <ContentProvider><Title path={path} /><Layout>{(PAGES[path]?.view ?? Lost)()}</Layout></ContentProvider>;
}
