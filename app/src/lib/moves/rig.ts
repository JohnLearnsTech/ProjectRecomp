// The figure behind the exercise drawings: a flat, rounded person in a 300 × 200 scene, floor at
// y = 178. A pose says only where the hips, feet and hands are and which way the torso points;
// knees and elbows are worked out (two-bone IK), so a planted foot stays planted and a hand stays
// on its bar while the body moves. Two poses, start and end, make a movement.
//
// Every function here is a worklet: Reanimated runs them on the UI thread, once per frame, and
// the same code draws the still thumbnails and the preview script.

export type P = [number, number];
export type View = 's' | 'f';
export type Pose = {
  /** 's': side on, facing right (default). 'f': facing the viewer. */
  v?: View;
  hip: P;
  /** The torso points from the hips toward this point (default straight up). */
  to?: P;
  /** Head tilt in degrees, + nods forward. */
  nod?: number;
  /** Ankles and wrists. Side view: N is the near limb, F the far one. Front view: N is on screen left. */
  fN: P; fF: P; hN: P; hF: P;
  /** Bend directions (+1 / -1) for knees and elbows. */
  kN?: number; kF?: number; eN?: number; eF?: number;
  /** Foot angle in degrees (0 flat, + toes up). Side view only. */
  tN?: number; tF?: number;
  /** Arm length seen, 0-1: under 1 when an arm points at the viewer. */
  aN?: number; aF?: number;
};

export const L = { thigh: 42, shin: 40, torso: 50, neck: 8, head: 12, upper: 30, fore: 28, foot: 15 };
const HALF_HIP = 9, HALF_SH = 16;

export type Geo = {
  v: number; // 0 side, 1 front
  hip: P; sh: P; u: P; head: P;
  hipN: P; hipF: P; shN: P; shF: P;
  kneeN: P; kneeF: P; ankN: P; ankF: P; toeN: P; toeF: P;
  elbN: P; elbF: P; wriN: P; wriF: P;
};

function ik(a: P, t: P, l1: number, l2: number, bend: number): [P, P] {
  'worklet';
  let dx = t[0] - a[0], dy = t[1] - a[1];
  const d0 = Math.sqrt(dx * dx + dy * dy) || 0.001;
  dx /= d0; dy /= d0;
  const d = Math.min(l1 + l2 - 0.01, Math.max(Math.abs(l1 - l2) + 0.01, d0));
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  // +1 bends to the right of the line from root to target (knees forward when standing).
  const j: P = [a[0] + dx * along + -dy * h * -bend, a[1] + dy * along + dx * h * -bend];
  return [j, [a[0] + dx * d, a[1] + dy * d]];
}

export function solve(p: Pose): Geo {
  'worklet';
  const front = p.v === 'f';
  let ux = 0, uy = -1;
  if (p.to) { ux = p.to[0] - p.hip[0]; uy = p.to[1] - p.hip[1]; const n = Math.sqrt(ux * ux + uy * uy) || 1; ux /= n; uy /= n; }
  const u: P = [ux, uy];
  const sh: P = [p.hip[0] + ux * L.torso, p.hip[1] + uy * L.torso];
  const nod = ((p.nod ?? 0) * Math.PI) / 180, c = Math.cos(nod), s = Math.sin(nod);
  // The face looks along u turned a quarter clockwise (right, when upright).
  const hx = ux * c - uy * s, hy = uy * c + ux * s;
  const head: P = [sh[0] + hx * (L.neck + L.head), sh[1] + hy * (L.neck + L.head)];
  // Across the body (front view): screen left is N.
  const ax = -uy, ay = ux;
  const hipN: P = front ? [p.hip[0] - ax * HALF_HIP, p.hip[1] - ay * HALF_HIP] : p.hip;
  const hipF: P = front ? [p.hip[0] + ax * HALF_HIP, p.hip[1] + ay * HALF_HIP] : p.hip;
  const sDrop = 6; // arms hang from just below the top of the torso
  const shBase: P = [sh[0] - ux * sDrop, sh[1] - uy * sDrop];
  const shN: P = front ? [shBase[0] - ax * HALF_SH, shBase[1] - ay * HALF_SH] : shBase;
  const shF: P = front ? [shBase[0] + ax * HALF_SH, shBase[1] + ay * HALF_SH] : shBase;
  const [kneeN, ankN] = ik(hipN, p.fN, L.thigh, L.shin, p.kN ?? (front ? -1 : 1));
  const [kneeF, ankF] = ik(hipF, p.fF, L.thigh, L.shin, p.kF ?? (front ? 1 : 1));
  const aN = p.aN ?? 1, aF = p.aF ?? 1;
  const [elbN, wriN] = ik(shN, p.hN, L.upper * aN, L.fore * aN, p.eN ?? -1);
  const [elbF, wriF] = ik(shF, p.hF, L.upper * aF, L.fore * aF, p.eF ?? (front ? 1 : -1));
  const toe = (a: P, deg: number | undefined, side: number): P => {
    if (front) return [a[0] + side * 5, a[1] + 4];
    const r = ((deg ?? 0) * Math.PI) / 180;
    return [a[0] + Math.cos(r) * L.foot, a[1] - Math.sin(r) * L.foot];
  };
  return {
    v: front ? 1 : 0, hip: p.hip, sh, u, head, hipN, hipF, shN, shF,
    kneeN, kneeF, ankN, ankF, toeN: toe(ankN, p.tN, -1), toeF: toe(ankF, p.tF, 1),
    elbN, elbF, wriN, wriF,
  };
}

const mixP = (a: P, b: P, t: number): P => {
  'worklet';
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
};
const mixN = (a: number | undefined, b: number | undefined, t: number) => {
  'worklet';
  return a == null && b == null ? undefined : (a ?? 0) + ((b ?? 0) - (a ?? 0)) * t;
};

/** The pose t of the way from a to b (bend directions and view come from a). */
export function between(a: Pose, b: Pose, t: number): Pose {
  'worklet';
  return {
    v: a.v, hip: mixP(a.hip, b.hip, t),
    to: a.to || b.to ? mixP(a.to ?? [a.hip[0], a.hip[1] - 50], b.to ?? [b.hip[0], b.hip[1] - 50], t) : undefined,
    nod: mixN(a.nod, b.nod, t),
    fN: mixP(a.fN, b.fN, t), fF: mixP(a.fF, b.fF, t), hN: mixP(a.hN, b.hN, t), hF: mixP(a.hF, b.hF, t),
    kN: a.kN, kF: a.kF, eN: a.eN, eF: a.eF, tN: mixN(a.tN, b.tN, t), tF: mixN(a.tF, b.tF, t),
    aN: mixN(a.aN ?? 1, b.aN ?? 1, t), aF: mixN(a.aF ?? 1, b.aF ?? 1, t),
  };
}

/** Time through one repetition (0-1) to how far into the movement the body is: rest at the start,
 * ease to the end, hold there, ease back. A stretch holds its end longer. */
export function phase(x: number, hold: number): number {
  'worklet';
  const rest = 0.12, move = (1 - rest - hold) / 2;
  const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  if (x < rest) return 0;
  if (x < rest + move) return ease((x - rest) / move);
  if (x < rest + move + hold) return 1;
  return 1 - ease((x - rest - move - hold) / move);
}
