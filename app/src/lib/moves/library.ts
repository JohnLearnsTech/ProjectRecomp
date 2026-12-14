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
  props: [{ k: 'wall', x: 240 }],
  a: { hip: r1(hipOver([200, ANK], 5, 140)), lean: 10, fN: [200, ANK], fF: [152, ANK], hN: [237, 50], hF: [237, 52] },
  b: { hip: r1(hipOver([200, ANK], 32, 112)), lean: 10, fN: [200, ANK], fF: [152, ANK], hN: [237, 50], hF: [237, 52] },
  dur: 2.6,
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
  a: { v: 'f', hip: [150, 89], fN: [140, ANK], fF: [160, ANK], sw: 0.85, hN: [152, 63], hF: [130, 61] },
  m: { v: 'f', hip: [150, 89], fN: [140, ANK], fF: [160, ANK], sw: 1, hN: [161, 63], hF: [139, 61] },
  b: { v: 'f', hip: [150, 89], fN: [140, ANK], fF: [160, ANK], sw: 0.85, hN: [170, 63], hF: [148, 61] },
  hold: 0.08, dur: 4,
};

const doorway: Move = {
  fam: 'chest',
  props: [{ k: 'slab', a: [121, 0], b: [121, 178], w: 9 }],
  a: { hip: [129, 94], lean: 0, fN: [156, ANK], fF: [112, ANK], armN: [-90, 270], uN: 0.17, armF: [6, 170] },
  b: { hip: [136, 95.5], lean: 4, fN: [156, ANK], fF: [112, ANK], armN: [-90, 270], uN: 0.5, armF: [6, 170] },
  hold: 0.4, dur: 4.5,
};

const hipFlexor: Move = {
  fam: 'hipflexor',
  props: [{ k: 'counter', x1: 212, x2: 300, h: 86 }],
  a: { hip: [170, 91], lean: 0, fN: [182, ANK], fF: [148, 165], tF: -55, hN: [213, 84], hF: [213, 85] },
  b: { hip: [179, 90], lean: 0, fN: [182, ANK], fF: [148, 165], tF: -55, hN: [213, 84], hF: [213, 85] },
  hold: 0.4, dur: 4.5,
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
  props: [{ k: 'wall', x: 190 }],
  a: { hip: r1(at([112, ANK], 171, 81.9)), lean: 9, fN: [137, ANK], fF: [112, ANK], tF: 0, hN: [188, 60], hF: [188, 62] },
  b: { hip: r1(at([112, ANK], 160, 81.9)), lean: 20, fN: [137, ANK], fF: [112, ANK], tF: 0, hN: [188, 60], hF: [188, 62] },
  hold: 0.4, dur: 4.5,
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
  b: { v: 'f', hip: [150, 126], fN: [134, ANK], fF: [166, ANK], lN: 0.3, lF: 0.3, hN: [126, 134], hF: [162, 128], tilt: 32 },
  hold: 0.4, dur: 4,
};

// ── Batch 2: gym machines and the alternates ──

const noProps = (m: Move, props: Prop[] = []): Move => ({ ...m, props });
const withProps = (m: Move, more: Prop[]): Move => ({ ...m, props: [...(m.props ?? []), ...more] });
const STAND = { hip: [150, 89] as P, lean: 0, fN: [153, ANK] as P, fF: [147, ANK] as P };
const STANDF = { v: 'f' as const, hip: [150, 89] as P, fN: [140, ANK] as P, fF: [160, ANK] as P };
const SEATF = { v: 'f' as const, hip: [150, 126] as P, fN: [134, ANK] as P, fF: [166, ANK] as P, lN: 0.3, lF: 0.3 };
const machineSeat = (x: number, y: number, w = 48): Prop[] => [{ k: 'pad', x, y, w, h: 9 }, { k: 'slab', a: [x + w / 2, y + 9], b: [x + w / 2, 178], w: 6, c: 'metal' }];

const splitFree: Move = { ...noProps(splitSquat), a: { ...splitSquat.a, hN: undefined, armN: [4, 170], armF: [6, 170] }, b: { ...splitSquat.b, hN: undefined, armN: [4, 170], armF: [6, 170] } };

const goblet: Move = {
  ...sitStand,
  props: [{ k: 'box', x1: 108, x2: 147, h: 49 }, { k: 'db', at: 'N', o: 'v' }],
};

const wallPush: Move = (() => {
  const ank: P = [112, 168], W: P = [203, 66];
  const top = plankAt(ank, W, 57.7), bot = plankAt(ank, W, 40.3);
  const legs = (lean: number) => ({ legN: [-lean, 177] as [number, number], legF: [-lean, 177] as [number, number] });
  const base = { tN: -25, tF: -25, hN: W, hF: [201, 67] as P };
  return {
    fam: 'pushup',
    props: [{ k: 'wall', x: 205 }],
    a: { ...base, ...legs(top.lean), hip: top.hip, lean: top.lean },
    b: { ...base, ...legs(bot.lean), hip: bot.hip, lean: bot.lean },
  };
})();

const benchPlank: Move = (() => {
  const ank: P = [72, 165], W: P = [196, 126];
  const t = plankAt(ank, W, 57.7);
  const p = { tN: -55, tF: -55, hN: W, hF: [193, 126] as P, legN: [-t.lean, 177] as [number, number], legF: [-t.lean, 177] as [number, number], hip: t.hip, lean: t.lean };
  return { fam: 'plank', props: [{ k: 'bench', x1: 182, x2: 270, h: 46 }], a: p, b: p, hold: 0.5, dur: 4 };
})();

const wallPlank: Move = (() => {
  const ank: P = [104, 168], lean = 20, hip = r1(at(ank, 180 - lean, 81.97));
  const sh = at(hip, 180 - lean, L.torso - 6), elb = at(sh, 75, L.upper);
  const p = { hip, lean, tN: -25, tF: -25, legN: [-lean, 177] as [number, number], legF: [-lean, 177] as [number, number], armN: [75, 90] as [number, number], armF: [73, 90] as [number, number] };
  return { fam: 'plank', props: [{ k: 'wall', x: Math.round(elb[0] + 6) }], a: p, b: p, hold: 0.5, dur: 4 };
})();

const stepCalf: Move = (() => {
  const toe = 165, S = 156, ank = (t: number): P => r1([toe - 15 * Math.cos(rad(t)), S + 15 * Math.sin(rad(t))]);
  const A = ank(24), B = ank(-36);
  const pose = (f: P, t: number) => ({ hip: [f[0], f[1] - 81.9] as P, lean: 4, fN: f, fF: [f[0] - 3, f[1]] as P, tN: t, tF: t, hN: [203, 52 + (f[1] - 156)] as P, hF: [203, 54 + (f[1] - 156)] as P });
  return { fam: 'calf', props: [{ k: 'wall', x: 205 }, { k: 'box', x1: 158, x2: 202, h: 15 }], a: pose(A, 24), b: pose(B, -36) };
})();

const oneLegCalf: Move = {
  ...calfRaise,
  a: { ...calfRaise.a, fF: undefined, tF: undefined, legF: [6, 95] },
  b: { ...calfRaise.b, fF: undefined, tF: undefined, legF: [6, 95] },
};

const bandCurl: Move = { ...curl(false), props: [{ k: 'band', from: 'ankN', to: 'N' }, { k: 'band', from: 'ankF', to: 'F' }] };
const cableCurl: Move = { ...curl(false), props: [{ k: 'frame', x: 222, top: 146 }, { k: 'cable', from: [222, 152], to: 'NF' }, { k: 'bar', o: 'end' }] };
const ropePushdown: Move = { ...pushdown, props: [{ k: 'frame', x: 240, top: 0 }, { k: 'cable', from: [240, 6], to: 'NF' }, { k: 'grip', at: 'NF' }] };
const cablePullThrough: Move = { ...pullThrough, props: [{ k: 'frame', x: 52, top: 150 }, { k: 'cable', from: [52, 156], to: 'NF' }, { k: 'grip', at: 'NF' }] };
const cableChestPress: Move = { ...chestPress, props: [{ k: 'frame', x: 60, top: 54 }, { k: 'cable', from: [60, 60], to: 'N' }, { k: 'cable', from: [60, 60], to: 'F' }, { k: 'grip', at: 'N' }] };

const standOhExt: Move = {
  fam: 'ohext',
  props: [{ k: 'db', at: 'N', o: 'v' }],
  a: { ...STAND, armN: [172, 55], armF: [170, 55] },
  b: { ...STAND, armN: [172, 165], armF: [170, 165] },
};

const cableOhExt: Move = (() => {
  const base = { hip: [160, 92] as P, lean: 20, fN: [178, ANK] as P, fF: [140, ANK] as P };
  return {
    fam: 'ohext',
    props: [{ k: 'frame', x: 92, top: 30 }, { k: 'cable', from: [92, 36], to: 'NF' }, { k: 'grip', at: 'NF' }],
    a: { ...base, armN: [160, 55], armF: [158, 55] },
    b: { ...base, armN: [160, 168], armF: [158, 168] },
  };
})();

const standPress: Move = {
  fam: 'ohpress',
  props: [{ k: 'db', at: 'N', o: 'h' }, { k: 'db', at: 'F', o: 'h' }],
  a: { ...STANDF, armN: [80, 80], armF: [80, 80] },
  b: { ...STANDF, armN: [165, 165], armF: [165, 165] },
};
const bandPress: Move = { ...standPress, props: [{ k: 'band', from: 'ankN', to: 'N' }, { k: 'band', from: 'ankF', to: 'F' }] };
const machinePress: Move = withProps(seatedPress, [{ k: 'grip', at: 'N' }, { k: 'grip', at: 'F' }]);
machinePress.props = machinePress.props!.filter((p) => p.k !== 'db');

const arnold: Move = {
  fam: 'arnold',
  props: seatedPress.props,
  a: { ...SEATF, armN: [-15, -15], armF: [-15, -15], aN: 0.6, aF: 0.6 },
  b: { ...SEATF, armN: [165, 165], armF: [165, 165] },
  dur: 3.4,
};

const crossCurl: Move = {
  fam: 'crosscurl', one: true,
  props: [{ k: 'db', at: 'N', o: 'v' }, { k: 'db', at: 'F', o: 'v' }],
  a: { ...STANDF, hN: [129, 102], hF: [171, 102] },
  m: { ...STANDF, hN: [141, 92], hF: [171, 102] },
  b: { ...STANDF, hN: [158, 71], hF: [171, 102] },
};

const kickback: Move = {
  fam: 'kickback', one: true,
  props: [{ k: 'chair', x: 205, back: 1, h: 49 }, { k: 'db', at: 'N', o: 'h' }],
  a: { hip: [138, 98], lean: 70, fN: [140, ANK], fF: [168, ANK], armN: [-70, 92], hF: [214, 126] },
  b: { hip: [138, 98], lean: 70, fN: [140, ANK], fF: [168, ANK], armN: [-70, 172], hF: [214, 126] },
};

const chairRow: Move = {
  ...oneArmRow,
  props: [{ k: 'chair', x: 205, back: 1, h: 49 }, { k: 'db', at: 'N', o: 'h' }],
  a: { ...oneArmRow.a, hF: [214, 126] },
  b: { ...oneArmRow.b, hF: [214, 126] },
};

const bandBentRow: Move = (() => {
  const hip = r1(hipOver([150, ANK], 3, 155)), base = { hip, lean: 45, fN: [152, ANK] as P, fF: [148, ANK] as P };
  return {
    fam: 'hingerow',
    props: [{ k: 'band', from: 'ankN', to: 'N' }, { k: 'band', from: 'ankF', to: 'F' }],
    a: { ...base, armN: [0, 172], armF: [-2, 172] },
    b: { ...base, armN: [-70, 105], armF: [-72, 105] },
  };
})();

const oneArmBandRow: Move = {
  fam: 'row', one: true,
  props: [{ k: 'slab', a: [262, 20], b: [262, 178], w: 7 }, { k: 'knob', at: [262, 62] }, { k: 'band', from: [262, 62], to: 'N' }],
  a: { hip: [150, 92], lean: 5, fN: [168, ANK], fF: [134, ANK], armN: [84, 172], armF: [4, 170] },
  b: { hip: [150, 92], lean: 5, fN: [168, ANK], fF: [134, ANK], armN: [-30, 80], armF: [4, 170] },
};

const cableRow: Move = {
  ...seatedRow,
  props: [{ k: 'bench', x1: 70, x2: 142, h: 40 }, { k: 'slab', a: [208, 128], b: [208, 176], w: 6, c: 'metal' }, { k: 'frame', x: 262, top: 92 }, { k: 'cable', from: [262, 98], to: 'NF' }, { k: 'grip', at: 'NF' }],
  a: { ...seatedRow.a, fN: [196, 150], fF: [192, 151], tN: 40, tF: 40 },
  b: { ...seatedRow.b, fN: [196, 150], fF: [192, 151], tN: 40, tF: 40 },
};

const machineRow: Move = {
  ...seatedRow,
  props: [...machineSeat(96, 130), { k: 'slab', a: [141, 92], b: [141, 122], w: 9 }, { k: 'slab', a: [141, 122], b: [141, 178], w: 5, c: 'metal' }, { k: 'grip', at: 'N' }, { k: 'grip', at: 'F' }],
};

const machineChest: Move = (() => {
  const hip: P = [120, 130], root = armRoot(hip, 0);
  const p = (dx: number, dy: number): P => r1([root[0] + dx, root[1] + dy]);
  const base = { hip, lean: 0, fN: [163, ANK] as P, fF: [159, ANK] as P };
  return {
    fam: 'press',
    props: [...machineSeat(94, 132), { k: 'slab', a: [101, 72], b: [101, 130], w: 10 }, { k: 'grip', at: 'N' }, { k: 'grip', at: 'F' }],
    a: { ...base, hN: p(30, 22), hF: p(28, 23) },
    b: { ...base, hN: p(54, 20), hF: p(52, 21) },
  };
})();

/** Lying back on a bench (head left), pressing dumbbells up from the chest. inc: bench angle. */
const benchPress = (inc: number): Move => {
  const lean = -90 + inc, tdir = 180 - lean; // the way the torso points
  const hip: P = inc ? [180, 124] : [188, 121];
  const sh = at(hip, tdir, L.torso);
  const pad: Prop[] = inc
    ? [{ k: 'slab', a: r1(at(at(hip, tdir + 90, 18), tdir, -6)), b: r1(at(at(hip, tdir + 90, 18), tdir, 58)), w: 10 }, { k: 'slab', a: [hip[0] - 6, hip[1] + 18], b: [hip[0] + 26, hip[1] + 18], w: 10 }, { k: 'slab', a: [hip[0] + 4, hip[1] + 22], b: [hip[0] + 4, 178], w: 6, c: 'metal' }]
    : [{ k: 'bench', x1: 100, x2: 216, h: 45 }];
  const base = { hip, lean, fN: [226, ANK] as P, fF: [222, ANK] as P };
  void sh;
  return {
    fam: 'press',
    props: [...pad, { k: 'db', at: 'N', o: 'h' }, { k: 'db', at: 'F', o: 'h' }],
    a: { ...base, armN: [(tdir + 165) % 360, 75], armF: [(tdir + 163) % 360, 75], aN: 0.75, aF: 0.75 },
    b: { ...base, armN: [(tdir + 268) % 360, 175], armF: [(tdir + 266) % 360, 175] },
  };
};

const chestRow: Move = {
  fam: 'chestrow',
  props: [{ k: 'slab', a: [150, 132], b: [196, 86], w: 11 }, { k: 'slab', a: [160, 132], b: [160, 178], w: 6, c: 'metal' }, { k: 'db', at: 'N', o: 'h' }, { k: 'db', at: 'F', o: 'h' }],
  a: { hip: [140, 104], lean: 45, fN: [104, ANK], fF: [100, ANK], armN: [0, 172], armF: [-2, 172] },
  b: { hip: [140, 104], lean: 45, fN: [104, ANK], fF: [100, ANK], armN: [-70, 110], armF: [-72, 110] },
};

const reversePec: Move = {
  fam: 'pullapart',
  props: [{ k: 'slab', a: [150, 70], b: [150, 128], w: 30 }, ...chairFront(130), { k: 'grip', at: 'N' }, { k: 'grip', at: 'F' }],
  a: { ...SEATF, armN: [80, 172], armF: [80, 172], aN: 0.25, aF: 0.25 },
  b: { ...SEATF, armN: [90, 172], armF: [90, 172] },
};

const revFly: Move = {
  fam: 'reardelt',
  props: [{ k: 'db', at: 'N', o: 'end' }, { k: 'db', at: 'F', o: 'end' }],
  a: { v: 'f', hip: [150, 95], fN: [140, ANK], fF: [160, ANK], tl: 0.7, armN: [5, 165], armF: [5, 165] },
  b: { v: 'f', hip: [150, 95], fN: [140, ANK], fF: [160, ANK], tl: 0.7, armN: [82, 160], armF: [82, 160] },
};

const wPull: Move = {
  fam: 'wpull',
  props: [{ k: 'band', from: 'N', to: 'F' }],
  a: { ...STANDF, armN: [70, 172], armF: [70, 172], aN: 0.3, aF: 0.3 },
  b: { ...STANDF, armN: [70, 70], armF: [70, 70] },
};

const straightArm: Move = (() => {
  const hip = r1(hipOver([150, ANK], 4, 165)), base = { hip, lean: 20, fN: [152, ANK] as P, fF: [148, ANK] as P };
  return {
    fam: 'straightarm',
    props: [{ k: 'door', x: 236 }, { k: 'knob', at: [236, 10] }, { k: 'band', from: [236, 10], to: 'N' }, { k: 'band', from: [236, 10], to: 'F' }],
    a: { ...base, armN: [120, 172], armF: [118, 172] },
    b: { ...base, armN: [6, 172], armF: [4, 172] },
  };
})();

const oneBandPulldown: Move = {
  ...bandPulldown, one: true,
  props: [{ k: 'chair', x: 154, back: -1, h: 40 }, { k: 'door', x: 232 }, { k: 'knob', at: [232, 8] }, { k: 'band', from: [232, 8], to: 'N' }],
  a: { ...bandPulldown.a, hF: [166, 124] },
  b: { ...bandPulldown.b, hF: [166, 124] },
};

const latPulldown = (one: boolean, close: boolean): Move => ({
  ...bandPulldown, one,
  props: [...machineSeat(108, 138), { k: 'roll', from: 'hip', to: 'kneeN', f: 0.8, side: -1, r: 7 }, { k: 'frame', x: 196, top: 0 }, { k: 'slab', a: [196, 4], b: [150, 4], w: 5, c: 'metal' },
    { k: 'cable', from: [150, 6], to: one ? 'N' : 'NF' }, close || one ? { k: 'grip', at: one ? 'N' : 'NF' } : { k: 'bar', o: 'end' }],
  a: { ...bandPulldown.a, ...(one ? { hF: [166, 124] as P } : {}) },
  b: { ...bandPulldown.b, ...(one ? { hF: [166, 124] as P } : {}) },
});

const assistedPullup: Move = (() => {
  const H: P = [168, 30], H2: P = [165, 31];
  const pose = (y: number) => ({ hip: [150, y] as P, lean: -8, legN: [2, 90] as [number, number], legF: [0, 90] as [number, number], hN: H, hF: H2, tN: -10, tF: -10 });
  return {
    fam: 'pulldown',
    props: [{ k: 'frame', x: 92, top: 10 }, { k: 'slab', a: [92, 22], b: [176, 22], w: 5, c: 'metal' }, { k: 'roll', from: 'kneeN', to: 'ankN', f: 0.35, side: 1, r: 8 }],
    a: pose(126), b: pose(76),
  };
})();

const towelRow = (door: boolean): Move => {
  const ank: P = [176, 168], H: P = [180, 66], pose = (lean: number) => ({
    hip: r1(at(ank, 180 - lean, 81.97)), lean, tN: 25, tF: 25,
    legN: [-lean, 177] as [number, number], legF: [-lean, 177] as [number, number], hN: H, hF: [178, 67] as P,
  });
  return door
    ? { fam: 'invrow', props: [{ k: 'slab', a: [188, 0], b: [188, 178], w: 9 }], a: pose(-25), b: pose(-9), hold: 0.55, dur: 5 }
    : { fam: 'invrow', props: [{ k: 'door', x: 204 }, { k: 'knob', at: [202, 84] }, { k: 'band', from: [202, 84], to: 'N' }, { k: 'band', from: [202, 84], to: 'F' }], a: pose(-25), b: pose(-9) };
};

const march: Move = {
  fam: 'march',
  a: { hip: [150, 89], lean: 2, legN: [0, 178], fF: [147, ANK], armN: [0, 170], armF: [0, 170] },
  b: { hip: [150, 89], lean: 2, legN: [90, 90], fF: [147, ANK], armN: [-35, 95], armF: [45, 95] },
  dur: 1.8,
};

const kneeElbow: Move = {
  fam: 'kneeelbow',
  a: { hip: [150, 89], lean: 0, legN: [0, 178], fF: [147, ANK], armN: [140, 30], armF: [138, 30] },
  b: { hip: [150, 89], lean: 25, legN: [85, 80], fF: [147, ANK], armN: [32, 30], armF: [140, 30] },
  dur: 2.2,
};

const chop = (cable: boolean): Move => ({
  fam: 'chop',
  props: cable ? [{ k: 'frame', x: 262, top: 0 }, { k: 'cable', from: [262, 6], to: 'NF' }, { k: 'grip', at: 'NF' }]
    : [{ k: 'slab', a: [262, 0], b: [262, 178], w: 7 }, { k: 'knob', at: [262, 8] }, { k: 'band', from: [262, 8], to: 'N' }],
  a: { ...STANDF, sw: 0.35, hN: [190, 15], hF: [193, 17], aF: 0.88 },
  m: { ...STANDF, sw: 0.35, hN: [152, 62], hF: [155, 62], aN: 0.45, aF: 0.45 },
  b: { ...STANDF, sw: 0.35, hN: [114, 93], hF: [120, 88] },
  dur: 3,
});

const halfKneel: Move = (() => {
  const hip: P = [150, 131], p = (dx: number, dy: number): P => [hip[0] + dx, hip[1] + dy];
  const base = { hip, lean: 0, legN: [90, 90] as [number, number], legF: [0, 90] as [number, number], tF: -10 };
  return {
    fam: 'pallof',
    props: [{ k: 'slab', a: [96, 175], b: [150, 175], w: 6 }, { k: 'slab', a: [118, 20], b: [118, 178], w: 6 }, { k: 'knob', at: [118, 100] }, { k: 'band', from: [118, 100], to: 'N' }],
    a: { ...base, hN: p(16, -29), hF: p(14, -28) },
    b: { ...base, hN: p(56, -32), hF: p(54, -31) },
    hold: 0.5, dur: 4.5,
  };
})();

const sideBend: Move = { ...suitcase, props: [{ k: 'band', from: 'ankN', to: 'N' }] };

const carryWalk: Move = {
  fam: 'carry',
  props: [{ k: 'db', at: 'N', o: 'end' }],
  a: { v: 'f', hip: [150, 89], fN: [140, ANK], fF: [160, 165], armN: [4, 175], armF: [8, 170] },
  b: { v: 'f', hip: [150, 89], fN: [140, 165], fF: [160, ANK], armN: [4, 175], armF: [8, 170] },
  hold: 0, dur: 1.6,
};

const sumo: Move = {
  fam: 'sumo',
  props: [{ k: 'db', at: 'N', o: 'v' }],
  a: { v: 'f', hip: [150, 93], fN: [118, ANK], fF: [182, ANK], hN: [146, 104], hF: [154, 104] },
  b: { v: 'f', hip: [150, 125], fN: [118, ANK], fF: [182, ANK], tl: 0.78, hN: [146, 146], hF: [154, 146] },
  dur: 3.4,
};

const smith: Move = (() => {
  const ank: P = [160, ANK], top = hipOver(ank, 3, 170), bot = hipOver(ank, 24, 92);
  const bar = (hip: P, lean: number) => chest(hip, lean, 44, -10);
  const tB = bar(top, 3);
  // Smith bar runs straight up and down: pick the bottom lean that keeps it over the same spot.
  let lb = 20;
  for (let l = 10; l <= 45; l += 0.5) if (Math.abs(bar(bot, l)[0] - tB[0]) < Math.abs(bar(bot, lb)[0] - tB[0])) lb = l;
  return {
    fam: 'squat',
    props: [{ k: 'slab', a: [r1(tB)[0], 0], b: [r1(tB)[0], 178], w: 4, c: 'metal' }, { k: 'bar', o: 'end', plates: true }],
    a: { hip: r1(top), lean: 3, fN: ank, fF: [157, ANK], hN: r1(tB), hF: r1(tB) },
    b: { hip: r1(bot), lean: lb, fN: ank, fF: [157, ANK], hN: r1(bar(bot, lb)), hF: r1(bar(bot, lb)) },
    dur: 3.6,
  };
})();

const hack: Move = (() => {
  const lean = -25, ank: P = [184, 160], dirDown: P = [-Math.sin(rad(lean)), Math.cos(rad(lean))];
  const top: P = [150, 86];
  let best = 0;
  for (let d = 0; d < 80; d += 0.25) {
    const hip: P = [top[0] + dirDown[0] * d, top[1] + dirDown[1] * d], g = solve({ hip, lean, fN: ank, fF: ank });
    const k = Math.acos(((g.hipN[0] - g.kneeN[0]) * (g.ankN[0] - g.kneeN[0]) + (g.hipN[1] - g.kneeN[1]) * (g.ankN[1] - g.kneeN[1])) / (L.thigh * L.shin)) * 180 / Math.PI;
    if (k >= 90) best = d;
  }
  const bot: P = r1([top[0] + dirDown[0] * best, top[1] + dirDown[1] * best]);
  const base = { lean, fN: ank, fF: [181, 161] as P, tN: 20, tF: 20, hN: chest(top, lean, 40, 18), hF: chest(top, lean, 40, 16) };
  return {
    fam: 'hack',
    props: [{ k: 'slab', a: [170, 178], b: [204, 150], w: 7, c: 'metal' }, { k: 'back', off: 14, from: -8, to: 56, w: 11 }, { k: 'slab', a: [87, 20], b: [159, 178], w: 5, c: 'metal' }],
    a: { ...base, hip: top },
    b: { ...base, hip: bot, hN: chest(bot, lean, 40, 18), hF: chest(bot, lean, 40, 16) },
    dur: 3.6,
  };
})();

const legPress: Move = (() => {
  const hip: P = [112, 136], lean = -52, d = (k: number) => Math.sqrt(L.thigh ** 2 + L.shin ** 2 - 2 * L.thigh * L.shin * Math.cos(rad(k)));
  const ank = (k: number) => r1(at(hip, 135, d(k)));
  const base = { hip, lean, tN: 135, tF: 135, hN: [118, 150] as P, hF: [116, 150] as P };
  const sled = (a: P) => ({ fN: a, fF: [a[0] - 2, a[1] + 2] as P });
  return {
    fam: 'legpress',
    props: [{ k: 'slab', a: r1(at(at(hip, 180 - lean, -8), 90 - lean, -16)), b: r1(at(at(hip, 180 - lean, 54), 90 - lean, -16)), w: 11 }, { k: 'slab', a: [96, 150], b: [96, 178], w: 6, c: 'metal' },
      { k: 'slab', a: [140, 130], b: [262, 8], w: 5, c: 'metal' }, { k: 'slab', a: [140, 130], b: [140, 178], w: 5, c: 'metal' }, { k: 'sole', at: 'N' }],
    a: { ...base, ...sled(ank(92)) },
    b: { ...base, ...sled(ank(160)) },
    dur: 3.4,
  };
})();

const legPressCalf: Move = {
  ...legPress, fam: 'calfpress',
  a: { ...legPress.b, tN: 150, tF: 150 },
  b: { ...legPress.b, tN: 110, tF: 110 },
  dur: 2.4,
};

const seatedCalf: Move = (() => {
  const toe = 190, S = 160, ank = (t: number): P => r1([toe - 15 * Math.cos(rad(t)), S + 15 * Math.sin(rad(t))]);
  const base = { hip: [136, 120] as P, lean: 0, hN: [168, 112] as P, hF: [165, 113] as P };
  return {
    fam: 'calfseat',
    props: [{ k: 'bench', x1: 92, x2: 150, h: 48 }, { k: 'box', x1: 182, x2: 214, h: 11 }, { k: 'roll', from: 'hip', to: 'kneeN', f: 0.92, side: -1, r: 7 }],
    a: { ...base, fN: ank(22), fF: [ank(22)[0] - 3, ank(22)[1]], tN: 22, tF: 22 },
    b: { ...base, fN: ank(-30), fF: [ank(-30)[0] - 3, ank(-30)[1]], tN: -30, tF: -30 },
  };
})();

const legExt: Move = {
  fam: 'legext',
  props: [...machineSeat(96, 132, 56), { k: 'slab', a: [101, 72], b: [101, 130], w: 10 }, { k: 'roll', from: 'kneeN', to: 'ankN', f: 0.85, side: 1, r: 7 }],
  a: { hip: [120, 124], lean: -10, legN: [90, 90], legF: [88, 90], hN: [134, 130], hF: [131, 130] },
  b: { hip: [120, 124], lean: -10, legN: [90, 172], legF: [88, 172], hN: [134, 130], hF: [131, 130] },
};

const seatedLegCurl: Move = {
  fam: 'legcurl',
  props: [...machineSeat(96, 132, 56), { k: 'slab', a: [101, 72], b: [101, 130], w: 10 }, { k: 'roll', from: 'hip', to: 'kneeN', f: 0.8, side: -1, r: 7 }, { k: 'roll', from: 'kneeN', to: 'ankN', f: 0.9, side: 1, r: 7 }],
  a: { hip: [120, 124], lean: -10, legN: [90, 170], legF: [88, 170], hN: [140, 112], hF: [137, 112] },
  b: { hip: [120, 124], lean: -10, legN: [90, 85], legF: [88, 85], hN: [140, 112], hF: [137, 112] },
};

const lyingLegCurl: Move = {
  fam: 'legcurl',
  props: [{ k: 'bench', x1: 70, x2: 236, h: 56 }, { k: 'roll', from: 'kneeN', to: 'ankN', f: 0.9, side: 1, r: 7 }],
  a: { hip: [130, 108], lean: 90, legN: [-90, 172], legF: [-92, 172], hN: [222, 132], hF: [219, 132] },
  b: { hip: [130, 108], lean: 90, legN: [-90, 82], legF: [-92, 82], hN: [222, 132], hF: [219, 132] },
};

/** Upper back on a bench, feet on the floor, hips driving up (head left). */
const hipThrust = (machine: boolean): Move => {
  const S: P = [100, 131], ank: P = [192, ANK];
  const pose = (lean: number) => {
    const hip = r1(at(S, 180 - lean, -L.torso));
    return { hip, lean, fN: ank, fF: [189, ANK] as P, hN: r1([hip[0] - 4, hip[1] - 12]), hF: r1([hip[0] - 6, hip[1] - 12]) };
  };
  return {
    fam: 'bridge',
    props: machine
      ? [{ k: 'bench', x1: 50, x2: 104, h: 40 }, { k: 'roll', from: 'hip', to: 'kneeN', f: 0.05, side: -1, r: 9 }]
      : [{ k: 'bench', x1: 50, x2: 104, h: 40 }, { k: 'db', at: 'N', o: 'h' }],
    a: pose(-53), b: pose(-90), dur: 3,
  };
};

const backExt: Move = (() => {
  const ank: P = [100, 160], hip = r1(at(ank, 135, 81.9));
  const pose = (lean: number) => ({ hip, lean, fN: ank, fF: [102, 158] as P, tN: 40, tF: 40, hN: r1(chest(hip, lean, 36, 12)), hF: r1(chest(hip, lean, 31, 12)) });
  return {
    fam: 'backext',
    props: [{ k: 'slab', a: r1(at(at(ank, 135, 40), 225, 14)), b: r1(at(at(ank, 135, 86), 225, 14)), w: 10 }, { k: 'slab', a: [100, 132], b: [100, 178], w: 6, c: 'metal' }, { k: 'roll', from: 'ankN', to: 'kneeN', f: 0.1, side: 1, r: 6 }],
    a: pose(118), b: pose(45),
    dur: 3.4,
  };
})();

const sidePlank: Move = (() => {
  const lean = -55, u: P = [Math.sin(rad(lean)), -Math.cos(rad(lean))], ax = -u[1], ay = u[0];
  const ankMid: P = [232, ANK - 9];
  // Hips 82 up the body from the feet, then the elbow straight under the lower shoulder.
  const h: P = r1([ankMid[0] + u[0] * 81.9, ankMid[1] + u[1] * 81.9]);
  const sh: P = [h[0] + u[0] * (L.torso - 6) - ax * 19, h[1] + u[1] * (L.torso - 6) - ay * 19];
  const top = Math.round(sh[1] + L.upper + 4);
  const p = { v: 'f' as const, hip: h, lean, legN: [-55, 178] as [number, number], legF: [55, 178] as [number, number], armN: [0, 90] as [number, number], hF: r1([h[0] + ax * 10 - u[0] * 12, h[1] + ay * 10 - u[1] * 12]) };
  return { fam: 'sideplank', props: [{ k: 'bench', x1: Math.round(sh[0] - 40), x2: Math.round(sh[0] + 22), h: 178 - top }], a: p, b: p, hold: 0.5, dur: 4 };
})();

const revPlank: Move = (() => {
  const ank: P = [226, 168], lean = -50;
  // The body runs straight from the heels up toward the head, 40° off the floor.
  const dirUp = 180 - lean, H = r1(at(ank, dirUp, 81.97)), sh = at(H, dirUp, L.torso - 6);
  const top = Math.round(sh[1] + L.upper + L.fore + 4);
  const p = { hip: H, lean, legN: [50, 178] as [number, number], legF: [50, 178] as [number, number], armN: [0, 178] as [number, number], armF: [2, 178] as [number, number], tN: 60, tF: 60 };
  return { fam: 'revplank', props: [{ k: 'bench', x1: Math.round(sh[0] - 50), x2: Math.round(sh[0] + 14), h: 178 - top }], a: p, b: p, hold: 0.5, dur: 4 };
})();

const preacher: Move = {
  fam: 'preacher',
  props: [...machineSeat(96, 132, 50), { k: 'slab', a: [150, 96], b: [186, 132], w: 10 }, { k: 'slab', a: [168, 132], b: [168, 178], w: 6, c: 'metal' }, { k: 'grip', at: 'N' }],
  a: { hip: [120, 126], lean: 8, fN: [160, ANK], fF: [156, ANK], armN: [45, 165], armF: [43, 165] },
  b: { hip: [120, 126], lean: 8, fN: [160, ANK], fF: [156, ANK], armN: [45, 40], armF: [43, 40] },
};

const cableLateral: Move = {
  fam: 'lateral', one: true,
  props: [{ k: 'slab', a: [226, 150], b: [226, 178], w: 7, c: 'metal' }, { k: 'knob', at: [222, 168] }, { k: 'cable', from: [222, 168], to: 'N' }, { k: 'grip', at: 'N' }],
  a: { ...STANDF, armN: [-8, 165], armF: [10, 165] },
  b: { ...STANDF, armN: [85, 160], armF: [10, 165] },
};
const machineLateral: Move = {
  ...lateral,
  props: [{ k: 'slab', a: [150, 70], b: [150, 128], w: 30 }, ...chairFront(130), { k: 'grip', at: 'N' }, { k: 'grip', at: 'F' }],
  a: { ...lateral.a, ...SEATF, armN: [10, 165], armF: [10, 165] },
  b: { ...lateral.b, ...SEATF, armN: [85, 160], armF: [85, 160] },
};
const lowStepDB: Move = {
  ...stepUp,
  props: [{ k: 'box', x1: 172, x2: 232, h: 15 }, { k: 'db', at: 'N', o: 'h' }, { k: 'db', at: 'F', o: 'h' }],
  a: { ...stepUp.a, hN: undefined, armN: [6, 172], armF: [8, 172] },
  b: { ...stepUp.b, hN: undefined, armN: [2, 174], armF: [4, 174] },
};

const slRdl: Move = (() => {
  const ank: P = [158, ANK], top = r1(hipOver(ank, 3, 168)), bot = r1(hipOver(ank, 2, 158));
  const H: P = [172, 82];
  return {
    fam: 'slrdl',
    props: [{ k: 'chair', x: 204, back: -1, h: 49 }],
    a: { hip: top, lean: 2, fN: ank, legF: [-6, 160], armN: [0, 172], hF: H, aF: 0.7 },
    b: { hip: bot, lean: 68, fN: ank, legF: [-68, 176], armN: [0, 172], hF: H, aF: 0.7 },
    dur: 4,
  };
})();

/** Reverse lunge: stand on the front foot, step the other foot back, lower straight down. */
const revLunge = (chair: boolean): Move => {
  const sp = chair ? splitSquat : splitFree, arms = chair ? { armN: [4, 170] as [number, number], hF: [192, 83] as P } : { armN: [4, 170] as [number, number], armF: [6, 170] as [number, number] };
  return {
    ...sp, props: chair ? [{ k: 'chair', x: 224, back: -1 }] : [],
    a: { hip: [176, 89.5], lean: 2, fN: [178, ANK], fF: [173, ANK], ...arms },
    m: { hip: [160, 96], lean: 3, fN: [178, ANK], fF: [128, 152], tF: -30, ...arms },
    b: { ...sp.b, hN: undefined, armF: undefined, ...arms },
    dur: 3.4,
  };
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
  // Batch 2.
  'Chair squat': sitStand,
  'Incline push-up, hands on a counter': pushup,
  'Knee push-up on a counter': pushup,
  'Close-grip push-up on a counter': pushup,
  'Wall push-up': wallPush,
  'Incline plank, hands on a bench': benchPlank,
  'Standing plank on the wall': wallPlank,
  'Side plank on a bench': sidePlank,
  'Reverse plank on a bench': revPlank,
  'Reverse lunge, hand on a chair': revLunge(true),
  'Reverse lunge to a chair': revLunge(true),
  'Split squat': splitFree,
  'Reverse lunge': revLunge(false),
  'Walking lunge': revLunge(false),
  'Wall sit': wallSit,
  'Goblet squat to box': goblet,
  'Hack squat or goblet squat to box': goblet,
  'Hack squat': hack,
  'Smith machine squat': smith,
  'Leg press': legPress,
  'Leg-press calf press': legPressCalf,
  'Leg extension': legExt,
  'Seated leg curl': seatedLegCurl,
  'Lying leg curl': lyingLegCurl,
  'Low-step step-up': stepUp,
  'Low-box step-up with DBs': lowStepDB,
  'DB Romanian deadlift': rdl,
  'Single-leg RDL, hand on chair': slRdl,
  'DB sumo deadlift': sumo,
  'Band pull-through': pullThrough,
  'Cable pull-through': cablePullThrough,
  'Hip thrust': hipThrust(false),
  'Glute bridge machine': hipThrust(true),
  'Forty-five degree back extension': backExt,
  'Standing calf raise': calfRaise,
  'Calf raise on a step': stepCalf,
  'Single-leg calf raise': oneLegCalf,
  'Seated calf raise': seatedCalf,
  'Chest press machine': machineChest,
  'Close-grip machine press': machineChest,
  'Band standing chest press': chestPress,
  'Cable chest press': cableChestPress,
  'Flat DB press': benchPress(0),
  'Incline DB press': benchPress(35),
  'Standing DB press': standPress,
  'Band overhead press': bandPress,
  'Shoulder press machine': machinePress,
  'Cable shoulder press': machinePress,
  'Seated Arnold press': arnold,
  'Towel row on a door handle': towelRow(false),
  'Doorway isometric row hold': towelRow(true),
  'Seated cable row': cableRow,
  'Machine row': machineRow,
  'Chest-supported DB row': chestRow,
  'Single-arm DB row': oneArmRow,
  'Bent-over DB row, hand on chair': chairRow,
  'Band bent-over row': bandBentRow,
  'Single-arm band row': oneArmBandRow,
  'Lat pulldown': latPulldown(false, false),
  'Close-grip pulldown': latPulldown(false, true),
  'Single-arm cable pulldown': latPulldown(true, false),
  'Single-arm band pulldown': oneBandPulldown,
  'Assisted pull-up machine': assistedPullup,
  'Band straight-arm pulldown': straightArm,
  'Face pull': facePull,
  'Band face pull': facePull,
  'Band W-pull': wPull,
  'Hinged reverse DB fly': revFly,
  'Reverse pec-deck': reversePec,
  'Cable lateral raise': cableLateral,
  'Machine lateral raise': machineLateral,
  'Hammer curl': curl(true),
  'Cross-body hammer curl': crossCurl,
  'Band curl': bandCurl,
  'Cable curl': cableCurl,
  'Machine preacher curl': preacher,
  'Rope triceps pushdown': ropePushdown,
  'Rope pushdown': ropePushdown,
  'Seated DB overhead extension': ohExt,
  'DB overhead extension': standOhExt,
  'Overhead cable extension': cableOhExt,
  'DB kickback, hand on chair': kickback,
  'Standing Pallof press': pallof,
  'Half-kneeling band hold': halfKneel,
  'Band chop': chop(false),
  'Cable chop': chop(true),
  'Suitcase hold': suitcase,
  'Suitcase carry': carryWalk,
  'Standing band side-bend hold': sideBend,
  'Standing march with arm drive': march,
  'Standing knee-to-elbow crunch': kneeElbow,
};

export function moveFor(name: string): Move | null {
  return MOVES[name] ?? null;
}
