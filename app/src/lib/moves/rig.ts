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
  /** Or: torso angle from upright in degrees, + leaning forward. Moves in an arc, unlike `to`. */
  lean?: number;
  /** Head tilt in degrees, + nods forward. */
  nod?: number;
  /** Ankles and wrists. Side view: N is the near limb, F the far one. Front view: N is on screen left. */
  fN?: P; fF?: P; hN?: P; hF?: P;
  /** Or, instead of a hand or foot spot: joint angles, which move in true arcs. Arms: [upper arm,
   * elbow]; legs: [thigh, knee]. Limb angles count from straight down: side view toward the front
   * (90 points ahead, 180 straight up), front view out to that side. Elbow and knee are the inside
   * angle (180 straight). An elbow bends the forearm on round the same way (forward, or up); a
   * knee folds the shin back. */
  armN?: [number, number]; armF?: [number, number]; legN?: [number, number]; legF?: [number, number];
  /** Bend directions (+1 / -1) for knees and elbows. */
  kN?: number; kF?: number; eN?: number; eF?: number;
  /** Foot angle in degrees (0 flat, + toes up). Side view only. */
  tN?: number; tF?: number;
  /** Arm length seen, 0-1: under 1 when an arm points at the viewer. */
  aN?: number; aF?: number;
  /** Upper arm length seen, 0-1, on its own: an upper arm out to the side in side view (doorway stretch). */
  uN?: number; uF?: number;
  /** Front view: torso length seen (a forward lean shortens it), shoulder width seen (a twist
   * narrows it) and head tilt to the side in degrees. */
  tl?: number; sw?: number; tilt?: number;
  /** Thigh and shin length seen, 0-1: under 1 when that part points at the viewer (a knee lifted
   * toward the viewer in front view, a crossed shin in side view). */
  lN?: number; lF?: number; cN?: number; cF?: number;
};

export const L = { thigh: 42, shin: 40, torso: 50, neck: 8, head: 12, upper: 30, fore: 28, foot: 15 };
const HALF_HIP = 10, HALF_SH = 19;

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
  if (p.lean != null) { const r = (p.lean * Math.PI) / 180; ux = Math.sin(r); uy = -Math.cos(r); } else if (p.to) { ux = p.to[0] - p.hip[0]; uy = p.to[1] - p.hip[1]; const n = Math.sqrt(ux * ux + uy * uy) || 1; ux /= n; uy /= n; }
  const u: P = [ux, uy];
  const tLen = L.torso * (front ? p.tl ?? 1 : 1);
  const sh: P = [p.hip[0] + ux * tLen, p.hip[1] + uy * tLen];
  const nod = (((front ? p.tilt : p.nod) ?? 0) * Math.PI) / 180, c = Math.cos(nod), s = Math.sin(nod);
  // The face looks along u turned a quarter clockwise (right, when upright).
  const hx = ux * c - uy * s, hy = uy * c + ux * s;
  const head: P = [sh[0] + hx * (L.neck + L.head), sh[1] + hy * (L.neck + L.head)];
  // Across the body (front view): screen left is N.
  const ax = -uy, ay = ux;
  const hipN: P = front ? [p.hip[0] - ax * HALF_HIP, p.hip[1] - ay * HALF_HIP] : p.hip;
  const hipF: P = front ? [p.hip[0] + ax * HALF_HIP, p.hip[1] + ay * HALF_HIP] : p.hip;
  const sDrop = 6; // arms hang from just below the top of the torso
  const shBase: P = [sh[0] - ux * sDrop, sh[1] - uy * sDrop];
  const hs = HALF_SH * (p.sw ?? 1);
  const shN: P = front ? [shBase[0] - ax * hs, shBase[1] - ay * hs] : shBase;
  const shF: P = front ? [shBase[0] + ax * hs, shBase[1] + ay * hs] : shBase;
  // Joint-angle limbs: dir(a) is down at 0, ahead (side view) or outward (front view, side s) at 90.
  const dir = (a: number, s: number): P => { const r = (a * Math.PI) / 180; return [Math.sin(r) * s, Math.cos(r)]; };
  const fk = (root: P, q: [number, number], l1: number, l2: number, s: number, legs: boolean): [P, P] => {
    const d1 = dir(q[0], s), j: P = [root[0] + d1[0] * l1, root[1] + d1[1] * l1];
    const d2 = dir(q[0] + (legs ? -1 : 1) * (180 - q[1]), s);
    return [j, [j[0] + d2[0] * l2, j[1] + d2[1] * l2]];
  };
  const limb = (root: P, t: P | undefined, q: [number, number] | undefined, l1: number, l2: number, bend: number, s: number, legs: boolean) =>
    q ? fk(root, q, l1, l2, s, legs) : ik(root, t ?? root, l1, l2, bend);
  const sN = front ? -1 : 1;
  const [kneeN, ankN] = limb(hipN, p.fN, p.legN, L.thigh * (p.lN ?? 1), L.shin * (p.cN ?? 1), p.kN ?? (front ? -1 : 1), sN, true);
  const [kneeF, ankF] = limb(hipF, p.fF, p.legF, L.thigh * (p.lF ?? 1), L.shin * (p.cF ?? 1), p.kF ?? 1, 1, true);
  const aN = p.aN ?? 1, aF = p.aF ?? 1;
  const [elbN, wriN] = limb(shN, p.hN, p.armN, L.upper * aN * (p.uN ?? 1), L.fore * aN, p.eN ?? -1, sN, false);
  const [elbF, wriF] = limb(shF, p.hF, p.armF, L.upper * aF * (p.uF ?? 1), L.fore * aF, p.eF ?? (front ? 1 : -1), 1, false);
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
const mixO = (a: P | undefined, b: P | undefined, t: number): P | undefined => {
  'worklet';
  return a && b ? mixP(a, b, t) : a ?? b;
};
const mixQ = (a: [number, number] | undefined, b: [number, number] | undefined, t: number): [number, number] | undefined => {
  'worklet';
  return a && b ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] : a ?? b;
};

/** The pose t of the way from a to b (bend directions and view come from a). */
export function between(a: Pose, b: Pose, t: number): Pose {
  'worklet';
  return {
    v: a.v, hip: mixP(a.hip, b.hip, t),
    to: a.to || b.to ? mixP(a.to ?? [a.hip[0], a.hip[1] - 50], b.to ?? [b.hip[0], b.hip[1] - 50], t) : undefined,
    lean: mixN(a.lean, b.lean, t), nod: mixN(a.nod, b.nod, t),
    fN: mixO(a.fN, b.fN, t), fF: mixO(a.fF, b.fF, t), hN: mixO(a.hN, b.hN, t), hF: mixO(a.hF, b.hF, t),
    armN: mixQ(a.armN, b.armN, t), armF: mixQ(a.armF, b.armF, t), legN: mixQ(a.legN, b.legN, t), legF: mixQ(a.legF, b.legF, t),
    kN: a.kN, kF: a.kF, eN: a.eN, eF: a.eF, tN: mixN(a.tN, b.tN, t), tF: mixN(a.tF, b.tF, t),
    aN: mixN(a.aN ?? 1, b.aN ?? 1, t), aF: mixN(a.aF ?? 1, b.aF ?? 1, t), uN: mixN(a.uN ?? 1, b.uN ?? 1, t), uF: mixN(a.uF ?? 1, b.uF ?? 1, t),
    tl: mixN(a.tl ?? 1, b.tl ?? 1, t), sw: mixN(a.sw ?? 1, b.sw ?? 1, t), tilt: mixN(a.tilt, b.tilt, t),
    lN: mixN(a.lN ?? 1, b.lN ?? 1, t), lF: mixN(a.lF ?? 1, b.lF ?? 1, t),
    cN: mixN(a.cN ?? 1, b.cN ?? 1, t), cF: mixN(a.cF ?? 1, b.cF ?? 1, t),
  };
}

/** The pose t of the way through a movement, passing through an optional middle pose. */
export function poseAt(a: Pose, b: Pose, mid: Pose | undefined, t: number): Pose {
  'worklet';
  if (!mid) return between(a, b, t);
  return t < 0.5 ? between(a, mid, t * 2) : between({ ...mid, v: a.v, kN: a.kN, kF: a.kF, eN: a.eN, eF: a.eF }, b, t * 2 - 1);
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
