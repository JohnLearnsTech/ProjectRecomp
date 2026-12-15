// The exercise drawings in the app: an animated player and a still thumbnail. Every frame is
// worked out on the UI thread (Reanimated): one clock, the pose solved once per frame, and each
// shape's props from that pose. With reduce motion on, the player shows the end position.
//
// Cost on a phone: every frame of a playing demo redraws the whole drawing natively, so a demo
// plays a few reps at 30 frames a second and stops, and never runs while its screen is hidden
// or the app is in the background. Thumbnails are worked out once per move and colour scheme,
// and wait until a screen has finished opening before they're drawn.
import { memo, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, AppState, Text, View } from 'react-native';
import { Pressable } from './Press';
import { useIsFocused } from 'expo-router';
import R, { runOnJS, useAnimatedProps, useDerivedValue, useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { moveFor } from '../lib/moves/library';
import { phase, poseAt, solve, type Geo } from '../lib/moves/rig';
import { build, colorsFrom, fitY, type Colors, type El, type Move } from '../lib/moves/scene';
import { font, useTheme } from '../lib/theme';

const AN = { line: R.createAnimatedComponent(Line), circle: R.createAnimatedComponent(Circle), rect: R.createAnimatedComponent(Rect), path: R.createAnimatedComponent(Path) } as const;
const ST = { line: Line, circle: Circle, rect: Rect, path: Path } as const;

export const hasDrawing = (name: string) => moveFor(name) != null;

const palettes = new Map<string, Colors>();
function useColors() {
  const { c, dark } = useTheme('train');
  const key = `${c.cat.train.fill}|${c.ink}|${c.surface}|${dark}`;
  let col = palettes.get(key);
  if (!col) palettes.set(key, (col = colorsFrom(c.cat.train.fill, c.ink, c.surface, dark)));
  return col;
}

/** A thumbnail's shapes, end pose and crop, worked out once per move and palette. */
type ThumbData = { els: El[]; g: Geo; dy: number; box: string };
const thumbs = new WeakMap<Move, Map<Colors, ThumbData>>();
function thumbData(m: Move, col: Colors): ThumbData {
  let byCol = thumbs.get(m);
  if (!byCol) thumbs.set(m, (byCol = new Map()));
  let t = byCol.get(col);
  if (t) return t;
  const g = solve(m.b), dy = fitY(m, (x) => solve(poseAt(m.a, m.b, m.m, x)));
  const pts = [g.head, g.hip, g.kneeN, g.kneeF, g.ankN, g.ankF, g.toeN, g.toeF, g.wriN, g.wriF, g.elbN, g.elbF];
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1] + dy);
  const x0 = Math.min(...xs) - 14, x1 = Math.max(...xs) + 14, y0 = Math.min(...ys) - 14, y1 = Math.max(...ys) + 12;
  const sz = Math.max(x1 - x0, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  t = { els: build(m, col, false), g, dy, box: `${cx - sz / 2} ${cy - sz / 2} ${sz} ${sz}` };
  byCol.set(col, t);
  return t;
}

/** False while the app is in the background. */
function useAppActive() {
  const [on, setOn] = useState(AppState.currentState !== 'background');
  useEffect(() => { const sub = AppState.addEventListener('change', (st) => setOn(st === 'active')); return () => sub.remove(); }, []);
  return on;
}

/** True once the screen has drawn its first frame and the phone is idle, so thumbnails don't
 * hold up a screen as it opens. All of a screen's thumbnails arrive in one render. */
let settleWaiters: (() => void)[] = [];
function whenIdle(f: () => void) {
  settleWaiters.push(f);
  if (settleWaiters.length > 1) return;
  const run = () => { const w = settleWaiters; settleWaiters = []; w.forEach((x) => x()); };
  requestAnimationFrame(() => (typeof requestIdleCallback === 'function' ? requestIdleCallback(run, { timeout: 300 }) : setTimeout(run, 60)));
}
function useSettled() {
  const [ok, setOk] = useState(false);
  useEffect(() => { let live = true; whenIdle(() => live && setOk(true)); return () => { live = false; }; }, []);
  return ok;
}

function useReduceMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setR).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setR);
    return () => sub.remove();
  }, []);
  return r;
}

function StaticEl({ e, g }: { e: El; g: Geo }) {
  const C = ST[e.t] as React.ComponentType<Record<string, unknown>>;
  return <C {...e.a} {...(e.d ? e.d(g) : {})} />;
}

function AnimEl({ e, geo }: { e: El; geo: SharedValue<Geo> }) {
  const d = e.d;
  const props = useAnimatedProps(() => (d ? d(geo.value) : {}));
  if (!d) { const C = ST[e.t] as React.ComponentType<Record<string, unknown>>; return <C {...e.a} />; }
  const C = AN[e.t] as unknown as React.ComponentType<Record<string, unknown>>;
  return <C {...e.a} animatedProps={props} />;
}

const REPS = 3, FRAME_MS = 33;

function Player({ m, active, onDone }: { m: Move; active: boolean; onDone: () => void }) {
  const col = useColors();
  const els = useMemo(() => build(m, col), [m, col]);
  const dy = useMemo(() => fitY(m, (x) => solve(poseAt(m.a, m.b, m.m, x))), [m]);
  const { a, b, m: mid } = m, hold = m.hold ?? 0.12, ms = (m.dur ?? 3) * 1000;
  // The clock steps at about 30 frames a second: each step redraws the drawing natively, and a
  // figure moving this slowly looks the same at half the rate.
  const t = useSharedValue(0), acc = useSharedValue(0), reps = useSharedValue(0);
  const clock = useFrameCallback((f) => {
    'worklet';
    acc.value += Math.min(100, f.timeSincePreviousFrame ?? 16);
    if (acc.value < FRAME_MS) return;
    let nt = t.value + acc.value / ms;
    acc.value = 0;
    if (nt >= 1) {
      nt -= 1;
      reps.value += 1;
      if (reps.value >= REPS) { t.value = 0; reps.value = 0; runOnJS(onDone)(); return; }
    }
    t.value = nt;
  }, false);
  useEffect(() => { clock.setActive(active); return () => clock.setActive(false); }, [active, clock]);
  const geo = useDerivedValue(() => solve(poseAt(a, b, mid, phase(t.value, hold))));
  return (
    <Svg viewBox="0 0 300 200" width="100%" height="100%">
      <Rect width={300} height={200} fill={col.bg} />
      <G transform={`translate(0 ${dy})`}>{els.map((e, i) => <AnimEl key={i} e={e} geo={geo} />)}</G>
    </Svg>
  );
}

function Still({ m }: { m: Move }) {
  const col = useColors();
  const els = useMemo(() => build(m, col), [m, col]);
  const g = useMemo(() => solve(m.b), [m]);
  const dy = useMemo(() => fitY(m, (x) => solve(poseAt(m.a, m.b, m.m, x))), [m]);
  return (
    <Svg viewBox="0 0 300 200" width="100%" height="100%">
      <Rect width={300} height={200} fill={col.bg} />
      <G transform={`translate(0 ${dy})`}>{els.map((e, i) => <StaticEl key={i} e={e} g={g} />)}</G>
    </Svg>
  );
}

const Thumb = memo(function Thumb({ m }: { m: Move }) {
  const col = useColors();
  const { els, g, dy, box } = thumbData(m, col);
  return (
    <Svg viewBox={box} width="100%" height="100%">
      <Rect x={-300} y={-300} width={900} height={800} fill={col.bg} />
      <G transform={`translate(0 ${dy})`}>{els.map((e, i) => <StaticEl key={i} e={e} g={g} />)}</G>
    </Svg>
  );
});

/** The animated demonstration: a few reps, then it waits for a tap. Null when there is no drawing. */
export function MovePlayer({ name }: { name: string }) {
  const m = moveFor(name);
  const reduce = useReduceMotion(), focused = useIsFocused(), appOn = useAppActive();
  const [play, setPlay] = useState(true);
  if (!m) return null;
  if (reduce) return <View style={{ aspectRatio: 1.5, borderRadius: 14, overflow: 'hidden' }} accessibilityLabel={`${name}, drawn at the end of the movement`}><Still m={m} /></View>;
  return (
    <Pressable onPress={() => setPlay(!play)} accessibilityLabel={`${name}: ${play ? 'pause' : 'play'} the demonstration`}
      style={{ aspectRatio: 1.5, borderRadius: 14, overflow: 'hidden' }}>
      <Player m={m} active={play && focused && appOn} onDone={() => setPlay(false)} />
      {!play && (
        <View style={{ position: 'absolute', right: 8, bottom: 8, borderRadius: 999, backgroundColor: '#000000aa', paddingHorizontal: 10, paddingVertical: 4 }}>
          <Text style={{ fontFamily: font.semibold, fontSize: 11, color: '#fff' }}>Tap to play</Text>
        </View>
      )}
    </Pressable>
  );
}

/** A still of the movement, cropped to the figure, for a list row. Null when there is no drawing. */
export const MoveThumb = memo(function MoveThumb({ name, size = 46 }: { name: string; size?: number }) {
  const m = moveFor(name);
  const settled = useSettled();
  if (!m) return null;
  return (
    <View style={{ width: size, height: size, borderRadius: 10, overflow: 'hidden' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {settled && <Thumb m={m} />}
    </View>
  );
});
