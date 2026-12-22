#!/usr/bin/env node
// Draws the depth contours that run around the largest dish of each depth, like the isobaths
// around a shoal on a nautical chart. Each file is one closed-form field (a noisy oval that gets
// steeper towards the middle) cut at regular depths with marching squares; every fifth line is
// the index contour and is drawn heavier. The site uses the files as CSS masks, so they take the
// colour of the water they lie in.
//   node scripts/contours.mjs   → src/site/contours/<name>.svg   (only when you change the drawing)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'site', 'contours');
fs.mkdirSync(out, { recursive: true });
const W = 1600, H = 1200, STEP = 10;

function random(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
/** Smooth noise from a few long waves in random directions. */
function field(seed, squash) {
  const r = random(seed);
  const waves = Array.from({ length: 9 }, (_, i) => ({ a: r() * Math.PI * 2, k: (0.0022 + r() * 0.0052) * (1 + i * 0.09), p: r() * Math.PI * 2, m: 1 / (1 + i * 0.35) }));
  return (x, y) => {
    const dx = (x - W / 2) / squash, dy = (y - H / 2) * squash;
    const d = Math.hypot(dx, dy) / 100;
    let n = 0;
    for (const w of waves) n += w.m * Math.sin((x * Math.cos(w.a) + y * Math.sin(w.a)) * w.k + w.p);
    return d + n * 0.34 * Math.min(1.5, d / 3);
  };
}
function contour(f, level) {
  const cols = W / STEP, rows = H / STEP;
  const v = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols + 1 }, (_, i) => f(i * STEP, j * STEP) - level));
  const segs = [];
  const cut = (x1, y1, a, x2, y2, b) => { const t = a / (a - b); return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = v[j][i], b = v[j][i + 1], c = v[j + 1][i + 1], d = v[j + 1][i];
    const x = i * STEP, y = j * STEP, e = [];
    if (a * b < 0) e.push(cut(x, y, a, x + STEP, y, b));
    if (b * c < 0) e.push(cut(x + STEP, y, b, x + STEP, y + STEP, c));
    if (d * c < 0) e.push(cut(x, y + STEP, d, x + STEP, y + STEP, c));
    if (a * d < 0) e.push(cut(x, y, a, x, y + STEP, d));
    if (e.length === 2) segs.push(e); else if (e.length === 4) segs.push([e[0], e[1]], [e[2], e[3]]);
  }
  // Join the pieces end to end.
  const key = (p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;
  const at = new Map();
  segs.forEach((s, i) => s.forEach((p) => { const k = key(p); at.set(k, [...(at.get(k) ?? []), i]); }));
  const used = new Set(); const lines = [];
  for (let i = 0; i < segs.length; i++) {
    if (used.has(i)) continue;
    used.add(i); const line = [...segs[i]];
    for (const end of [true, false]) for (;;) {
      const p = end ? line[line.length - 1] : line[0];
      const n = (at.get(key(p)) ?? []).find((q) => !used.has(q));
      if (n === undefined) break;
      used.add(n);
      const q = key(segs[n][0]) === key(p) ? segs[n][1] : segs[n][0];
      if (end) line.push(q); else line.unshift(q);
    }
    if (line.length > 8) lines.push(line);
  }
  return lines;
}
/** Every third point, joined with quadratic curves through the midpoints. */
function draw(line) {
  const p = line.filter((_, i) => i % 3 === 0 || i === line.length - 1).map(([x, y]) => [Math.round(x), Math.round(y)]);
  let d = `M${p[0].join(' ')}`;
  for (let i = 1; i < p.length - 1; i++) d += `Q${p[i].join(' ')} ${Math.round((p[i][0] + p[i + 1][0]) / 2)} ${Math.round((p[i][1] + p[i + 1][1]) / 2)}`;
  return `${d}L${p[p.length - 1].join(' ')}`;
}
for (const [name, seed, squash] of [['north', 4127, 1.12], ['east', 90211, 1.06], ['south', 55501, 1.2], ['west', 771, 1.1]]) {
  const f = field(seed, squash);
  let body = '';
  for (let n = 0; n < 20; n++) {
    const level = 2.3 + n * 0.27 + n * n * 0.007;
    const fade = Math.max(0.12, 1 - n / 21);
    const d = contour(f, level).map(draw).join('');
    if (d) body += `<path d="${d}" stroke-width="${n % 5 === 0 ? 2.6 : 1.2}" stroke-opacity="${fade.toFixed(2)}"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" fill="none" stroke="#000">${body}</svg>`;
  fs.writeFileSync(path.join(out, `${name}.svg`), svg);
  console.log(`${name}.svg ${(svg.length / 1024).toFixed(1)} KB`);
}
