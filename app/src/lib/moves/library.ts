// The drawn movements, by the exercise names the app uses. Coordinates are in the 300 × 200
// scene (floor at 178, ankles at 171 when standing). A standing figure's hips are at about y 89.
import type { Move } from './scene';

const STAND = 89, ANK = 171;

export const MOVES: Record<string, Move> = {
  'Goblet squat to box': {
    fam: 'squat',
    props: [{ k: 'chair', x: 124, back: -1 }, { k: 'db', at: 'N', o: 'v' }],
    a: { hip: [140, STAND], fN: [146, ANK], fF: [140, ANK], hN: [160, 64], hF: [157, 66] },
    b: { hip: [118, 124], to: [147, 83], fN: [146, ANK], fF: [140, ANK], hN: [167, 96], hF: [164, 98] },
  },
  'Incline push-up, hands on a kitchen counter': {
    fam: 'pushup',
    props: [{ k: 'counter', x1: 180, x2: 250, h: 86 }],
    a: { hip: [123, 98], to: [152, 57], fN: [76, 165], fF: [72, 165], tN: -55, tF: -55, hN: [186, 91], hF: [182, 91] },
    b: { hip: [136, 109], to: [172, 74], fN: [76, 165], fF: [72, 165], tN: -55, tF: -55, hN: [186, 91], hF: [182, 91] },
  },
  'DB Romanian deadlift, 3 s lowering': {
    fam: 'rdl',
    props: [{ k: 'db', at: 'N', o: 'end' }],
    a: { hip: [140, STAND], fN: [144, ANK], fF: [140, ANK], hN: [146, 101], hF: [143, 101] },
    b: { hip: [118, 96], to: [167, 86], fN: [144, ANK], fF: [140, ANK], hN: [160, 143], hF: [157, 143] },
    dur: 4.2,
  },
  'Lat pulldown': {
    fam: 'pulldown',
    props: [{ k: 'frame', x: 112, top: 2 }, { k: 'pad', x: 108, y: 138, w: 48, h: 10 }, { k: 'pad', x: 166, y: 111, w: 24, h: 9 },
      { k: 'cable', from: [118, 8], to: 'NF' }, { k: 'bar', o: 'end' }],
    a: { hip: [140, 131], to: [134, 81], fN: [184, ANK], fF: [180, ANK], hN: [150, 32], hF: [147, 33] },
    b: { hip: [140, 131], to: [127, 83], fN: [184, ANK], fF: [180, ANK], hN: [150, 78], hF: [147, 79] },
  },
  'DB lateral raise': {
    fam: 'lateral',
    props: [{ k: 'db', at: 'N', o: 'end' }, { k: 'db', at: 'F', o: 'end' }],
    a: { v: 'f', hip: [150, STAND], fN: [140, ANK], fF: [160, ANK], hN: [130, 100], hF: [170, 100] },
    b: { v: 'f', hip: [150, STAND], fN: [140, ANK], fF: [160, ANK], hN: [82, 52], hF: [218, 52] },
  },
  'Hip thrust': {
    fam: 'bridge',
    props: [{ k: 'bench', x1: 36, x2: 104, h: 40 }, { k: 'bar', o: 'end', plates: true }],
    a: { hip: [140, 160], to: [100, 134], nod: 10, fN: [186, ANK], fF: [182, ANK], hN: [142, 147], hF: [140, 147] },
    b: { hip: [148, 122], to: [100, 130], nod: 30, fN: [186, ANK], fF: [182, ANK], hN: [150, 109], hF: [148, 109] },
  },
  'Wall ankle rocks': {
    fam: 'anklerock',
    props: [{ k: 'wall', x: 232 }],
    a: { hip: [170, 90], to: [178, 41], fN: [198, ANK], fF: [146, ANK], hN: [229, 60], hF: [226, 62] },
    b: { hip: [182, 99], to: [192, 51], fN: [198, ANK], fF: [146, ANK], hN: [229, 60], hF: [226, 62] },
    dur: 2.4,
  },
  'Band pull-apart': {
    fam: 'pullapart',
    props: [{ k: 'band', from: 'N', to: 'F' }],
    a: { v: 'f', hip: [150, STAND], fN: [140, ANK], fF: [160, ANK], hN: [143, 52], hF: [157, 52], aN: 0.25, aF: 0.25 },
    b: { v: 'f', hip: [150, STAND], fN: [140, ANK], fF: [160, ANK], hN: [80, 47], hF: [220, 47] },
  },
};

export function moveFor(name: string): Move | null {
  return MOVES[name] ?? null;
}
