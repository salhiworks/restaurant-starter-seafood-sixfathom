// The water: which colours a stretch of the page runs through, and where on that run text has to
// change from dark to light. The page is one gradient, cut into stretches that join exactly; every
// stretch keeps one text colour, and the only stretch that crosses the unreadable middle (the turn)
// carries no text (DESIGN.md).
export type Theme = 'light' | 'dark';
export type Stretch = { theme: Theme; from: string; to: string };

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const hex = (c: Rgb) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const mix = (a: Rgb, b: Rgb, t: number): Rgb => a.map((v, i) => v + (b[i]! - v) * t) as Rgb;

/** The first fathoms, from the foot of the opening picture to the last light category. */
const LIGHT: Rgb[] = ['#80b9b3', '#7cb5af', '#74aea9'].map(rgb);
/** From just under six fathoms to the bottom. */
const DARK: Rgb[] = ['#184859', '#0d3342', '#06222d', '#041a24', '#03131b', '#030f17', '#030c13'].map(rgb);
export const BOTTOM = hex(DARK[DARK.length - 1]!);

function along(stops: Rgb[], t: number): Rgb {
  const x = Math.min(Math.max(t, 0), 1) * (stops.length - 1);
  const i = Math.min(Math.floor(x), stops.length - 2);
  return mix(stops[i]!, stops[i + 1]!, x - i);
}

/** A stretch of water for each menu category, in the menu's order: `light` of them above the turn, the rest below. */
export function stretches(count: number, light: number): { parts: Stretch[]; turn: { from: string; to: string } } {
  const dark = count - light;
  const cut = (stops: Rgb[], i: number, n: number) => hex(along(stops, n ? i / n : 0));
  return {
    parts: Array.from({ length: count }, (_, i) => (i < light
      ? { theme: 'light', from: cut(LIGHT, i, light), to: cut(LIGHT, i + 1, light) }
      : { theme: 'dark', from: cut(DARK, i - light, dark), to: cut(DARK, i - light + 1, dark) })),
    turn: { from: light ? hex(LIGHT[LIGHT.length - 1]!) : hex(LIGHT[0]!), to: hex(DARK[0]!) },
  };
}

const luminance = (c: Rgb) => {
  const [r, g, b] = c.map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** How far down the turn (0–1) black and white text are equally readable: the line changes its text there. */
export function crossing(from: string, to: string): number {
  const a = rgb(from), b = rgb(to);
  let lo = 0, hi = 1;
  for (let i = 0; i < 20; i++) { const t = (lo + hi) / 2; if (luminance(mix(a, b, t)) > 0.1791) lo = t; else hi = t; }
  return (lo + hi) / 2;
}
