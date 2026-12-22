// The menu's categories with their place in the water: the order is the engine's, the depth and
// the words are the owner's (schema: depths.list), matched by the category's name. A category the
// owner has not placed takes the next place down and shows no depth.
import type { Menu, MenuCategory } from '@profitstudio/restaurant-engine';
import { site } from '../content/site';
import { stretches, type Stretch } from './water';

export type Depth = { cat: MenuCategory; id: string; fathoms: number | null; ground: string; water: Stretch };

const key = (s: string) => s.trim().toLowerCase();
/** The number an owner typed, or null: "10", "10 fm" and "" are all fine. */
export const fathoms = (v: unknown): number | null => {
  const n = Number.parseFloat(String(v ?? ''));
  return Number.isFinite(n) && n >= 0 ? n : null;
};

export type Water = { depths: Depth[]; light: number; turn: { from: string; to: string } };
export function depthsOf(menu: Menu, list: Record<string, unknown>[]): Water {
  const placed = new Map(list.map((d) => [key(String(d.category ?? '')), d]));
  const used = new Set<string>();
  const entries = menu.categories.map((cat, i) => {
    const d = placed.get(key(cat.name));
    let id = key(cat.name).normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `part-${i + 1}`;
    if (used.has(id)) id = `${id}-${i + 1}`;
    used.add(id);
    return { cat, id: `at-${id}`, fathoms: d ? fathoms(d.fathoms) : null, ground: String(d?.ground ?? '') };
  });
  // Light water: from the top down to the first category at six fathoms or more (or without a depth).
  const first = entries.findIndex((e) => e.fathoms === null || e.fathoms >= site.turnsAt);
  const light = first === -1 ? entries.length : first;
  const { parts, turn } = stretches(entries.length, light);
  return { depths: entries.map((e, i) => ({ ...e, water: parts[i]! })), light, turn };
}
/** "10 fathoms", "1 fathom", "The surface". */
export const depthWords = (n: number) => (n === 0 ? 'The surface' : `${n} ${n === 1 ? 'fathom' : 'fathoms'}`);
