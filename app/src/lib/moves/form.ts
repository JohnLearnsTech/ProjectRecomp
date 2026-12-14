// Form checks for the exercise drawings. Each drawing names its family (see FORM.md for the rules
// and their sources); `check` measures the drawn figure through the movement and lists every rule
// it breaks. test/moves.test.ts runs it over the whole library, so a drawing with unsafe form
// can't ship.
import { between, poseAt, solve, type Geo, type P } from './rig';
import type { Move } from './scene';

type S = 'N' | 'F';
const FLOOR = 178;

const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1];
const cross = (a: P, b: P) => a[0] * b[1] - a[1] * b[0];
const len = (a: P) => Math.hypot(a[0], a[1]);
const deg = (r: number) => (r * 180) / Math.PI;
const dist = (a: P, b: P) => len(sub(a, b));
/** Angle at b, 180 when straight. */
export const ang = (a: P, b: P, c: P) => deg(Math.acos(Math.max(-1, Math.min(1, dot(sub(a, b), sub(c, b)) / (len(sub(a, b)) * len(sub(c, b)) || 1)))));
/** Turn from d to e in degrees, + clockwise on screen (forward, for an upright figure facing right). */
const turn = (d: P, e: P) => deg(Math.atan2(cross(d, e), dot(d, e)));
/** Angle between two directions, 0-180. */
const apart = (d: P, e: P) => Math.abs(turn(d, e));

const j = (g: Geo, s: S) => (s === 'N'
  ? { hip: g.hipN, knee: g.kneeN, ank: g.ankN, toe: g.toeN, sh: g.shN, elb: g.elbN, wri: g.wriN }
  : { hip: g.hipF, knee: g.kneeF, ank: g.ankF, toe: g.toeF, sh: g.shF, elb: g.elbF, wri: g.wriF });

// Measurements. Side view figures face right (prone: head right; supine: head left).
export const knee = (g: Geo, s: S) => { const x = j(g, s); return ang(x.hip, x.knee, x.ank); };
export const elbow = (g: Geo, s: S) => { const x = j(g, s); return ang(x.sh, x.elb, x.wri); };
/** Torso angle from upright, + leaning forward. */
export const lean = (g: Geo) => deg(Math.atan2(g.u[0], -g.u[1]));
/** The direction the chest faces. */
const fwd = (g: Geo): P => [-g.u[1], g.u[0]];
/** Torso against the thigh: + bent forward (flexed), - arched back. */
const hipFlex = (g: Geo, s: S) => { const x = j(g, s); return turn(sub(x.hip, x.knee), g.u); };
/** Torso against the line from ankle to hip: + piked, - sagging or arched. */
const bodyLine = (g: Geo, s: S) => { const x = j(g, s); return turn(sub(x.hip, x.ank), g.u); };
const kneeFlex = (g: Geo, s: S) => { const x = j(g, s); return turn(sub(x.knee, x.hip), sub(x.ank, x.knee)); };
const elbowFlex = (g: Geo, s: S) => { const x = j(g, s); return -turn(sub(x.elb, x.sh), sub(x.wri, x.elb)); };
/** Upper arm against the torso pointing down (0: arm by the side). */
const armFromSide = (g: Geo, s: S) => { const x = j(g, s); return apart(sub(x.elb, x.sh), [-g.u[0], -g.u[1]]); };
/** Upper arm against the torso pointing up (0: arm by the ear). */
const armFromUp = (g: Geo, s: S) => { const x = j(g, s); return apart(sub(x.elb, x.sh), g.u); };
/** Foot angle, + toes up (side view). */
const footAng = (g: Geo, s: S) => { const x = j(g, s); return deg(Math.atan2(-(x.toe[1] - x.ank[1]), x.toe[0] - x.ank[0])); };
/** Ankle angle between shin and foot: about 90 standing flat, more on the toes. */
const ankle = (g: Geo, s: S) => { const x = j(g, s); return ang(x.knee, x.ank, x.toe); };
/** How far p is in front of the shoulders (along the way the chest faces). */
const ahead = (g: Geo, p: P) => dot(sub(p, g.sh), fwd(g));
const vertical = (g: Geo) => Math.abs(lean(g));
/** Shin angle from vertical, + the knee ahead of the ankle (side view). */
const shin = (g: Geo, s: S) => { const x = j(g, s); return deg(Math.atan2(x.knee[0] - x.ank[0], x.ank[1] - x.knee[1])); };
/** How far a straight leg reaches behind the torso line: hip extension (side view). */
const legBehind = (g: Geo, s: S) => { const x = j(g, s); return apart(sub(x.ank, x.hip), [-g.u[0], -g.u[1]]); };
/** Hip flexion: 0 standing, 90 sitting. */
const hipFlexion = (g: Geo, s: S) => 180 - apart(sub(j(g, s).knee, j(g, s).hip), g.u);

type Ctx = { m: Move; fr: Geo[]; A: Geo; B: Geo; arms: S[]; poses: ReturnType<typeof between>[] };
type Rule = (c: Ctx, need: (ok: boolean, msg: string) => void) => void;

const r0 = (n: number) => Math.round(n);
const inR = (need: (ok: boolean, msg: string) => void, what: string, v: number, lo: number, hi: number) =>
  need(v >= lo && v <= hi, `${what} ${r0(v)}, wants ${lo}-${hi}`);
const every = (c: Ctx, f: (g: Geo) => void) => c.fr.forEach(f);
const range = (c: Ctx, f: (g: Geo) => number) => { const v = c.fr.map(f); return Math.max(...v) - Math.min(...v); };
/** The end of the movement where f is smallest, then the other end. */
const ends = (c: Ctx, f: (g: Geo) => number): [Geo, Geo] => (f(c.A) <= f(c.B) ? [c.A, c.B] : [c.B, c.A]);
const frontLeg = (g: Geo): S => (g.ankN[0] >= g.ankF[0] ? 'N' : 'F');
const other = (s: S): S => (s === 'N' ? 'F' : 'N');

const hinge = (lo: number, hi: number, kneeLo = 145): Rule => (c, need) => {
  every(c, (g) => (['N', 'F'] as S[]).forEach((s) => inR(need, `knee ${s}`, knee(g, s), kneeLo, 178)));
  need(range(c, (g) => knee(g, 'N')) <= 22, 'knees should stay at a fixed soft bend');
  const [top, bot] = ends(c, lean);
  inR(need, 'top lean', lean(top), -8, 10);
  inR(need, 'bottom lean', lean(bot), lo, hi);
};

const squat = (leanHi: number): Rule => (c, need) => {
  const [bot, top] = ends(c, (g) => knee(g, 'N'));
  ['N', 'F'].forEach((s) => inR(need, `top knee ${s}`, knee(top, s as S), 160, 180));
  inR(need, 'top lean', vertical(top), 0, 10);
  ['N', 'F'].forEach((s) => inR(need, `bottom knee ${s}`, knee(bot, s as S), 75, 115));
  inR(need, 'bottom lean', lean(bot), 5, leanHi);
  every(c, (g) => ['N', 'F'].forEach((s) => inR(need, `heel ${s}`, footAng(g, s as S), -4, 4)));
  need(bot.kneeN[0] <= bot.toeN[0] + 12, 'knee far past the toes');
};

const press = (overhead: boolean): Rule => (c, need) => {
  const [bot, top] = ends(c, (g) => elbow(g, 'N'));
  for (const s of c.arms) {
    const b = j(bot, s), t = j(top, s);
    inR(need, `bottom elbow ${s}`, elbow(bot, s), 70, 115);
    inR(need, `top elbow ${s}`, elbow(top, s), 150, 178);
    if (bot.v) {
      // Front view, overhead: forearms upright under the hands, hands at shoulder height or above.
      need(Math.abs(b.wri[0] - b.elb[0]) <= 7, `${s}: forearm not upright at the bottom`);
      need(b.wri[1] <= b.sh[1] + 6 && b.elb[1] > b.wri[1], `${s}: hands should start at shoulder height`);
      need(t.wri[1] <= top.head[1] - 10, `${s}: hands should finish over the head`);
    } else {
      // Side view: the forearm lines up with the way the weight moves.
      const d: P = overhead ? bot.u : fwd(bot);
      inR(need, `${s} forearm off the press line`, apart(sub(b.wri, b.elb), d), 0, 25);
      need(dot(sub(t.wri, b.wri), d) >= 20, `${s}: the press should travel`);
    }
  }
  need(range(c, lean) <= 3, 'torso should stay still');
  if (overhead) every(c, (g) => inR(need, 'lean', vertical(g), 0, 8));
};

const row = (leanLo: number, leanHi: number): Rule => (c, need) => {
  const [top, str] = ends(c, (g) => elbow(g, 'N'));
  for (const s of c.arms) {
    inR(need, `stretched elbow ${s}`, elbow(str, s), 150, 180);
    inR(need, `pulled elbow ${s}`, elbow(top, s), 30, 110);
    need(ahead(top, j(top, s).elb) <= -3, `${s}: elbow should finish behind the body`);
  }
  every(c, (g) => inR(need, 'lean', lean(g), leanLo, leanHi));
  need(range(c, lean) <= 10, 'torso should not rock');
};

const pulldown: Rule = (c, need) => {
  const [bot, top] = ends(c, (g) => elbow(g, 'N'));
  every(c, (g) => inR(need, 'lean', lean(g), -25, 2));
  for (const s of c.arms) {
    const t = j(top, s), b = j(bot, s);
    need(t.wri[1] <= top.head[1] - 10, `${s}: arms should start overhead`);
    inR(need, `top elbow ${s}`, elbow(top, s), 145, 180);
    inR(need, `bottom elbow ${s}`, elbow(bot, s), 20, 100);
    inR(need, `${s} hand height vs shoulder`, b.wri[1] - bot.sh[1], -15, 22);
    need(ahead(bot, b.wri) >= 4, `${s}: bar should come to the front of the chest, not behind the neck`);
  }
};

const frontArms = (g: Geo) => (['N', 'F'] as S[]);
const full = (c: Ctx, s: S) => c.poses.every((p) => ((s === 'N' ? p.aN : p.aF) ?? 1) >= 0.95);

export const RULES: Record<string, Rule> = {
  squat: squat(45),
  sitstand: squat(52),
  hack: (c, need) => {
    const [bot, top] = ends(c, (g) => knee(g, 'N'));
    inR(need, 'top knee', knee(top, 'N'), 150, 178);
    inR(need, 'bottom knee', knee(bot, 'N'), 80, 100);
    need(range(c, lean) <= 3, 'back should stay on the pad');
    every(c, (g) => inR(need, 'lean', lean(g), -50, 0));
  },
  wallsit: (c, need) => every(c, (g) => {
    inR(need, 'knee', knee(g, 'N'), 80, 100);
    inR(need, 'knee over ankle', g.kneeN[0] - g.ankN[0], -6, 6);
    inR(need, 'thigh level', g.kneeN[1] - g.hip[1], -8, 8);
    inR(need, 'lean', vertical(g), 0, 5);
  }),
  lunge: (c, need) => {
    const B = c.B, f = frontLeg(B), b = other(f);
    inR(need, 'front knee', knee(B, f), 75, 105);
    inR(need, 'back knee', knee(B, b), 75, 110);
    inR(need, 'back knee under hip', j(B, b).knee[0] - B.hip[0], -14, 14);
    inR(need, 'lean', vertical(B), 0, 15);
    every(c, (g) => inR(need, 'front heel', footAng(g, f), -4, 4));
    need(footAng(B, b) <= -20, 'back heel should be up');
    inR(need, 'top front knee', knee(c.A, frontLeg(c.A)), 145, 180);
  },
  stepup: (c, need) => {
    const f: S = c.A.ankN[1] < c.A.ankF[1] ? 'N' : 'F';
    inR(need, 'start knee on the step', knee(c.A, f), 70, 120);
    inR(need, 'start lean', lean(c.A), -5, 25);
    inR(need, 'finish knee', knee(c.B, f), 165, 180);
    inR(need, 'finish lean', vertical(c.B), 0, 8);
    every(c, (g) => inR(need, 'foot flat on the step', footAng(g, f), -4, 4));
  },
  rdl: (c, need) => {
    hinge(55, 90)(c, need);
    const [, bot] = ends(c, lean);
    for (const s of c.arms) {
      const x = j(bot, s);
      need(x.wri[1] >= x.knee[1] - 4, `${s}: weights should pass the knees`);
      need(x.wri[1] <= x.ank[1] - 12, `${s}: weights stop around mid-shin`);
      const shinX = x.knee[0] + ((x.ank[0] - x.knee[0]) * (x.wri[1] - x.knee[1])) / (x.ank[1] - x.knee[1] || 1);
      inR(need, `${s} weight distance from the shins`, x.wri[0] - shinX, -4, 18);
    }
  },
  pullthrough: hinge(45, 90, 140),
  slrdl: (c, need) => {
    every(c, (g) => inR(need, 'standing knee', knee(g, 'N'), 145, 178));
    const [top, bot] = ends(c, lean);
    inR(need, 'top lean', vertical(top), 0, 10);
    inR(need, 'bottom lean', lean(bot), 50, 90);
    inR(need, 'free leg in line with the torso', bodyLine(bot, 'F'), -20, 20);
  },
  sumo: (c, need) => every(c, (g) => {
    need(g.ankF[0] - g.ankN[0] >= 50, 'stance should be wide');
    for (const s of ['N', 'F'] as S[]) {
      const x = j(g, s), line = x.hip[0] + ((x.ank[0] - x.hip[0]) * (x.knee[1] - x.hip[1])) / (x.ank[1] - x.hip[1] || 1);
      need(s === 'N' ? x.knee[0] <= line + 1 : x.knee[0] >= line - 1, `knee ${s} caving in`);
    }
    need(g.wriN[0] > g.ankN[0] && g.wriF[0] < g.ankF[0], 'weight should hang between the feet');
    inR(need, 'side lean', vertical(g), 0, 3);
  }),
  bridge: (c, need) => {
    const [top, bot] = c.A.hip[1] < c.B.hip[1] ? [c.A, c.B] : [c.B, c.A];
    inR(need, 'top knee', knee(top, 'N'), 75, 105);
    inR(need, 'shin vertical', top.kneeN[0] - top.ankN[0], -8, 8);
    inR(need, 'top hip line', -hipFlex(top, 'N'), -5, 12);
    inR(need, 'torso near level', Math.abs(lean(top)), 70, 110);
    need(bot.hip[1] - top.hip[1] >= 15, 'hips should travel');
  },
  backext: (c, need) => {
    const [bot, top] = ends(c, (g) => -hipFlex(g, 'N'));
    inR(need, 'top line', bodyLine(top, 'N'), -6, 8);
    need(hipFlex(bot, 'N') >= 40, 'should hinge at the bottom');
    every(c, (g) => inR(need, 'knee', knee(g, 'N'), 160, 180));
  },
  pushup: (c, need) => {
    every(c, (g) => { inR(need, 'body line', bodyLine(g, 'N'), -8, 8); inR(need, 'knee straight', kneeFlex(g, 'N'), -3, 8); });
    pushArms(c, need);
  },
  kneepush: (c, need) => {
    every(c, (g) => inR(need, 'hips in line', hipFlex(g, 'N'), -8, 8));
    pushArms(c, need);
  },
  plank: (c, need) => every(c, (g) => {
    inR(need, 'body line', bodyLine(g, 'N'), -8, 8);
    inR(need, 'knee straight', kneeFlex(g, 'N'), -3, 8);
    const fore = elbow(g, 'N') < 130;
    if (fore) inR(need, 'elbow (forearm plank)', elbow(g, 'N'), 75, 105);
    else inR(need, 'elbow', elbow(g, 'N'), 155, 180);
    inR(need, 'arm square to the body', apart(sub(fore ? g.elbN : g.wriN, g.shN), g.u), 65, 110);
  }),
  sideplank: (c, need) => every(c, (g) => {
    inR(need, 'support elbow', elbow(g, 'N'), 75, 105);
    inR(need, 'elbow under shoulder', g.elbN[0] - g.shN[0], -8, 8);
    const ank: P = [(g.ankN[0] + g.ankF[0]) / 2, (g.ankN[1] + g.ankF[1]) / 2];
    inR(need, 'body line', ang(g.sh, g.hip, ank), 168, 180);
  }),
  revplank: (c, need) => every(c, (g) => {
    inR(need, 'body line', bodyLine(g, 'N'), -10, 10);
    inR(need, 'elbow', elbow(g, 'N'), 160, 180);
    inR(need, 'hands under shoulders', g.wriN[0] - g.shN[0], -12, 12);
  }),
  press: press(false),
  ohpress: press(true),
  row: row(-20, 20),
  hingerow: row(40, 95),
  chestrow: row(25, 70),
  invrow: (c, need) => {
    every(c, (g) => { inR(need, 'body line', bodyLine(g, 'N'), -10, 10); inR(need, 'lean back', lean(g), -45, -8); });
    const [top, str] = ends(c, (g) => elbow(g, 'N'));
    inR(need, 'stretched elbow', elbow(str, 'N'), 150, 180);
    inR(need, 'pulled elbow', elbow(top, 'N'), 30, 110);
  },
  pulldown,
  straightarm: (c, need) => {
    every(c, (g) => { c.arms.forEach((s) => inR(need, `elbow ${s}`, elbow(g, s), 150, 180)); inR(need, 'lean', lean(g), 0, 35); });
    const [top, bot] = ends(c, (g) => g.wriN[1]);
    need(top.wriN[1] <= top.sh[1], 'should start with the hands at shoulder height or above');
    need(bot.wriN[1] >= bot.hip[1] - 15, 'should finish with the hands at the thighs');
  },
  facepullf: (c, need) => {
    const B = c.B;
    for (const s of ['N', 'F'] as S[]) {
      const x = j(B, s);
      need(x.elb[1] <= x.sh[1] + 6, `${s}: elbows should be high`);
      need(x.wri[1] < x.elb[1], `${s}: hands above the elbows`);
      inR(need, `${s} hands at face height`, x.wri[1] - B.head[1], -16, 16);
      need(Math.abs(x.elb[0] - B.hip[0]) >= 30, `${s}: elbows should be wide`);
    }
    need((c.poses[0].aN ?? 1) <= 0.5, 'should start with the arms reaching forward');
    every(c, (g) => inR(need, 'lean', vertical(g), 0, 3));
  },
  arnold: (c, need) => {
    const [bot, top] = ends(c, (g) => -g.wriN[1]);
    for (const s of ['N', 'F'] as S[]) {
      const b = j(bot, s), t = j(top, s);
      need(b.wri[1] <= b.sh[1] + 6, `${s}: hands should start at shoulder height`);
      need(Math.abs(b.wri[0] - bot.hip[0]) < Math.abs(b.sh[0] - bot.hip[0]) + 6, `${s}: hands start in front of the shoulders`);
      need(t.wri[1] <= top.head[1] - 10, `${s}: hands should finish over the head`);
      inR(need, `top elbow ${s}`, elbow(top, s), 150, 178);
    }
    every(c, (g) => inR(need, 'lean', vertical(g), 0, 3));
  },
  latmachine: (c, need) => {
    every(c, (g) => { inR(need, 'lean', vertical(g), 0, 3); ['N', 'F'].forEach((s) => inR(need, `elbow ${s}`, elbow(g, s as S), 70, 115)); });
    ['N', 'F'].forEach((s) => { const x = j(c.B, s as S); need(x.elb[1] >= x.sh[1] - 6, `${s}: raise to shoulder height only`); });
  },
  facepull: (c, need) => {
    every(c, (g) => inR(need, 'lean', lean(g), -15, 12));
    const [top, str] = ends(c, (g) => elbow(g, 'N'));
    inR(need, 'stretched elbow', elbow(str, 'N'), 145, 180);
    inR(need, 'rope at face height', top.wriN[1] - top.head[1], -14, 14);
    need(top.elbN[1] <= top.sh[1] + 6, 'elbows should be high');
    need(ahead(top, top.elbN) <= 2, 'elbows should come back beside the head');
  },
  wpull: (c, need) => {
    const B = c.B;
    for (const s of ['N', 'F'] as S[]) {
      const x = j(B, s);
      inR(need, `W elbow ${s}`, elbow(B, s), 55, 110);
      need(x.elb[1] > x.wri[1], `${s}: elbows below the hands`);
      inR(need, `${s} hands by the ears`, x.wri[1] - B.head[1], -15, 15);
    }
    need(((c.poses[0].aN ?? 1) <= 0.5), 'should start with the arms reaching forward');
  },
  pullapart: (c, need) => {
    const B = c.B;
    ['N', 'F'].forEach((s) => inR(need, `elbow ${s}`, elbow(B, s as S), 150, 180));
    need(B.wriF[0] - B.wriN[0] >= 110, 'arms should open wide');
    every(c, (g) => ['N', 'F'].forEach((s) => inR(need, `${s} hand at shoulder height`, j(g, s as S).wri[1] - j(g, s as S).sh[1], -12, 14)));
  },
  reardelt: (c, need) => {
    c.poses.forEach((p) => need((p.tl ?? 1) <= 0.75, 'torso should stay hinged'));
    every(c, (g) => ['N', 'F'].forEach((s) => inR(need, `elbow ${s}`, elbow(g, s as S), 140, 178)));
    const B = c.B;
    ['N', 'F'].forEach((s) => need(j(B, s as S).wri[1] >= j(B, s as S).sh[1] - 6, `${s}: no higher than the shoulders`));
    need(B.wriF[0] - B.wriN[0] >= 100, 'arms should open wide');
  },
  lateral: (c, need) => {
    every(c, (g) => { inR(need, 'lean', vertical(g), 0, 3); ['N', 'F'].forEach((s) => inR(need, `elbow ${s}`, elbow(g, s as S), 145, 178)); });
    const B = c.B;
    ['N', 'F'].forEach((s) => { const x = j(B, s as S); need(x.wri[1] >= x.sh[1] - 6 && x.elb[1] >= x.sh[1] - 6, `${s}: raise to shoulder height only`); });
    need(c.A.wriN[1] >= c.A.hip[1] - 25, 'should start with the arms down');
  },
  curl: (c, need) => {
    every(c, (g) => { inR(need, 'lean', vertical(g), 0, 6); c.arms.forEach((s) => inR(need, `upper arm ${s} off the side`, armFromSide(g, s), 0, 15)); });
    const [top, bot] = ends(c, (g) => elbow(g, 'N'));
    c.arms.forEach((s) => { inR(need, `bottom elbow ${s}`, elbow(bot, s), 150, 180); inR(need, `top elbow ${s}`, elbow(top, s), 25, 60); });
  },
  crosscurl: (c, need) => {
    every(c, (g) => inR(need, 'upper arm off vertical', apart(sub(g.elbN, g.shN), [0, 1]), 0, 25));
    need(c.B.wriN[0] >= c.B.hip[0] - 4, 'hand should cross toward the other shoulder');
    need(c.B.wriN[1] <= c.B.shN[1] + 30, 'hand should come up to the chest');
  },
  preacher: (c, need) => {
    const up = (g: Geo) => turn([0, 1], sub(g.elbN, g.shN));
    every(c, (g) => inR(need, 'upper arm on the pad', -up(g), 25, 60));
    need(range(c, up) <= 4, 'upper arm should stay on the pad');
    const [top, bot] = ends(c, (g) => elbow(g, 'N'));
    inR(need, 'bottom elbow', elbow(bot, 'N'), 140, 178);
    inR(need, 'top elbow', elbow(top, 'N'), 25, 65);
  },
  pushdown: (c, need) => {
    every(c, (g) => { inR(need, 'lean', lean(g), 0, 20); c.arms.forEach((s) => inR(need, `upper arm ${s} off the side`, armFromSide(g, s), 0, 20)); });
    const [bot, top] = ends(c, (g) => elbow(g, 'N'));
    c.arms.forEach((s) => { inR(need, `start elbow ${s}`, elbow(bot, s), 70, 105); inR(need, `finish elbow ${s}`, elbow(top, s), 160, 180); });
  },
  ohext: (c, need) => {
    every(c, (g) => { inR(need, 'lean', lean(g), -5, 35); c.arms.forEach((s) => inR(need, `upper arm ${s} off the ear`, armFromUp(g, s), 0, 30)); });
    const [str, top] = ends(c, (g) => elbow(g, 'N'));
    c.arms.forEach((s) => {
      inR(need, `stretched elbow ${s}`, elbow(str, s), 30, 80);
      need(ahead(str, j(str, s).wri) < 0, `${s}: weight should drop behind the head`);
      inR(need, `top elbow ${s}`, elbow(top, s), 150, 178);
    });
  },
  kickback: (c, need) => {
    every(c, (g) => { inR(need, 'lean', lean(g), 45, 90); inR(need, 'upper arm along the body', armFromSide(g, 'N'), 0, 25); });
    const [bot, top] = ends(c, (g) => elbow(g, 'N'));
    inR(need, 'start elbow', elbow(bot, 'N'), 75, 110);
    inR(need, 'finish elbow', elbow(top, 'N'), 160, 180);
  },
  pallof: (c, need) => {
    every(c, (g) => { inR(need, 'lean', vertical(g), 0, 4); inR(need, 'hands at chest height', g.wriN[1] - g.sh[1], -4, 26); });
    const [inn, out] = ends(c, (g) => elbow(g, 'N'));
    need(ahead(inn, inn.wriN) <= 24, 'should start with the hands at the chest');
    inR(need, 'pressed elbow', elbow(out, 'N'), 155, 180);
    need(ahead(out, out.wriN) >= 40, 'should press straight out');
  },
  chop: (c, need) => {
    every(c, (g) => ['N', 'F'].forEach((s) => full(c, s as S) && inR(need, `elbow ${s}`, elbow(g, s as S), 145, 180)));
    const side = (g: Geo) => Math.sign((g.wriN[0] + g.wriF[0]) / 2 - g.hip[0]);
    need(c.A.wriN[1] <= c.A.shN[1] && c.A.wriF[1] <= c.A.shF[1], 'should start with the hands high');
    need(c.B.wriN[1] >= c.B.hip[1] - 25, 'should finish by the hip');
    need(side(c.A) !== 0 && side(c.A) === -side(c.B), 'should travel across the body');
    need(dist(c.A.hip, c.B.hip) < 1 && dist(c.A.ankN, c.B.ankN) < 1 && dist(c.A.ankF, c.B.ankF) < 1, 'hips and feet stay still');
  },
  carry: (c, need) => every(c, (g) => {
    inR(need, 'lean', vertical(g), 0, 2);
    inR(need, 'holding elbow', elbow(g, 'N'), 165, 180);
    inR(need, 'weight beside the hip', g.wriN[1] - g.hip[1], -20, 20);
    inR(need, 'shoulders level', g.shN[1] - g.shF[1], -2, 2);
  }),
  bandcurl: (c, need) => {
    every(c, (g) => {
      inR(need, 'lean', vertical(g), 0, 8);
      inR(need, 'standing knee', knee(g, 'F'), 165, 180);
      inR(need, 'working thigh off vertical', apart(sub(g.kneeN, g.hipN), [0, 1]), 0, 15);
    });
    const [cur, str] = ends(c, (g) => knee(g, 'N'));
    inR(need, 'straight knee', knee(str, 'N'), 160, 180);
    inR(need, 'curled knee', knee(cur, 'N'), 70, 100);
  },
  abduction: (c, need) => {
    every(c, (g) => {
      inR(need, 'side lean', vertical(g), 0, 4);
      inR(need, 'standing knee', knee(g, 'F'), 165, 180);
      inR(need, 'working knee', knee(g, 'N'), 160, 180);
    });
    need(dist(c.A.hip, c.B.hip) < 1, 'hips should stay put');
    inR(need, 'leg out to the side', apart(sub(c.B.ankN, c.B.hipN), [0, 1]), 20, 45);
  },
  march: (c, need) => {
    every(c, (g) => inR(need, 'lean', vertical(g), 0, 8));
    const B = c.B;
    need(B.kneeN[1] <= B.hip[1] + 8, 'knee should rise to hip height');
    inR(need, 'standing knee', knee(B, 'F'), 165, 180);
  },
  kneeelbow: (c, need) => {
    const B = c.B;
    const up: S = B.ankN[1] < B.ankF[1] ? 'N' : 'F';
    need(j(B, up).knee[1] <= B.hip[1] + 14, 'knee should rise to about hip height');
    inR(need, 'standing knee', knee(B, other(up)), 165, 180);
    need(Math.min(dist(B.elbN, j(B, up).knee), dist(B.elbF, j(B, up).knee)) <= 30, 'elbow and knee should meet');
  },
  kneecircle: (c, need) => every(c, (g) => {
    inR(need, 'lean', vertical(g), 0, 6);
    inR(need, 'standing knee', knee(g, 'F'), 165, 180);
  }),
  calf: (c, need) => {
    every(c, (g) => { inR(need, 'knee', knee(g, 'N'), 168, 180); inR(need, 'lean', vertical(g), 0, 6); });
    const [lo, hi] = ends(c, (g) => ankle(g, 'N'));
    inR(need, 'bottom ankle', ankle(lo, 'N'), 60, 95);
    need(ankle(hi, 'N') - ankle(lo, 'N') >= 25, 'should rise high onto the toes');
  },
  calfseat: (c, need) => {
    every(c, (g) => inR(need, 'knee', knee(g, 'N'), 75, 105));
    const [lo, hi] = ends(c, (g) => ankle(g, 'N'));
    need(ankle(hi, 'N') - ankle(lo, 'N') >= 22, 'should rise high onto the toes');
  },
  calfpress: (c, need) => {
    every(c, (g) => inR(need, 'knee', knee(g, 'N'), 150, 178));
    need(range(c, (g) => knee(g, 'N')) <= 4, 'knees should stay fixed');
    const [lo, hi] = ends(c, (g) => ankle(g, 'N'));
    need(ankle(hi, 'N') - ankle(lo, 'N') >= 22, 'should press through a full range');
  },
  legpress: (c, need) => {
    const [bot, top] = ends(c, (g) => knee(g, 'N'));
    inR(need, 'bottom knee', knee(bot, 'N'), 80, 105);
    inR(need, 'top knee', knee(top, 'N'), 150, 178);
    need(ang(bot.sh, bot.hip, bot.kneeN) >= 50, 'too deep: the lower back would round');
    need(range(c, lean) <= 3, 'back should stay on the pad');
  },
  legext: (c, need) => {
    need(dist(c.A.kneeN, c.B.kneeN) <= 3 && dist(c.A.hip, c.B.hip) <= 1, 'thigh should stay still');
    const [bot, top] = ends(c, (g) => knee(g, 'N'));
    inR(need, 'start knee', knee(bot, 'N'), 75, 105);
    inR(need, 'finish knee', knee(top, 'N'), 160, 180);
    every(c, (g) => inR(need, 'lean', lean(g), -25, 5));
  },
  legcurl: (c, need) => {
    need(dist(c.A.kneeN, c.B.kneeN) <= 3 && dist(c.A.hip, c.B.hip) <= 1, 'hips and thighs should stay down');
    const [cur, str] = ends(c, (g) => knee(g, 'N'));
    inR(need, 'straight knee', knee(str, 'N'), 155, 180);
    inR(need, 'curled knee', knee(cur, 'N'), 40, 100);
  },
  // Stretches and mobility.
  calfstretch: (c, need) => {
    const B = c.B, back = other(frontLeg(B));
    every(c, (g) => inR(need, 'back heel down', footAng(g, back), -4, 4));
    inR(need, 'back knee straight', knee(B, back), 170, 180);
    inR(need, 'body in line with the back leg', bodyLine(B, back), -12, 12);
    need(knee(B, frontLeg(B)) <= 160, 'front knee should bend');
    // Knee-straight ankle bend, standing: about 25° on average, less in tight calves.
    inR(need, 'back ankle bend at the stretch', shin(B, back), 12, 24);
    need(shin(c.A, back) <= shin(B, back) - 6, 'should lean in from a taller start');
  },
  anklerock: (c, need) => {
    every(c, (g) => inR(need, 'front heel down', footAng(g, 'N'), -4, 4));
    need(c.B.kneeN[0] >= c.B.toeN[0] - 4, 'knee should travel over the toes');
    // Knee-bent ankle bend, standing: about 39° on average, under 30° counts as stiff.
    inR(need, 'front shin at the end', shin(c.B, 'N'), 25, 38);
    inR(need, 'front shin at the start', shin(c.A, 'N'), -2, 12);
    every(c, (g) => inR(need, 'lean', vertical(g), 0, 20));
  },
  chest: (c, need) => {
    every(c, (g) => inR(need, 'lean', vertical(g), 0, 10));
    const x = j(c.B, 'N');
    inR(need, 'elbow at shoulder height', x.elb[1] - x.sh[1], -10, 10);
    need(x.wri[1] < x.elb[1] - 15 && Math.abs(x.wri[0] - x.elb[0]) <= 8, 'forearm should stand up the frame');
    // The arm goes behind the body by the shoulder's horizontal abduction: about 45° at most, a
    // gentle stretch near 30°. Side on, the upper arm shows sin(angle) of its length.
    const behind = (p: ReturnType<typeof between>) => deg(Math.asin(Math.min(1, p.uN ?? 1)));
    inR(need, 'arm behind the body at the stretch', behind(c.poses[c.poses.length - 1]), 20, 38);
    inR(need, 'arm behind the body at the start', behind(c.poses[0]), 0, 15);
  },
  hipflexor: (c, need) => {
    const B = c.B, f = frontLeg(B), b = other(f);
    inR(need, 'back knee', knee(B, b), 160, 180);
    need(footAng(B, b) <= -15, 'back heel should be up');
    inR(need, 'front knee', knee(B, f), 140, 180);
    every(c, (g) => inR(need, 'tall torso', vertical(g), 0, 10));
    // Hip extension averages about 17°; with the tuck a little leg angle is a full stretch.
    inR(need, 'back leg behind the torso', legBehind(B, b), 12, 28);
    need(legBehind(c.A, b) <= legBehind(B, b) - 5, 'hips should shift forward from the start');
  },
  figure4: (c, need) => {
    every(c, (g) => need(dist(g.ankN, g.kneeF) <= 14, 'ankle should rest on the other knee'));
    const [top, bot] = ends(c, lean);
    inR(need, 'start lean', vertical(top), 0, 6);
    inR(need, 'hinge', lean(bot), 12, 40);
  },
  hamstring: (c, need) => {
    every(c, (g) => inR(need, 'front knee', knee(g, 'N'), 165, 180));
    need(c.A.ankN[1] <= 165, 'heel should be up on the step');
    const [top, bot] = ends(c, lean);
    inR(need, 'start lean', vertical(top), 0, 8);
    inR(need, 'hinge', lean(bot), 20, 60);
    // Straight-leg hip flexion is 70-90° in most people; stop short of the end.
    inR(need, 'raised-leg hip flexion', hipFlexion(bot, 'N'), 55, 85);
  },
  latstretch: (c, need) => {
    const B = c.B;
    inR(need, 'arms in line with the torso', apart(sub(B.wriN, B.shN), B.u), 0, 25);
    inR(need, 'lean', lean(B), 65, 110);
    need(B.hip[0] <= Math.max(B.ankN[0], B.ankF[0]) + 5, 'hips should sit back over the feet');
    every(c, (g) => inR(need, 'knee', knee(g, 'N'), 140, 180));
  },
  wallslide: (c, need) => {
    every(c, (g) => inR(need, 'lean', vertical(g), 0, 2));
    const A = c.A, B = c.B;
    for (const s of ['N', 'F'] as S[]) {
      const a = j(A, s), b = j(B, s);
      inR(need, `goalpost elbow ${s}`, elbow(A, s), 75, 110);
      inR(need, `${s} elbow at shoulder height`, a.elb[1] - a.sh[1], -10, 10);
      need(a.wri[1] < a.elb[1], `${s}: forearm should point up`);
      need(b.wri[1] <= B.head[1] - 15, `${s}: arms should slide overhead`);
      inR(need, `top elbow ${s}`, elbow(B, s), 130, 178);
    }
  },
  rotation: (c, need) => {
    need(dist(c.A.hip, c.B.hip) < 1 && dist(c.A.ankN, c.B.ankN) < 1 && dist(c.A.ankF, c.B.ankF) < 1, 'hips and feet stay still');
    // Trunk rotation with the hips still is about 30-35° each way: shoulders seen at cos(angle).
    c.poses.slice(0, 1).concat(c.poses.slice(-1)).forEach((p) => inR(need, 'shoulder turn', deg(Math.acos(p.sw ?? 1)), 25, 40));
    every(c, (g) => inR(need, 'lean', vertical(g), 0, 2));
  },
  neck: (c, need) => {
    every(c, (g) => { inR(need, 'lean', vertical(g), 0, 2); inR(need, 'shoulders level', g.shN[1] - g.shF[1], -2, 2); });
    const t = (c.poses[c.poses.length - 1].tilt ?? 0);
    // Side-bend averages about 45°; a gentle stretch stays well inside it.
    inR(need, 'tilt', Math.abs(t), 25, 35);
    need(Math.abs(c.poses[0].tilt ?? 0) <= 2, 'should start upright');
  },
};

function pushArms(c: Ctx, need: (ok: boolean, msg: string) => void) {
  const [bot, top] = ends(c, (g) => elbow(g, 'N'));
  // Hands below and ahead of the shoulders: the body leans onto them, never lies under them.
  every(c, (g) => need(g.wriN[1] > g.shN[1] && ahead(g, g.wriN) > 0, 'hands should be under and ahead of the shoulders'));
  every(c, (g) => inR(need, 'body angle from upright', lean(g), 15, 80));
  inR(need, 'top elbow', elbow(top, 'N'), 155, 180);
  inR(need, 'bottom elbow', elbow(bot, 'N'), 60, 110);
  inR(need, 'arm square to the body at the top', apart(sub(top.wriN, top.shN), top.u), 60, 110);
}

/** Every broken rule for a drawing, universal checks first. Empty when the form is right. */
export function check(m: Move & { fam?: string; one?: boolean }): string[] {
  const out: string[] = [];
  const T = Array.from({ length: 11 }, (_, i) => i / 10);
  const poses = T.map((t) => poseAt(m.a, m.b, m.m, t));
  const fr = poses.map(solve);
  const front = m.a.v === 'f';
  const need = (ok: boolean, msg: string) => { if (!ok && !out.includes(msg)) out.push(msg); };
  fr.forEach((g, i) => {
    const p = poses[i], at = `t=${T[i]}`;
    const reach = (q: P, t?: P) => !t || dist(q, t) <= 1.5;
    need(reach(g.ankN, p.legN ? undefined : p.fN) && reach(g.ankF, p.legF ? undefined : p.fF), `${at}: a foot can't reach its spot`);
    need(reach(g.wriN, p.armN ? undefined : p.hN) && reach(g.wriF, p.armF ? undefined : p.hF), `${at}: a hand can't reach its spot`);
    const pts = [g.head, g.hip, g.kneeN, g.kneeF, g.ankN, g.ankF, g.toeN, g.toeF, g.elbN, g.elbF, g.wriN, g.wriF];
    need(pts.every((q) => q[1] <= FLOOR + 0.5), `${at}: something is below the floor`);
    if (!front) {
      for (const s of ['N', 'F'] as S[]) {
        const legFull = ((s === 'N' ? p.lN : p.lF) ?? 1) >= 0.95 && ((s === 'N' ? p.cN : p.cF) ?? 1) >= 0.95;
        const armFull = ((s === 'N' ? p.aN : p.aF) ?? 1) >= 0.95 && ((s === 'N' ? p.uN : p.uF) ?? 1) >= 0.95;
        if (legFull) need(kneeFlex(g, s) >= -3, `knee ${s} bends backward`);
        if (armFull) need(elbowFlex(g, s) >= -3, `elbow ${s} bends backward`);
      }
    } else {
      // Facing the viewer: knees track over the feet, never in toward each other.
      for (const s of ['N', 'F'] as S[]) {
        if (((s === 'N' ? p.lN : p.lF) ?? 1) < 0.95) continue;
        const x = j(g, s);
        if (x.ank[1] < 160) continue; // a lifted leg
        const line = x.hip[0] + ((x.ank[0] - x.hip[0]) * (x.knee[1] - x.hip[1])) / (x.ank[1] - x.hip[1] || 1);
        need(s === 'N' ? x.knee[0] <= line + 2 : x.knee[0] >= line - 2, `knee ${s} caves in`);
      }
    }
  });
  const rule = m.fam ? RULES[m.fam] : undefined;
  if (!rule) { out.push(`no form rules for family "${m.fam}"`); return out; }
  const arms: S[] = m.one ? ['N'] : (['N', 'F'] as S[]).filter((s) => full({ poses } as Ctx, s));
  rule({ m, fr, A: fr[0], B: fr[fr.length - 1], arms: arms.length ? arms : ['N'], poses }, need);
  return out;
}
