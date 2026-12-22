import type { OrderingStatus } from '@profitstudio/restaurant-engine';
import { timeIn } from '../lib/format';

/** Whether orders are taken right now and how long they take. The engine decides every fact; this only phrases them. */
export function statusWords(s: OrderingStatus): { tone: 'open' | 'wait' | 'off'; head: string; detail: string } {
  const tz = s.timeZone;
  const { pickup, delivery } = s.methods;
  if (s.mode === 'off') return { tone: 'off', head: 'Online ordering is off.', detail: 'Call us, or order at the bar.' };
  if (s.mode === 'paused') {
    return { tone: 'wait', head: 'Orders are paused.', detail: `${s.pauseMessage || 'The kitchen is catching up.'}${s.pauseUntil ? ` Back around ${timeIn(s.pauseUntil, tz)}.` : ''}` };
  }
  if (s.openNow) {
    const times = [pickup.enabled && `Pickup in about ${pickup.prepMinutes}\u00a0min`, delivery.enabled && `delivery in ${delivery.prepMinutes}`].filter(Boolean).join(', ');
    return { tone: 'open', head: 'Taking orders.', detail: `${times}${s.currentWindowEnds ? `, until ${timeIn(s.currentWindowEnds, tz)}` : ''}.` };
  }
  if (!s.nextOpenAt) return { tone: 'wait', head: 'Closed for now.', detail: '' };
  const ahead = s.scheduling.daysAhead > 0 || s.scheduling.laterToday;
  return { tone: 'wait', head: 'Closed right now.', detail: `Opens ${timeIn(s.nextOpenAt, tz, true)}${ahead ? '; you can order ahead' : ''}.` };
}

export function Status({ status }: { status: OrderingStatus }) {
  const w = statusWords(status);
  return <p className={`status is-${w.tone}`} role="status"><strong>{w.head}</strong> <span>{w.detail}</span></p>;
}
