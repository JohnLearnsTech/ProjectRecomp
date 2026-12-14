// The drawn movements, by the exercise names the app uses. Coordinates are in the 300 × 200 scene
// (floor at 178, ankles at 171 when standing; a standing figure's hips are at y 89). Poses are
// built from joint angles (see the helpers) so each one's form numbers are set on purpose, and
// src/lib/moves/form.ts checks every drawing against the rules in FORM.md.
import { L, solve, type P, type Pose } from './rig';
import type { Move, Prop } from './scene';

const ANK = 171;
const rad = (d: number) => (d * Math.PI) / 180;
/** The point l along direction a from p (a: 0 down, 90 ahead/right, 180 up). */
const at = (p: P, a: number, l: number): P => [p[0] + Math.sin(rad(a)) * l, p[1] + Math.cos(rad(a)) * l];
/** Hips over a planted ankle, shin tilted s° forward, knee at inside angle k. */
const hipOver = (ank: P, s: number, k: number): P => at(at(ank, 180 - s, L.shin), 360 - s - k, L.thigh);
/** Where the arms hang from, for hips and a torso lean (side view). */
const armRoot = (hip: P, lean: number): P => at(hip, 180 - lean, L.torso - 6);
/** A point `up` the torso from the hips and `out` in front of it. */
const chest = (hip: P, lean: number, up: number, out: number): P => at(at(hip, 180 - lean, up), 90 - lean, out);
const r1 = (p: P): P => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10];
/** A straight body pivoting on its feet with hands planted at W (push-ups, planks): the torso angle
 * at which the shoulders are d from the hands. */
function plankAt(ank: P, W: P, d: number, root = 126) {
  let best = { lean: 0, err: 1e9 };
  for (let lean = 0; lean <= 90; lean += 0.05) {
    const sh = at(ank, 180 - lean, root), arm: P = [W[0] - sh[0], W[1] - sh[1]];
    // The arm reaches down and ahead of the shoulders, roughly square to the body.
    const u: P = [Math.sin(rad(lean)), -Math.cos(rad(lean))], cos = (arm[0] * u[0] + arm[1] * u[1]) / Math.hypot(arm[0], arm[1]);
    if (Math.abs(cos) > 0.5 || arm[1] < 0) continue;
    const err = Math.abs(Math.hypot(arm[0], arm[1]) - d);
    if (err < best.err) best = { lean, err };
  }
  return { lean: Math.round(best.lean * 10) / 10, hip: r1(at(ank, 180 - best.lean, 81.97)) };
}
/** A knee's spot for a pose, for placing things against it. */
const kneeOf = (p: Pose, s: 'N' | 'F') => (s === 'N' ? solve(p).kneeN : solve(p).kneeF);

// Furniture.
const chairFront = (y: number): Prop[] => [ // a chair seen from the front, seat top at y
  { k: 'slab', a: [120, y + 4], b: [180, y + 4], w: 8, c: 'wood' },
  { k: 'slab', a: [123, y + 8], b: [123, 178], w: 5 }, { k: 'slab', a: [177, y + 8], b: [177, 178], w: 5 },
];
const postFront = (x: number, top: number): Prop[] => [{ k: 'slab', a: [x, top], b: [x, 178], w: 6 }, { k: 'slab', a: [x - 8, top], b: [x + 8, top], w: 6, c: 'wood' }];

// ── Exercises ──

const sitStand: Move = (() => {
  const ank: P = [165, ANK], low = hipOver(ank, 10, 95);
  return {
    fam: 'sitstand',
    props: [{ k: 'chair', x: 147, back: -1, h: 49 }],
    a: { hip: [164, 89], lean: 0, fN: ank, fF: [161, ANK], hN: chest([164, 89], 0, 36, 12), hF: chest([164, 89], 0, 31, 12) },
    b: { hip: r1(low), lean: 40, fN: ank, fF: [161, ANK], hN: chest(low, 40, 36, 12), hF: chest(low, 40, 31, 12) },
    dur: 3.6,
  };
})();

const pushup: Move = (() => {
  const ank: P = [68, 165], W: P = [184, 89];
  const top = plankAt(ank, W, 57.7), bot = plankAt(ank, W, 40.3);
  // Legs by angle, straight along the body, so the line stays straight between the two ends.
  const base = { tN: -55, tF: -55, hN: W, hF: [181, 89] as P };
  const legs = (lean: number) => ({ legN: [-lean, 177] as [number, number], legF: [-lean, 177] as [number, number] });
  return {
    fam: 'pushup',
    props: [{ k: 'counter', x1: 180, x2: 250, h: 86 }],
    a: { ...base, ...legs(top.lean), hip: top.hip, lean: top.lean },
    b: { ...base, ...legs(bot.lean), hip: bot.hip, lean: bot.lean },
  };
})();

const rdl: Move = (() => {
  const top = hipOver([150, ANK], 5, 166), bot = hipOver([150, ANK], 2, 150);
  return {
    fam: 'rdl',
    props: [{ k: 'db', at: 'N', o: 'end' }],
    a: { hip: r1(top), lean: 0, fN: [152, ANK], fF: [148, ANK], armN: [8, 175], armF: [6, 175] },
    b: { hip: r1(bot), lean: 75, fN: [152, ANK], fF: [148, ANK], armN: [-15, 175], armF: [-17, 175] },
    dur: 4.2,
  };
})();

const seatedRow: Move = {
  fam: 'row',
  props: [{ k: 'chair', x: 134, back: -1, h: 40 }, { k: 'slab', a: [244, 74], b: [300, 74], w: 8, c: 'wood' }, { k: 'slab', a: [262, 78], b: [262, 178], w: 7 },
    { k: 'knob', at: [262, 88] }, { k: 'band', from: [262, 88], to: 'N' }, { k: 'band', from: [262, 88], to: 'F' }],
  a: { hip: [120, 130], lean: 0, fN: [163, ANK], fF: [159, ANK], armN: [84, 172], armF: [82, 172] },
  b: { hip: [120, 130], lean: 0, fN: [163, ANK], fF: [159, ANK], armN: [-30, 80], armF: [-32, 80] },
};

const pullApart: Move = {
  fam: 'pullapart',
  props: [{ k: 'band', from: 'N', to: 'F' }],
  a: { v: 'f', hip: [150, 89], fN: [140, ANK], fF: [160, ANK], armN: [80, 172], armF: [80, 172], aN: 0.25, aF: 0.25 },
  b: { v: 'f', hip: [150, 89], fN: [140, ANK], fF: [160, ANK], armN: [90, 172], armF: [90, 172] },
};

const pallof: Move = {
  fam: 'pallof',
  props: [{ k: 'slab', a: [118, 20], b: [118, 178], w: 6 }, { k: 'knob', at: [118, 58] }, { k: 'band', from: [118, 58], to: 'N' }],
  a: { hip: [150, 89], lean: 0, fN: [153, ANK], fF: [147, ANK], hN: [166, 60], hF: [164, 61] },
  b: { hip: [150, 89], lean: 0, fN: [153, ANK], fF: [147, ANK], hN: [206, 57], hF: [204, 58] },
};

const splitSquat: Move = {
  fam: 'lunge',
  props: [{ k: 'chair', x: 207, back: -1 }],
  a: { hip: [138, 100], lean: 3, fN: [178, ANK], fF: [97, 163], tF: -60, hN: [176, 83], armF: [6, 170] },
  b: { hip: [136.3, 126], lean: 3, fN: [178, ANK], fF: [97, 163], tF: -60, hN: [176, 83], armF: [6, 170] },
};

const bandPulldown: Move = {
  fam: 'pulldown',
  props: [{ k: 'chair', x: 154, back: -1, h: 40 }, { k: 'door', x: 232 }, { k: 'knob', at: [232, 8] }, { k: 'band', from: [232, 8], to: 'N' }, { k: 'band', from: [232, 8], to: 'F' }],
  a: { hip: [140, 130], to: [134, 80], fN: [184, ANK], fF: [180, ANK], hN: [150, 31], hF: [147, 32] },
  b: { hip: [140, 130], to: [127, 82], fN: [184, ANK], fF: [180, ANK], hN: [150, 77], hF: [147, 78] },
};

const seatedPress: Move = {
  fam: 'ohpress',
  props: [{ k: 'slab', a: [150, 72], b: [150, 128], w: 34 }, ...chairFront(130), { k: 'db', at: 'N', o: 'h' }, { k: 'db', at: 'F', o: 'h' }],
  a: { v: 'f', hip: [150, 126], fN: [134, ANK], fF: [166, ANK], lN: 0.3, lF: 0.3, armN: [80, 80], armF: [80, 80] },
  b: { v: 'f', hip: [150, 126], fN: [134, ANK], fF: [166, ANK], lN: 0.3, lF: 0.3, armN: [165, 165], armF: [165, 165] },
};

const stepUp: Move = (() => {
  const step: P = [195, 156], low = hipOver(step, 20, 105);
  return {
    fam: 'stepup',
    props: [{ k: 'chair', x: 220, back: -1 }, { k: 'box', x1: 172, x2: 232, h: 15 }],
    a: { hip: r1(low), lean: 12, fN: step, fF: [160, ANK], hN: [188, 83], armF: [10, 165] },
    b: { hip: [194, 74.5], lean: 2, fN: step, fF: [178, 151], hN: [188, 83], armF: [4, 170] },
  };
})();

const curl = (hammer: boolean): Move => ({
  fam: 'curl',
  props: [{ k: 'db', at: 'N', o: hammer ? 'h' : 'end' }, { k: 'db', at: 'F', o: hammer ? 'h' : 'end' }],
  a: { hip: [150, 89], lean: 0, fN: [153, ANK], fF: [147, ANK], armN: [3, 170], armF: [1, 170] },
  b: { hip: [150, 89], lean: 0, fN: [153, ANK], fF: [147, ANK], armN: [3, 45], armF: [1, 45] },
});

const pushdown: Move = {
  fam: 'pushdown',
  props: [{ k: 'door', x: 236 }, { k: 'knob', at: [234, 10] }, { k: 'band', from: [234, 10], to: 'N' }, { k: 'band', from: [234, 10], to: 'F' }],
  a: { hip: [150, 89], lean: 8, fN: [153, ANK], fF: [147, ANK], armN: [-4, 90], armF: [-6, 90] },
  b: { hip: [150, 89], lean: 8, fN: [153, ANK], fF: [147, ANK], armN: [-4, 172], armF: [-6, 172] },
};

const suitcase: Move = {
  fam: 'carry',
  props: [{ k: 'db', at: 'N', o: 'end' }],
  a: { v: 'f', hip: [150, 89], fN: [140, ANK], fF: [160, ANK], armN: [4, 175], armF: [8, 170] },
  b: { v: 'f', hip: [150, 89], fN: [140, ANK], fF: [160, ANK], armN: [4, 175], armF: [8, 170] },
  hold: 0.5,
};

const legCurl: Move = {
  fam: 'bandcurl',
  props: [{ k: 'chair', x: 222, back: -1 }, { k: 'knob', at: [205, 172] }, { k: 'band', from: [205, 172], to: 'ankN' }],
  a: { hip: [150, 89], lean: 3, legN: [2, 172], fF: [150, ANK], hN: [190, 83], hF: [187, 84] },
  b: { hip: [150, 89], lean: 3, legN: [2, 92], fF: [150, ANK], hN: [190, 83], hF: [187, 84] },
};

const abduction: Move = {
  fam: 'abduction',
  props: [...postFront(205, 92), { k: 'band', from: 'ankF', to: 'ankN' }],
  a: { v: 'f', hip: [150, 89], legN: [2, 178], fF: [160, ANK], armN: [10, 170], hF: [200, 92] },
  b: { v: 'f', hip: [150, 89], legN: [30, 178], fF: [160, ANK], armN: [10, 170], hF: [200, 92] },
};

const calfRaise: Move = (() => {
  const toe = 165, tB = -38, ankB: P = r1([toe - 15 * Math.cos(rad(tB)), ANK + 15 * Math.sin(rad(tB))]);
  return {
    fam: 'calf',
    props: [{ k: 'wall', x: 205 }],
    a: { hip: [150, 89.1], lean: 4, fN: [150, ANK], fF: [147, ANK], tN: 0, tF: 0, hN: [203, 62], hF: [203, 64] },
    b: { hip: [ankB[0], ankB[1] - 81.9], lean: 4, fN: ankB, fF: [ankB[0] - 3, ankB[1]], tN: tB, tF: tB, hN: [203, 62], hF: [203, 64] },
  };
})();

const pullThrough: Move = (() => {
  const top = hipOver([160, ANK], 4, 168), bot = hipOver([160, ANK], 6, 148);
  return {
    fam: 'pullthrough',
    props: [{ k: 'slab', a: [58, 140], b: [58, 178], w: 6 }, { k: 'knob', at: [58, 166] }, { k: 'band', from: [58, 166], to: 'N' }],
    a: { hip: r1(top), lean: 0, fN: [162, ANK], fF: [158, ANK], hN: chest(top, 0, -4, 12), hF: chest(top, 0, -4, 10) },
    b: { hip: r1(bot), lean: 70, fN: [162, ANK], fF: [158, ANK], armN: [-28, 172], armF: [-30, 172] },
    dur: 3.4,
  };
})();

const wallSit: Move = {
  fam: 'wallsit',
  props: [{ k: 'wall', x: 114, side: -1 }],
  a: { hip: [128, 131], lean: 0, fN: [170, ANK], fF: [167, ANK], hN: [158, 123], hF: [155, 123] },
  b: { hip: [128, 131], lean: 0, fN: [170, ANK], fF: [167, ANK], hN: [158, 123], hF: [155, 123] },
  hold: 0.5,
};

const chestPress: Move = (() => {
  const hip: P = [150, 93], root = armRoot(hip, 6);
  const p = (dx: number, dy: number): P => r1([root[0] + dx, root[1] + dy]);
  return {
    fam: 'press',
    props: [{ k: 'door', x: 62 }, { k: 'knob', at: [66, 60] }, { k: 'band', from: [66, 60], to: 'N' }, { k: 'band', from: [66, 60], to: 'F' }],
    a: { hip, lean: 6, fN: [170, ANK], fF: [135, ANK], hN: p(30, 22), hF: p(28, 23) },
    b: { hip, lean: 6, fN: [170, ANK], fF: [135, ANK], hN: p(54, 20), hF: p(52, 21) },
  };
})();

const oneArmRow: Move = {
  fam: 'hingerow', one: true,
  props: [{ k: 'counter', x1: 228, x2: 300, h: 75 }, { k: 'db', at: 'N', o: 'h' }],
  a: { hip: [138, 98], lean: 70, fN: [140, ANK], fF: [168, ANK], armN: [0, 172], hF: [232, 101] },
  b: { hip: [138, 98], lean: 70, fN: [140, ANK], fF: [168, ANK], armN: [-90, 90], hF: [232, 101] },
};

const lateral: Move = {
  fam: 'lateral',
  props: [{ k: 'db', at: 'N', o: 'end' }, { k: 'db', at: 'F', o: 'end' }],
  a: { v: 'f', hip: [150, 89], fN: [140, ANK], fF: [160, ANK], armN: [10, 165], armF: [10, 165] },
  b: { v: 'f', hip: [150, 89], fN: [140, ANK], fF: [160, ANK], armN: [85, 160], armF: [85, 160] },
};

const facePull: Move = {
  fam: 'facepullf',
  a: { v: 'f', hip: [150, 89], fN: [140, ANK], fF: [160, ANK], armN: [70, 172], armF: [70, 172], aN: 0.3, aF: 0.3 },
  b: { v: 'f', hip: [150, 89], fN: [140, ANK], fF: [160, ANK], armN: [86, 81], armF: [86, 81] },
};

const ohExt: Move = {
  fam: 'ohext',
  props: [{ k: 'chair', x: 154, back: -1, h: 40 }, { k: 'db', at: 'N', o: 'v' }],
  a: { hip: [140, 130], lean: 0, fN: [182, ANK], fF: [178, ANK], armN: [172, 55], armF: [170, 55] },
  b: { hip: [140, 130], lean: 0, fN: [182, ANK], fF: [178, ANK], armN: [172, 165], armF: [170, 165] },
};

// ── Stretches and mobility ──

const ankleRocks: Move = {
  fam: 'anklerock',
  props: [{ k: 'wall', x: 232 }],
  a: { hip: r1(hipOver([200, ANK], 8, 130)), lean: 10, fN: [200, ANK], fF: [150, ANK], hN: [229, 62], hF: [229, 64] },
  b: { hip: r1(hipOver([200, ANK], 20.5, 115)), lean: 10, fN: [200, ANK], fF: [150, ANK], hN: [229, 62], hF: [229, 64] },
  dur: 2.4,
};

const kneeCircles: Move = {
  fam: 'kneecircle',
  props: postFront(205, 92),
  a: { v: 'f', hip: [150, 89], legN: [15, 165], lN: 0.4, fF: [160, ANK], armN: [10, 170], hF: [200, 92] },
  b: { v: 'f', hip: [150, 89], legN: [80, 100], fF: [160, ANK], armN: [10, 170], hF: [200, 92] },
  dur: 3.2,
};

const wallSlides: Move = {
  fam: 'wallslide',
  a: { v: 'f', hip: [150, 89], fN: [140, ANK], fF: [160, ANK], armN: [90, 90], armF: [90, 90] },
  b: { v: 'f', hip: [150, 89], fN: [140, ANK], fF: [160, ANK], armN: [165, 160], armF: [165, 160] },
  dur: 3.4,
};

const rotations: Move = {
  fam: 'rotation',
  a: { v: 'f', hip: [150, 89], fN: [140, ANK], fF: [160, ANK], sw: 0.6, hN: [149, 63], hF: [129, 61] },
  b: { v: 'f', hip: [150, 89], fN: [140, ANK], fF: [160, ANK], sw: 0.6, hN: [171, 63], hF: [151, 61] },
  hold: 0.08, dur: 3.2,
};

const doorway: Move = {
  fam: 'chest',
  props: [{ k: 'slab', a: [121, 0], b: [121, 178], w: 9 }],
  a: { hip: [150, 94], lean: 0, fN: [175, ANK], fF: [140, ANK], armN: [-90, 270], aN: 0.8, armF: [6, 170] },
  b: { hip: [153, 95.5], lean: 4, fN: [175, ANK], fF: [140, ANK], armN: [-90, 270], aN: 0.94, armF: [6, 170] },
  hold: 0.4, dur: 4,
};

const hipFlexor: Move = {
  fam: 'hipflexor',
  props: [{ k: 'counter', x1: 230, x2: 300, h: 86 }],
  a: { hip: r1(hipOver([200, ANK], 18, 118)), lean: 0, fN: [200, ANK], fF: [132, 165], tF: -55, hN: [232, 88], hF: [232, 89] },
  b: { hip: r1(hipOver([200, ANK], 25, 110)), lean: 0, fN: [200, ANK], fF: [132, 165], tF: -55, hN: [232, 88], hF: [232, 89] },
  hold: 0.4, dur: 4,
};

const figure4: Move = (() => {
  const hip: P = [140, 130], fF: P = [182, ANK];
  const k = kneeOf({ hip, fF, fN: fF, lean: 0 }, 'F');
  const cross = { fN: r1([k[0], k[1] - 9]), lN: 0.75, cN: 0.45, fF };
  return {
    fam: 'figure4',
    props: [{ k: 'chair', x: 154, back: -1, h: 40 }],
    a: { hip, lean: 0, ...cross, hN: [172, 118], hF: [168, 121] },
    b: { hip, lean: 25, ...cross, hN: [172, 118], hF: [168, 121] },
    hold: 0.4, dur: 4,
  };
})();

const hamstring: Move = {
  fam: 'hamstring',
  props: [{ k: 'box', x1: 185, x2: 228, h: 14 }],
  a: { hip: [148, 90], lean: 0, fN: [195, 157], tN: 60, fF: [150, ANK], hN: [156, 100], hF: [153, 101] },
  b: { hip: [142.5, 94.5], lean: 35, fN: [195, 157], tN: 60, fF: [150, ANK], hN: [158, 111.6], hF: [155, 112] },
  hold: 0.4, dur: 4,
};

const calfStretch: Move = {
  fam: 'calfstretch',
  props: [{ k: 'wall', x: 232 }],
  a: { hip: r1(at([110, ANK], 150, 81.9)), lean: 30, fN: [190, ANK], fF: [110, ANK], tF: 0, hN: [229, 72], hF: [229, 74] },
  b: { hip: r1(at([110, ANK], 144, 81.9)), lean: 36, fN: [190, ANK], fF: [110, ANK], tF: 0, hN: [229, 72], hF: [229, 74] },
  hold: 0.4, dur: 4,
};

const latStretch: Move = {
  fam: 'latstretch',
  props: [{ k: 'counter', x1: 212, x2: 300, h: 83 }],
  a: { hip: r1(hipOver([130, ANK], 2, 170)), lean: 75, fN: [130, ANK], fF: [127, ANK], hN: [217.4, 92.2], hF: [215, 92.2] },
  b: { hip: r1(hipOver([130, ANK], 3, 155)), lean: 90, fN: [130, ANK], fF: [127, ANK], hN: [217.4, 92.2], hF: [215, 92.2] },
  hold: 0.4, dur: 4,
};

const neck: Move = {
  fam: 'neck',
  props: chairFront(130),
  a: { v: 'f', hip: [150, 126], fN: [134, ANK], fF: [166, ANK], lN: 0.3, lF: 0.3, hN: [126, 134], hF: [162, 128], tilt: 0 },
  b: { v: 'f', hip: [150, 126], fN: [134, ANK], fF: [166, ANK], lN: 0.3, lF: 0.3, hN: [126, 134], hF: [162, 128], tilt: 25 },
  hold: 0.4, dur: 4,
};

export const MOVES: Record<string, Move> = {
  'Chair sit-to-stand (DBs at chest when easy)': sitStand,
  'Band seated row, anchored at chest height': seatedRow,
  'Incline push-up, hands on a kitchen counter': pushup,
  'DB Romanian deadlift, 3 s lowering': rdl,
  'Band pull-apart': pullApart,
  'Standing Pallof press, band at chest height': pallof,
  'Split squat, hand on chair': splitSquat,
  'Band lat pulldown, high door anchor': bandPulldown,
  'Seated DB shoulder press': seatedPress,
  'Low-step step-up, hand on a chair': stepUp,
  'DB hammer curl': curl(true),
  'Band triceps pushdown': pushdown,
  'Suitcase hold, one DB at your side': suitcase,
  'Standing band leg curl, ankle anchored low': legCurl,
  'Standing band hip abduction, hand on a chair': abduction,
  'Standing calf raise, hands on a wall': calfRaise,
  'Band pull-through, low anchor behind you': pullThrough,
  'Wall sit, back flat on the wall': wallSit,
  'Band chest press, anchored behind at chest height': chestPress,
  'One-arm DB row, hand on a table': oneArmRow,
  'DB lateral raise': lateral,
  'Band face pull, anchored at face height': facePull,
  'DB curl': curl(false),
  'Seated DB overhead triceps extension': ohExt,
  'Wall ankle rocks': ankleRocks,
  'Standing knee circles, hand on a chair': kneeCircles,
  'Wall slides, back and arms against the wall': wallSlides,
  'Standing torso rotations, arms crossed': rotations,
  'Slow chair sit-to-stand': sitStand,
  'Doorway chest stretch, forearm on the frame': doorway,
  'Standing hip flexor, hands on a counter, tailbone tucked': hipFlexor,
  'Seated figure-4 glute stretch on a chair': figure4,
  'Standing hamstring, heel on a low step, hinge at the hips': hamstring,
  'Wall calf stretch, back leg straight, heel down': calfStretch,
  'Lat stretch, hands on the counter edge, chest sinking': latStretch,
  'Seated neck side-bend': neck,
};

export function moveFor(name: string): Move | null {
  return MOVES[name] ?? null;
}
