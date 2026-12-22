// "How deep is dinner?": a chart, to scale, of where each thing on the menu usually lives. Wide
// screens draw it as the water itself, one column per species; narrow ones turn it on its side.
import type { CSSProperties } from 'react';
import { useContent } from '../lib/content';
import { fathoms } from '../lib/depths';
import { BOTTOM } from '../lib/water';
import { Turn } from './Line';
import { Photo } from './Picture';
import { MenuLink } from './ui';

export function Story() {
  const c = useContent();
  const all = c.list('line.grounds').map((g) => {
    const a = fathoms(g.from) ?? 0, b = fathoms(g.to) ?? a;
    return { name: String(g.name ?? ''), text: String(g.text ?? ''), from: Math.min(a, b), to: Math.max(a, b) };
  }).filter((g) => g.name);
  const deepest = Math.max(20, ...all.map((g) => g.to));
  const step = deepest > 60 ? 20 : 10;
  const scale = Math.ceil(deepest / step) * step + step;
  const rules = Array.from({ length: Math.floor(scale / step) }, (_, i) => i * step);
  const lead = c.image('line.lead');
  return (
    <>
      <div className="on-light inner story-top">
        <div className="page">
          <h1 className="page-title">{c.text('line.title')}</h1>
          <p className="page-lead">{c.text('line.intro')}</p>
        </div>
      </div>
      <section className="chart" aria-label={`Depth chart, from the surface to ${scale} fathoms`} style={{ '--scale': scale, '--n': all.length } as CSSProperties}>
        <Turn from="#7cb5af" to="#184859" className="chart-turn" />
        <div className="chart-rules" aria-hidden="true">{rules.map((r) => <span key={r} style={{ '--at': r } as CSSProperties}><b>{r}</b></span>)}</div>
        <ul>
          {all.map((g, i) => (
            <li key={i} style={{ '--a': g.from, '--b': g.to } as CSSProperties}>
              <span className="chart-bar" aria-hidden="true" />
              <div className="chart-words">
                <h2>{g.name}</h2>
                <p className="chart-range">{g.from} to {g.to} fathoms</p>
                {g.text && <p>{g.text}</p>}
              </div>
            </li>
          ))}
        </ul>
      </section>
      <Turn from="#dcebe8" to="#07212c" paper className="chart-narrow" />
      <section className="how-read on-dark" aria-labelledby="how-h" style={{ '--from': '#07212c', '--to': BOTTOM } as CSSProperties}>
        {lead && <Photo path={lead.path} alt={lead.alt} sizes="(min-width: 768px) 40vw, 80vw" melt="oval" className="how-photo" />}
        <div>
          <h2 id="how-h">{c.text('line.how')}</h2>
          {c.text('line.howText').split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}
          <p><MenuLink className="btn">Back to the menu</MenuLink></p>
        </div>
      </section>
    </>
  );
}
