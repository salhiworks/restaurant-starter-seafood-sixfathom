import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { phone, price } from '../lib/format';
import { menu } from '../lib/store';
import { Hours } from './Hours';
import { Photo } from './Picture';
import { Status } from './Status';
import { MenuLink } from './ui';

export function Visit() {
  const c = useContent();
  const { ordering } = useReadable(menu);
  const a = ordering?.business.address;
  const room = c.image('visit.image');
  const zones = ordering?.methods.delivery.enabled ? ordering.methods.delivery.zones ?? [] : [];
  return (
    <div className="visit on-dark" data-all-dark>
      {room && <Photo path={room.path} alt={room.alt} sizes="100vw" melt="sides" className="visit-photo" />}
      <div className="visit-in">
        <h1 className="page-title">{c.text('visit.title')}</h1>
        <div className="visit-words">
          {a && <address>{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{[a.locality, a.region].filter(Boolean).join(', ')} {a.postcode}</address>}
          <p>{c.text('visit.body')}</p>
          {c.text('visit.parking') && <p>{c.text('visit.parking')}</p>}
          {ordering?.business.phone && <p><a className="under" href={`tel:${ordering.business.phone}`}>{phone(ordering.business.phone)}</a></p>}
        </div>
        <Hours />
        <div className="visit-order">
          <h2 className="small-head">Pickup and delivery</h2>
          {ordering && <Status status={ordering} />}
          {zones.length > 0 && ordering && (
            <ul className="zones">{zones.map((z) => <li key={z.id}><span>{z.name}</span> <span className="num">{z.fee ? price(z.fee, ordering.currency) : 'Free'}{z.minimum ? `, orders from ${price(z.minimum, ordering.currency)}` : ''}</span></li>)}</ul>
          )}
          <p><MenuLink className="btn">Order from the menu</MenuLink></p>
        </div>
      </div>
    </div>
  );
}
