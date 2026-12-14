// One exercise drawing as a list of shapes: the room and its furniture (fixed), the figure and
// anything in its hands (moving, as worklets of the solved pose). The app's renderer and the
// preview script both draw from this list, so they can't drift apart.
import type { Geo, P, Pose } from './rig';

type Hand = 'N' | 'F';
export type Prop =
  | { k: 'chair'; x: number; back?: 1 | -1; h?: number } // x: front edge of the seat; back: which side the backrest is (-1 left)
  | { k: 'bench'; x1: number; x2: number; h: number }
  | { k: 'box'; x1: number; x2: number; h: number }
  | { k: 'counter'; x1: number; x2: number; h: number }
  | { k: 'wall'; x: number }
  | { k: 'door'; x: number }
  | { k: 'pad'; x: number; y: number; w: number; h: number } // a machine's seat or pad
  | { k: 'frame'; x: number; top: number } // a cable machine's upright, pulley at the top
  | { k: 'db'; at: Hand; o: 'end' | 'h' | 'v' }
  | { k: 'band'; from: P | Hand; to: Hand }
  | { k: 'cable'; from: P; to: Hand | 'NF' }
  | { k: 'bar'; o: 'end' | 'h'; plates?: boolean }; // a bar held in both hands; plates: a loaded barbell

export type Move = { a: Pose; b: Pose; props?: Prop[]; /** share of the cycle held at the end */ hold?: number; /** seconds per repetition */ dur?: number };

export type Colors = {
  bg: string; glow: string; mat: string; top: string; topFar: string; legs: string; legsFar: string;
  skin: string; skinFar: string; hair: string; band: string; metal: string; plate: string; wood: string; woodDark: string;
};

type Attr = Record<string, string | number>;
export type El = { t: 'line' | 'circle' | 'rect' | 'path'; a: Attr; d?: (g: Geo) => Attr };

const FLOOR = 178;
const line = (stroke: string, w: number, d: (g: Geo) => Attr): El => ({ t: 'line', a: { stroke, strokeWidth: w, strokeLinecap: 'round' }, d });
const seg = (stroke: string, w: number, f: (g: Geo) => [P, P]): El => line(stroke, w, (g) => {
  'worklet';
  const [p, q] = f(g);
  return { x1: p[0], y1: p[1], x2: q[0], y2: q[1] };
});
const dot = (fill: string, r: number, f: (g: Geo) => P): El => ({ t: 'circle', a: { fill, r }, d: (g) => {
  'worklet';
  const p = f(g);
  return { cx: p[0], cy: p[1] };
} });
const rect = (fill: string, x: number, y: number, w: number, h: number, rx = 3): El => ({ t: 'rect', a: { fill, x, y, width: w, height: h, rx } });

function furniture(p: Prop, c: Colors): El[] {
  switch (p.k) {
    case 'chair': {
      // Seat 34 wide with its front edge at x; the backrest stands at the other end.
      const h = p.h ?? 50, top = FLOOR - h, b = p.back ?? -1;
      const x1 = b < 0 ? p.x - 34 : p.x, x2 = x1 + 34, post = b < 0 ? x1 : x2 - 5, leg = b < 0 ? x2 - 5 : x1;
      return [rect(c.woodDark, post, top - 44, 5, 44 + h, 2), rect(c.woodDark, leg, top + 4, 5, h - 4, 1), rect(c.wood, x1, top, 34, 7, 2)];
    }
    case 'bench': return [rect(c.wood, p.x1, FLOOR - p.h, p.x2 - p.x1, 8), rect(c.woodDark, p.x1 + 8, FLOOR - p.h + 6, 5, p.h - 6, 1), rect(c.woodDark, p.x2 - 13, FLOOR - p.h + 6, 5, p.h - 6, 1)];
    case 'box':
    case 'counter': return [rect(p.k === 'box' ? c.wood : c.woodDark, p.x1, FLOOR - p.h, p.x2 - p.x1, p.h, 4), rect(c.wood, p.x1 - 3, FLOOR - p.h, p.x2 - p.x1 + 6, 6, 2)];
    case 'wall': return [rect(c.wood, p.x, 0, 300 - p.x, FLOOR, 0), rect(c.woodDark, p.x, 0, 4, FLOOR, 0)];
    case 'door': return [rect(c.woodDark, p.x, 0, 9, FLOOR, 1)];
    case 'pad': return [rect(c.woodDark, p.x, p.y, p.w, p.h, 5)];
    case 'frame': return [rect(c.metal, p.x - 4, p.top, 8, FLOOR - p.top, 2), { t: 'circle', a: { fill: c.plate, cx: p.x, cy: p.top + 6, r: 6 } }];
    default: return [];
  }
}

const wri = (g: Geo, h: Hand) => {
  'worklet';
  return h === 'N' ? g.wriN : g.wriF;
};

function held(p: Prop, c: Colors): El[] {
  switch (p.k) {
    case 'db': {
      const h = p.at;
      if (p.o === 'end') return [dot(c.plate, 7.5, (g) => { 'worklet'; return wri(g, h); }), dot(c.metal, 2.6, (g) => { 'worklet'; return wri(g, h); })];
      const dx = p.o === 'h' ? 9 : 0, dy = p.o === 'v' ? 9 : 0;
      return [
        seg(c.metal, 3, (g) => { 'worklet'; const w = wri(g, h); return [[w[0] - dx, w[1] - dy], [w[0] + dx, w[1] + dy]]; }),
        seg(c.plate, 7, (g) => { 'worklet'; const w = wri(g, h); return [[w[0] - dx - dy * 0.6, w[1] - dy - dx * 0.6], [w[0] - dx + dy * 0.6, w[1] - dy + dx * 0.6]]; }),
        seg(c.plate, 7, (g) => { 'worklet'; const w = wri(g, h); return [[w[0] + dx - dy * 0.6, w[1] + dy - dx * 0.6], [w[0] + dx + dy * 0.6, w[1] + dy + dx * 0.6]]; }),
      ];
    }
    case 'band': {
      const from = p.from, to = p.to;
      return [seg(c.band, 2.6, (g) => { 'worklet'; return [typeof from === 'string' ? wri(g, from) : from, wri(g, to)]; })];
    }
    case 'cable': {
      const from = p.from, to = p.to;
      if (to === 'NF') return [seg(c.metal, 1.6, (g) => { 'worklet'; return [from, [(g.wriN[0] + g.wriF[0]) / 2, (g.wriN[1] + g.wriF[1]) / 2]]; })];
      return [seg(c.metal, 1.6, (g) => { 'worklet'; return [from, wri(g, to)]; })];
    }
    case 'bar':
      if (p.o === 'end') {
        const mid = (g: Geo): P => { 'worklet'; return [(g.wriN[0] + g.wriF[0]) / 2, (g.wriN[1] + g.wriF[1]) / 2]; };
        return p.plates ? [dot(c.plate, 17, mid), dot(c.metal, 3.5, mid)] : [dot(c.metal, 3.5, mid)];
      }
      return [seg(c.metal, 4, (g) => { 'worklet'; return [[g.wriN[0] - 14, (g.wriN[1] + g.wriF[1]) / 2], [g.wriF[0] + 14, (g.wriN[1] + g.wriF[1]) / 2]]; })];
    default: return [];
  }
}

/** The whole drawing, back to front. `room` adds the lamp, glow and mat (off for small thumbnails). */
export function build(m: Move, c: Colors, room = true): El[] {
  const props = m.props ?? [];
  const front = m.a.v === 'f';
  const out: El[] = [];
  if (room) {
    out.push({ t: 'circle', a: { fill: c.glow, cx: 236, cy: 70, r: 46 } });
    out.push(rect(c.metal, 149, 0, 2, 22, 0));
    out.push({ t: 'path', a: { fill: c.mat, d: 'M128 36a22 15 0 0 1 44 0z' } });
    out.push({ t: 'path', a: { fill: c.mat, d: `M34 ${FLOOR + 9}L46 ${FLOOR - 1}H254L266 ${FLOOR + 9}Z` } });
  }
  props.forEach((p) => out.push(...furniture(p, c)));
  const heldEls = props.flatMap((p) => held(p, c));
  // Far arm and leg first (darker), then torso and head, then the near leg and arm.
  const legW = 16, shinW = 13, upW = 10, foreW = 8.5;
  const leg = (far: boolean): El[] => {
    const col = far ? c.legsFar : c.legs, sk = far ? c.skinFar : c.skin;
    return [
      seg(sk, 7, (g) => { 'worklet'; return far ? [g.ankF, g.toeF] : [g.ankN, g.toeN]; }),
      seg(col, shinW, (g) => { 'worklet'; return far ? [g.kneeF, g.ankF] : [g.kneeN, g.ankN]; }),
      seg(col, legW, (g) => { 'worklet'; return far ? [g.hipF, g.kneeF] : [g.hipN, g.kneeN]; }),
    ];
  };
  const arm = (far: boolean): El[] => {
    const sk = far ? c.skinFar : c.skin;
    return [
      seg(sk, foreW, (g) => { 'worklet'; return far ? [g.elbF, g.wriF] : [g.elbN, g.wriN]; }),
      seg(sk, upW, (g) => { 'worklet'; return far ? [g.shF, g.elbF] : [g.shN, g.elbN]; }),
      dot(sk, 4.6, (g) => { 'worklet'; return far ? g.wriF : g.wriN; }),
    ];
  };
  const torso: El[] = front ? [
    seg(c.skin, 9, (g) => { 'worklet'; return [g.sh, g.head]; }),
    seg(c.skin, 22, (g) => { 'worklet'; return [g.hip, [g.hip[0] + g.u[0] * 30, g.hip[1] + g.u[1] * 30]]; }),
    seg(c.legs, 24, (g) => { 'worklet'; return [g.hipN, g.hipF]; }),
    seg(c.top, 26, (g) => { 'worklet'; return [[g.hip[0] + g.u[0] * 22, g.hip[1] + g.u[1] * 22], [g.sh[0] - g.u[0] * 9, g.sh[1] - g.u[1] * 9]]; }),
    seg(c.top, 9, (g) => { 'worklet'; return [g.shN, g.shF]; }),
  ] : [
    seg(c.skin, 9, (g) => { 'worklet'; return [g.sh, g.head]; }),
    seg(c.skin, 22, (g) => { 'worklet'; return [g.hip, [g.hip[0] + g.u[0] * 30, g.hip[1] + g.u[1] * 30]]; }),
    dot(c.legs, 11, (g) => { 'worklet'; return g.hip; }),
    seg(c.top, 24, (g) => { 'worklet'; return [[g.hip[0] + g.u[0] * 22, g.hip[1] + g.u[1] * 22], [g.sh[0] - g.u[0] * 8, g.sh[1] - g.u[1] * 8]]; }),
  ];
  // Hair: a cap on the back of the head and a ponytail (front view: on top).
  const head: El[] = [
    dot(c.skin, 12, (g) => { 'worklet'; return g.head; }),
    dot(c.hair, 11.6, (g) => {
      'worklet';
      const fx = -g.u[1], fy = g.u[0];
      return g.v ? [g.head[0] + g.u[0] * 3, g.head[1] + g.u[1] * 3] : [g.head[0] - fx * 3.6 + g.u[0] * 1.6, g.head[1] - fy * 3.6 + g.u[1] * 1.6];
    }),
    dot(c.hair, 5.4, (g) => {
      'worklet';
      const fx = -g.u[1], fy = g.u[0];
      return g.v ? [g.head[0] + g.u[0] * 13, g.head[1] + g.u[1] * 13] : [g.head[0] - fx * 13 + g.u[0] * 3, g.head[1] - fy * 13 + g.u[1] * 3];
    }),
  ];
  if (front) out.push(...leg(false), ...leg(true), ...torso, ...head, ...arm(false), ...arm(true), ...heldEls);
  else out.push(...arm(true), ...leg(true), ...torso, ...head, ...leg(false), ...arm(false), ...heldEls);
  return out;
}

const hsl = (hex: string): [number, number, number] => {
  const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
};
const hex = (h: number, s: number, l: number) => {
  const k = (n: number) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n: number) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, '0');
  return `#${f(0)}${f(8)}${f(4)}`;
};

/** The figure's colours from the app's: the accent's hue for the clothes and the room, at fixed
 * lightness, so a near-black or near-white accent (Landscape, Graphite) still draws a figure. */
export function colorsFrom(fill: string, _ink: string, surface: string, dark: boolean): Colors {
  const [h, s0] = hsl(fill.slice(0, 7)), s = s0 < 0.08 ? 0 : Math.min(0.7, Math.max(0.32, s0));
  // The room takes the surface's hue at night (Landscape's navy), the accent's by day.
  const [sh, ss] = hsl(surface.slice(0, 7)), rh = dark && ss > 0.08 ? sh : h, rs = dark && ss > 0.08 ? Math.min(0.45, ss) : Math.min(0.3, s);
  return {
    bg: hex(rh, rs, dark ? 0.15 : 0.93), glow: hex(rh, rs, dark ? 0.2 : 0.97), mat: hex(rh, rs, dark ? 0.27 : 0.8),
    top: hex(h, s, dark ? 0.62 : 0.55), topFar: hex(h, s, dark ? 0.52 : 0.46),
    legs: hex(h, s * 0.7, dark ? 0.42 : 0.32), legsFar: hex(h, s * 0.7, dark ? 0.34 : 0.25),
    skin: '#B9835A', skinFar: '#9C6A44', hair: '#2A2420', band: '#E0607E',
    metal: dark ? '#8C9096' : '#5E6369', plate: dark ? '#C9CDD2' : '#33373C',
    wood: hex(rh, rs, dark ? 0.32 : 0.76), woodDark: hex(rh, rs, dark ? 0.24 : 0.64),
  };
}
