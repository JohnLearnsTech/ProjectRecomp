// The exercise drawings in the app: an animated player and a still thumbnail. Every frame is
// worked out on the UI thread (Reanimated): one shared clock, the pose solved once per frame, and
// each shape's props from that pose. With reduce motion on, the player shows the end position.
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Pressable, Text, View } from 'react-native';
import R, { cancelAnimation, Easing, useAnimatedProps, useDerivedValue, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { moveFor } from '../lib/moves/library';
import { phase, poseAt, solve, type Geo } from '../lib/moves/rig';
import { build, colorsFrom, fitY, type El, type Move } from '../lib/moves/scene';
import { font, useTheme } from '../lib/theme';

const AN = { line: R.createAnimatedComponent(Line), circle: R.createAnimatedComponent(Circle), rect: R.createAnimatedComponent(Rect), path: R.createAnimatedComponent(Path) } as const;
const ST = { line: Line, circle: Circle, rect: Rect, path: Path } as const;

export const hasDrawing = (name: string) => moveFor(name) != null;

function useColors() {
  const { c, dark } = useTheme('train');
  return useMemo(() => colorsFrom(c.cat.train.fill, c.ink, c.surface, dark), [c, dark]);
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

function Player({ m, playing }: { m: Move; playing: boolean }) {
  const col = useColors();
  const els = useMemo(() => build(m, col), [m, col]);
  const dy = useMemo(() => fitY(m, (t) => solve(poseAt(m.a, m.b, m.m, t))), [m]);
  const t = useSharedValue(0);
  const { a, b, m: mid } = m, hold = m.hold ?? 0.12, ms = (m.dur ?? 3) * 1000;
  useEffect(() => {
    if (!playing) { cancelAnimation(t); return; }
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration: ms, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(t);
  }, [playing, ms, t]);
  const geo = useDerivedValue(() => solve(poseAt(a, b, mid, phase(t.value, hold))));
  return (
    <Svg viewBox="0 0 300 200" width="100%" height="100%">
      <Rect width={300} height={200} fill={col.bg} />
      <G transform={`translate(0 ${dy})`}>{els.map((e, i) => <AnimEl key={i} e={e} geo={geo} />)}</G>
    </Svg>
  );
}

function Still({ m, room = true, crop }: { m: Move; room?: boolean; crop?: boolean }) {
  const col = useColors();
  const g = useMemo(() => solve(m.b), [m]);
  const els = useMemo(() => build(m, col, room), [m, col, room]);
  const dy = useMemo(() => fitY(m, (t) => solve(poseAt(m.a, m.b, m.m, t))), [m]);
  // A thumbnail crops to a square around the figure.
  const box = useMemo(() => {
    if (!crop) return '0 0 300 200';
    const pts = [g.head, g.hip, g.kneeN, g.kneeF, g.ankN, g.ankF, g.toeN, g.toeF, g.wriN, g.wriF, g.elbN, g.elbF];
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1] + dy);
    const x0 = Math.min(...xs) - 14, x1 = Math.max(...xs) + 14, y0 = Math.min(...ys) - 14, y1 = Math.max(...ys) + 12;
    const s = Math.max(x1 - x0, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    return `${cx - s / 2} ${cy - s / 2} ${s} ${s}`;
  }, [crop, g, dy]);
  return (
    <Svg viewBox={box} width="100%" height="100%">
      <Rect x={-300} y={-300} width={900} height={800} fill={col.bg} />
      <G transform={`translate(0 ${dy})`}>{els.map((e, i) => <StaticEl key={i} e={e} g={g} />)}</G>
    </Svg>
  );
}

/** The animated demonstration, tap to pause. Null when the exercise has no drawing. */
export function MovePlayer({ name }: { name: string }) {
  const m = moveFor(name);
  const reduce = useReduceMotion();
  const [play, setPlay] = useState(true);
  if (!m) return null;
  if (reduce) return <View style={{ aspectRatio: 1.5, borderRadius: 14, overflow: 'hidden' }} accessibilityLabel={`${name}, drawn at the end of the movement`}><Still m={m} /></View>;
  return (
    <Pressable onPress={() => setPlay(!play)} accessibilityLabel={`${name}: ${play ? 'pause' : 'play'} the demonstration`}
      style={{ aspectRatio: 1.5, borderRadius: 14, overflow: 'hidden' }}>
      <Player m={m} playing={play} />
      {!play && (
        <View style={{ position: 'absolute', right: 8, bottom: 8, borderRadius: 999, backgroundColor: '#000000aa', paddingHorizontal: 10, paddingVertical: 4 }}>
          <Text style={{ fontFamily: font.semibold, fontSize: 11, color: '#fff' }}>Paused · tap to play</Text>
        </View>
      )}
    </Pressable>
  );
}

/** A still of the movement, cropped to the figure, for a list row. Null when there is no drawing. */
export function MoveThumb({ name, size = 46 }: { name: string; size?: number }) {
  const m = moveFor(name);
  if (!m) return null;
  return <View style={{ width: size, height: size, borderRadius: 10, overflow: 'hidden' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Still m={m} room={false} crop /></View>;
}
