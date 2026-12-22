// The week's opening hours, read from the restaurant's dashboard (Settings → Hours): never typed
// into the website, so the page and the ordering rules always agree.
import { closureOn, isoWeekday, weekSchedule, type DayWindow } from '@profitstudio/restaurant-engine';
import { useHours } from '@profitstudio/restaurant-engine/react';
import { site } from '../content/site';
import { client, demo } from '../lib/engine';

const subscribe = demo ? (listener: () => void) => demo!.subscribe(listener) : undefined;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const midnight = (t: string) => t.split(':').every((n) => Number(n) === 0);
function clock(t: string) {
  const [h, m] = t.split(':').map(Number);
  return new Date(Date.UTC(2026, 0, 5, h, m)).toLocaleTimeString(site.locale, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })
    .replace(/[ \u202f](?=[AaPp]\.?[Mm]\.?$)/, '\u00a0'); // "5:00 PM" stays on one line
}
const span = (w: DayWindow) => (w.allDay ? 'Open 24 hours' : `${clock(w.opens)} – ${clock(w.closes)}${w.overnight && !midnight(w.closes) ? ' (next day)' : ''}`);
const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(site.locale, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });

export function Hours({ level = 2 }: { level?: 2 | 3 }) {
  const h = useHours(client, { subscribe });
  if (h.status !== 'ready') return null; // no hours rather than wrong ones
  const { hours } = h;
  const today = isoWeekday(hours.today);
  const closed = closureOn(hours, hours.today);
  const H = level === 2 ? 'h2' : 'h3';
  return (
    <div className="hours">
      <H id="hours" className="small-head">Hours</H>
      <table aria-labelledby="hours">
        <tbody>
          {weekSchedule(hours.opening).map((d) => {
            const now = d.weekday === today;
            return (
              <tr key={d.weekday} aria-current={now ? 'date' : undefined}>
                <th scope="row">{DAYS[d.weekday - 1]}{now && <span className="today"> Today</span>}</th>
                <td>{now && closed ? 'Closed today' : d.windows.length ? d.windows.map(span).join(', ') : 'Closed'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {hours.closures.length > 0 && <p className="fine">Closed {hours.closures.map((c) => (c.startsOn === c.endsOn ? day(c.startsOn) : `${day(c.startsOn)} – ${day(c.endsOn)}`)).join('; ')}.</p>}
    </div>
  );
}
