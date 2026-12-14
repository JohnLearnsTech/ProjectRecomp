// Draws the exercise animations to SVG frames, the same shapes the app draws, for a look without
// a phone. Usage: npx tsx scripts/preview-moves.ts <out-dir> [names…]
// Writes <out-dir>/<theme>/<index>-<frame>.svg; scripts turn those into GIFs.
import { mkdirSync, writeFileSync } from 'fs';
import { MOVES } from '../src/lib/moves/library';
import { phase, poseAt, solve } from '../src/lib/moves/rig';
import { build, colorsFrom, fitY, type El } from '../src/lib/moves/scene';

const mix = (a: string, b: string, p: number) => {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(ch(a, i) * p + ch(b, i) * (1 - p)).toString(16).padStart(2, '0')).join('');
};
const THEMES: Record<string, [string, string, string, boolean]> = {
  'landscape-day': ['#16251B', '#14221A', '#FFFFFF', false],
  'landscape-night': ['#F2F0E8', '#F2F0E8', '#0A1024', true],
  'lime-light': ['#C9F24C', '#101210', '#FFFFFF', false],
};
const kebab = (k: string) => k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
const attrs = (a: Record<string, string | number>) => Object.entries(a).map(([k, v]) => `${kebab(k)}="${typeof v === 'number' ? +v.toFixed(2) : v}"`).join(' ');
const out = process.argv[2], only = process.argv.slice(3);
const names = only.length ? only : Object.keys(MOVES);
const FPS = 12;
for (const [theme, [fill, ink, surface, dark]] of Object.entries(THEMES)) {
  const c = colorsFrom(fill, ink, surface, dark);
  mkdirSync(`${out}/${theme}`, { recursive: true });
  names.forEach((n, i) => {
    const m = MOVES[n], els: El[] = build(m, c), dur = m.dur ?? 3, frames = Math.round(dur * FPS);
    const dy = fitY(m, (t) => solve(poseAt(m.a, m.b, m.m, t)));
    for (let f = 0; f < frames; f++) {
      const g = solve(poseAt(m.a, m.b, m.m, phase(f / frames, m.hold ?? 0.12)));
      const body = els.map((e) => `<${e.t} ${attrs({ ...e.a, ...(e.d ? e.d(g) : {}) })}/>`).join('');
      writeFileSync(`${out}/${theme}/${i}-${String(f).padStart(3, '0')}.svg`,
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200" width="300" height="200"><rect width="300" height="200" fill="${c.bg}"/><g transform="translate(0 ${dy})">${body}</g></svg>`);
    }
  });
}
console.log(names.length, 'moves');
