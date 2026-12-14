// The Landscape look's living background, painted rather than drawn: a sky, distant ridges, a
// drifting band of mist, rolling hills and a meadow (layers painted by scripts/make-scenes.py),
// with the real sky over Bangalore on top: the bright stars and constellations where they truly
// are right now, and the moon in its true place and phase.
//
// It moves slowly. Stars brighten and fade over seconds, the mist drifts over minutes, the layers
// shift a little as the phone tilts (deeper layers less), and a change of light crossfades over
// several seconds. All of it runs on the UI thread (the native driver, and Reanimated for the
// tilt), so scrolling never waits on it and JavaScript never sits between the phone and the sky.
import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import R, { SensorType, useAnimatedSensor, useAnimatedStyle, useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Mask, Path, Polyline } from 'react-native-svg';
import { altAz, moon as moonAt, PLACE } from '../domain/astro';
import skyJson from '../domain/data/sky.json';
import scenes from '../../assets/scenes/scenes.json';
import { seeded, type Phase } from '../lib/scene';

type Light = 'dawn' | 'day' | 'dusk' | 'night' | 'train';
const lightOf = (p: Phase): Light => (p === 'sunrise' ? 'train' : p);
const ART: Record<Light, Record<'sky' | 'far' | 'mist' | 'mid' | 'near', number>> = {
  dawn: { sky: require('../../assets/scenes/dawn-sky.webp'), far: require('../../assets/scenes/dawn-far.webp'), mist: require('../../assets/scenes/dawn-mist.webp'), mid: require('../../assets/scenes/dawn-mid.webp'), near: require('../../assets/scenes/dawn-near.webp') },
  day: { sky: require('../../assets/scenes/day-sky.webp'), far: require('../../assets/scenes/day-far.webp'), mist: require('../../assets/scenes/day-mist.webp'), mid: require('../../assets/scenes/day-mid.webp'), near: require('../../assets/scenes/day-near.webp') },
  dusk: { sky: require('../../assets/scenes/dusk-sky.webp'), far: require('../../assets/scenes/dusk-far.webp'), mist: require('../../assets/scenes/dusk-mist.webp'), mid: require('../../assets/scenes/dusk-mid.webp'), near: require('../../assets/scenes/dusk-near.webp') },
  night: { sky: require('../../assets/scenes/night-sky.webp'), far: require('../../assets/scenes/night-far.webp'), mist: require('../../assets/scenes/night-mist.webp'), mid: require('../../assets/scenes/night-mid.webp'), near: require('../../assets/scenes/night-near.webp') },
  train: { sky: require('../../assets/scenes/train-sky.webp'), far: require('../../assets/scenes/train-far.webp'), mist: require('../../assets/scenes/train-mist.webp'), mid: require('../../assets/scenes/train-mid.webp'), near: require('../../assets/scenes/train-near.webp') },
};
const SKY = skyJson as unknown as { stars: [number, number, number, number][]; lines: [string, [number, number][]][] };
const AW = scenes.w, AH = scenes.h;
/** How far each layer reaches past the screen's edges, so a tilt never shows a gap. */
// Layers reach past the screen's edges by this much, so the deepest shift never shows an edge.
const OVER = 52;
/** How far each layer moves at full tilt, in points: the nearer, the more. Vertical moves are smaller. */
const DEPTH = { sky: 6, stars: 12, far: 18, mist: 24, mid: 32, near: 46 };
const VY = 0.45;

// ── Motion helpers ──
let reduce = false;
AccessibilityInfo.isReduceMotionEnabled().then((v) => { reduce = v; }).catch(() => {});

// A screen pushed over the tabs (a workout, Me) brings its own sky, and the one underneath is
// hidden. Only the top-most sky moves: the one below stops its animations and the tilt sensor,
// so the phone isn't drawing two skies every frame.
const stage: object[] = [];
const stageSubs = new Set<() => void>();
const restage = () => stageSubs.forEach((f) => f());
function useStage() {
  const id = useRef({}).current;
  useEffect(() => { stage.push(id); restage(); return () => { stage.splice(stage.indexOf(id), 1); restage(); }; }, [id]);
  return id;
}
/** Runs start() while this scene is the top one, and its cleanup when it stops being so. */
function useWhileOnTop(id: object, start: () => (() => void) | void, deps: unknown[]) {
  useEffect(() => {
    if (reduce) return;
    let stop: (() => void) | void | null = null, on = false;
    const check = () => {
      const top = stage[stage.length - 1] === id;
      if (top && !on) { on = true; stop = start(); } else if (!top && on) { on = false; stop?.(); stop = null; }
    };
    stageSubs.add(check); check();
    return () => { stageSubs.delete(check); if (on) stop?.(); };
  }, [id, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
}

function Breathe({ stageId, ms, delay, lo = 0.3, children }: { stageId: object; ms: number; delay: number; lo?: number; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(reduce ? 0.8 : lo)).current;
  useWhileOnTop(stageId, () => {
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(v, { toValue: 1, duration: ms / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(v, { toValue: lo, duration: ms / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [v, ms, delay, lo]);
  // The drawing is cached as a GPU texture, so a change of opacity is cheap: without it Android
  // redraws the whole full-screen layer off-screen on every frame of the fade.
  return <Animated.View pointerEvents="none" renderToHardwareTextureAndroid style={[StyleSheet.absoluteFill, { opacity: v }]}>{children}</Animated.View>;
}

/** The phone's tilt, as two values from -1 to 1, kept entirely on the UI thread.
 * The rotation sensor writes straight into a shared value at the screen's own refresh rate, and a
 * frame callback eases the sky toward it on every frame (90 and 120 Hz screens included). Nothing
 * passes through JavaScript, so a busy moment in the app can't make the sky step or stall.
 * Where the phone is held counts as level and follows the hold slowly (about 8 s), so a tilt
 * stays a tilt but a new resting angle settles. Off on the web and with reduce-motion on. */
const RANGE = 0.3; // radians of tilt (about 17°) for the full shift
const EASE_MS = 70; // how far the sky trails the hand: enough to take out the sensor's shake
type Tilt = { x: SharedValue<number>; y: SharedValue<number> };
function useTilt(stageId: object) {
  const x = useSharedValue(0), y = useSharedValue(0);
  const [on, setOn] = useState(false);
  useWhileOnTop(stageId, () => { setOn(true); return () => setOn(false); }, []);
  return { tilt: useMemo(() => ({ x, y }), [x, y]), on: on && Platform.OS !== 'web' };
}

/** Mounted only while its sky is the top one, so the sensor is off for a sky that's hidden. */
function TiltDriver({ x, y }: Tilt) {
  const rot = useAnimatedSensor(SensorType.ROTATION, { interval: 'auto' });
  const bx = useSharedValue(0), by = useSharedValue(0), seeded = useSharedValue(false);
  useFrameCallback((f) => {
    'worklet';
    const v = rot.sensor.value;
    if (v.roll === 0 && v.pitch === 0 && v.yaw === 0) return; // no reading yet
    const dt = Math.min(100, f.timeSincePreviousFrame ?? 16);
    if (!seeded.value) { bx.value = v.roll; by.value = v.pitch; seeded.value = true; }
    const follow = dt / 8000;
    bx.value += (v.roll - bx.value) * follow;
    by.value += (v.pitch - by.value) * follow;
    const tx = Math.max(-1, Math.min(1, (v.roll - bx.value) / RANGE));
    const ty = Math.max(-1, Math.min(1, (v.pitch - by.value) / RANGE));
    const a = 1 - Math.exp(-dt / EASE_MS);
    // Still phone, still sky: no write, so the layers aren't restyled for nothing.
    const dx = (tx - x.value) * a, dy = (ty - y.value) * a;
    if (Math.abs(dx) > 0.0002) x.value += dx;
    if (Math.abs(dy) > 0.0002) y.value += dy;
  });
  return null;
}

/** A layer that moves with the tilt, k points at full tilt (less vertically). */
function Shift({ tilt, k, style, children }: { tilt: Tilt; k: number; style: ViewStyle; children: ReactNode }) {
  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: -k * tilt.x.value }, { translateY: -k * VY * tilt.y.value }] }));
  return <R.View pointerEvents="none" style={[style, moved]}>{children}</R.View>;
}

// ── The real sky ──
/** Where the sky is looked at: the stretch of horizon with the most bright stars above it. */
function project(now: Date, W: number, horizonY: number) {
  const vis = SKY.stars.map(([ra, dec, mag, bv]) => ({ ...altAz(ra, dec, now), mag, bv }));
  let best = 180, score = -1;
  for (let c = 0; c < 360; c += 30) {
    let s = 0; vis.forEach((v) => { const d = Math.abs(((v.az - c + 540) % 360) - 180); if (v.alt > 12 && v.alt < 75 && d < 55) s += Math.pow(2.5, 3 - v.mag); });
    if (s > score) { score = s; best = c; }
  }
  const FOV = 110, TOP = 80;
  const X = (az: number) => W / 2 + (((az - best + 540) % 360) - 180) / (FOV / 2) * (W / 2);
  const Y = (alt: number) => horizonY - (alt / TOP) * (horizonY - 30);
  const pos = (az: number, alt: number) => ({ x: X(az), y: Y(alt), ok: alt > 0.5 && Math.abs(((az - best + 540) % 360) - 180) < FOV / 2 + 4 });
  const stars = vis.map((v) => ({ ...pos(v.az, v.alt), r: Math.max(0.6, 3.0 - 0.5 * v.mag), mag: v.mag, bv: v.bv })).filter((s) => s.ok);
  const lines = SKY.lines.map(([, pts]) => pts.map(([ra, dec]) => { const a = altAz(ra, dec, now); return pos(a.az, a.alt); }))
    .filter((pl) => pl.every((p) => p.ok)).map((pl) => pl.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));
  const m = moonAt(now), ma = altAz(m.ra, m.dec, now), mp = pos(ma.az, ma.alt);
  return { stars, lines, moon: { ...mp, lit: m.lit, waxing: m.waxing }, facing: best };
}
/** Many small dots drawn as one path, one drawing object per shade instead of one per dot: a night
 * sky has about a thousand, and building that many objects froze a screen for a moment as it opened. */
type Dot = { x: number; y: number; r: number; fill: string; o: number };
function dotPaths(dots: Dot[]) {
  const by = new Map<string, { fill: string; o: number; d: string[] }>();
  for (const p of dots) {
    const o = Math.round(p.o * 20) / 20; if (o <= 0) continue;
    const k = p.fill + o; let b = by.get(k); if (!b) by.set(k, (b = { fill: p.fill, o, d: [] }));
    const r = +p.r.toFixed(2);
    b.d.push(`M${(p.x - r).toFixed(1)} ${p.y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`);
  }
  return [...by.values()].map((b) => ({ fill: b.fill, o: b.o, d: b.d.join('') }));
}
const tint = (bv: number) => (bv < 0 ? '#DCE6FF' : bv < 0.5 ? '#F4F6FF' : bv < 1 ? '#FFF6E6' : '#FFE3C4');

export type SceneProps = { phase: Phase; habits?: { met: boolean }[]; fullMoon?: boolean; quiet?: { w: number; h: number } };

function Layers({ stageId, light, W, H, tilt, now, habits, fullMoon }: { stageId: object; light: Light; W: number; H: number; tilt: Tilt; now: Date; habits: { met: boolean }[]; fullMoon: boolean }) {
  const scale = W / AW, artH = AH * scale, horizonY = H - (1 - scenes.horizon) * artH;
  const at = (top: number) => H - (1 - top) * artH;
  const L = scenes.layers[light] as Record<string, number>;
  const dark = light === 'night' || light === 'train' || light === 'dusk';
  const sky = useMemo(() => (dark ? project(now, W, horizonY) : null), [dark, now, W, horizonY]);
  const drift = useRef(new Animated.Value(0)).current;
  useWhileOnTop(stageId, () => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(drift, { toValue: 1, duration: 50000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(drift, { toValue: 0, duration: 50000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [drift]);
  const img = (src: number, top: number, k: number, drifts?: boolean) => (
    <Shift tilt={tilt} k={k} style={{ position: 'absolute', left: -OVER, top: at(top), width: W + OVER * 2, height: (1 - top) * artH + 24 }}>
      <Animated.View style={[StyleSheet.absoluteFill, drifts && { transform: [{ translateX: Animated.multiply(drift, 26) }] }]}>
        <Image source={src} style={{ width: '100%', height: '100%' }} resizeMode="stretch" fadeDuration={0} />
      </Animated.View>
    </Shift>
  );
  // Stars thin out over the top-left, where screens put their words.
  const quiet = (x: number, y: number) => (x < W * 0.8 && y < 290 ? 0.22 : 1);
  // Three twinkling groups of stars, each with a soft halo round the brightest.
  const groups = useMemo(() => !sky ? [] : [0, 1, 2].map((g) => dotPaths(sky.stars.filter((_, i) => i % 3 === g).flatMap((s) => {
    const o = quiet(s.x, s.y) * Math.min(1, 1.25 - s.mag * 0.15), fill = tint(s.bv);
    const core = { x: s.x, y: s.y, r: s.r, fill, o };
    return s.mag < 1.6 ? [{ x: s.x, y: s.y, r: s.r * 3.2, fill, o: o * 0.12 }, core] : [core];
  }))), [sky]); // eslint-disable-line react-hooks/exhaustive-deps
  const dust = useMemo(() => {
    if (!dark) return [];
    const r = seeded(7), out: { x: number; y: number; r: number; o: number }[] = [];
    for (let i = 0; i < 420; i++) {
      const x = r() * W, y = r() * horizonY * 0.98;
      // Denser near the band of the Milky Way painted into the sky.
      const t = x / W, band = y / H - (0.08 + 0.42 * t + 0.16 * t * t);
      if (Math.abs(band) > 0.12 && r() < 0.55) continue;
      out.push({ x, y, r: 0.35 + r() * 0.45, o: (0.25 + r() * 0.4) * quiet(x, y) * Math.min(1, (horizonY - y) / 120) });
    }
    return dotPaths(out.map((d) => ({ ...d, fill: '#DDE3F5' })));
  }, [dark, W, H, horizonY]);
  const mr = 20, m = sky?.moon;
  const lit = fullMoon ? 1 : m?.lit ?? 0;
  return (
    <View style={StyleSheet.absoluteFill}>
      <Shift tilt={tilt} k={DEPTH.sky} style={{ position: 'absolute', left: -OVER, top: -OVER, width: W + OVER * 2, height: H + OVER * 2 }}>
        <Image source={ART[light].sky} style={{ width: '100%', height: '100%' }} resizeMode="stretch" fadeDuration={0} />
      </Shift>
      {sky && (
        <Shift tilt={tilt} k={DEPTH.stars} style={StyleSheet.absoluteFill}>
          <Svg width={W} height={H}>
            <G stroke="#C9D3F2" strokeOpacity={0.055} strokeWidth={0.6} fill="none">{sky.lines.map((pts, i) => <Polyline key={i} points={pts} />)}</G>
            {m?.ok && (
              <G>
                <Defs><Mask id="mp"><Circle cx={m.x} cy={m.y} r={mr} fill="#fff" />{lit < 0.98 && <Circle cx={m.x + (m.waxing ? -1 : 1) * 2 * mr * lit} cy={m.y} r={mr} fill="#000" />}</Mask></Defs>
                <Circle cx={m.x} cy={m.y} r={mr * 2.4} fill="#F1EBD2" opacity={0.05} />
                <Circle cx={m.x} cy={m.y} r={mr} fill="#283055" opacity={0.55} />
                <Circle cx={m.x} cy={m.y} r={mr} fill="#F3EDD6" mask="url(#mp)" />
              </G>
            )}
          </Svg>
          <Svg width={W} height={H} style={StyleSheet.absoluteFill}>{dust.map((p, i) => <Path key={i} d={p.d} fill={p.fill} opacity={p.o} />)}</Svg>
          {groups.map((grp, gi) => (
            <Breathe key={gi} stageId={stageId} ms={[7000, 9000, 6000][gi]} delay={[0, 2400, 4200][gi]} lo={0.45}>
              <Svg width={W} height={H}>{grp.map((p, i) => <Path key={i} d={p.d} fill={p.fill} opacity={p.o} />)}</Svg>
            </Breathe>
          ))}
        </Shift>
      )}
      {img(ART[light].far, L.far, DEPTH.far)}
      {img(ART[light].mist, L.mist, DEPTH.mist, true)}
      {img(ART[light].mid, L.mid, DEPTH.mid)}
      {img(ART[light].near, L.near, DEPTH.near)}
      {(light === 'dawn' || light === 'day') && habits.length > 0 && (
        <Shift tilt={tilt} k={DEPTH.near} style={StyleSheet.absoluteFill}>
          <Svg width={W} height={H}>
            {habits.slice(0, 6).map((f, i) => {
              const x = W * (0.12 + i * (0.76 / Math.max(1, habits.slice(0, 6).length - 1 || 1))), y = at(L.near) + 30, top = y - 30;
              return (
                <G key={i}>
                  <Path d={`M${x} ${y} Q${x - 2} ${y - 16} ${x + 2} ${top}`} stroke="#3E6338" strokeWidth={1.6} fill="none" />
                  {f.met ? <G>{[0, 72, 144, 216, 288].map((a) => <Circle key={a} cx={x + 2 + 5 * Math.sin((a * Math.PI) / 180)} cy={top - 5 * Math.cos((a * Math.PI) / 180)} r={4.2} fill="#F7F4EC" />)}<Circle cx={x + 2} cy={top} r={3.3} fill="#E7B84A" /></G>
                    : <Circle cx={x + 2} cy={top - 3} r={3} fill="#86A57F" />}
                </G>
              );
            })}
          </Svg>
        </Shift>
      )}
      {dark && habits.some((h) => h.met) && (
        <Breathe stageId={stageId} ms={8000} delay={1000} lo={0.1}>
          <Svg width={W} height={H}>{habits.filter((h) => h.met).slice(0, 8).map((_, i) => <Circle key={i} cx={W * (0.12 + 0.1 * i)} cy={at(L.mid) + 12 + (i % 3) * 10} r={1.7} fill="#F6E7A8" />)}</Svg>
        </Breathe>
      )}
    </View>
  );
}

function SceneImpl({ phase, habits = [], fullMoon = false }: SceneProps) {
  const { width: W, height: H } = useWindowDimensions();
  const stageId = useStage();
  const { tilt, on } = useTilt(stageId);
  const light = lightOf(phase);
  // The real sky moves slowly; redraw it every ten minutes.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 600000); return () => clearInterval(t); }, []);
  // A change of light crossfades: the old scene stays underneath and fades out over six seconds.
  const [prev, setPrev] = useState<Light | null>(null);
  const cur = useRef(light), fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (cur.current === light) return;
    setPrev(cur.current); cur.current = light; fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: reduce ? 0 : 6000, easing: Easing.inOut(Easing.quad), useNativeDriver: true }).start(() => setPrev(null));
  }, [light, fade]);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#03060F' }]}>
      {on && <TiltDriver x={tilt.x} y={tilt.y} />}
      {prev && <Layers stageId={stageId} light={prev} W={W} H={H} tilt={tilt} now={now} habits={habits} fullMoon={fullMoon} />}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]}>
        <Layers stageId={stageId} light={light} W={W} H={H} tilt={tilt} now={now} habits={habits} fullMoon={fullMoon} />
      </Animated.View>
    </View>
  );
}

/** Redrawn only when the light, a habit's state or the goal changes. */
export const Scene = memo(SceneImpl, (a, b) => a.phase === b.phase && a.fullMoon === b.fullMoon
  && (a.habits ?? []).map((h) => (h.met ? 1 : 0)).join() === (b.habits ?? []).map((h) => (h.met ? 1 : 0)).join());
export { PLACE };
