// The Landscape look's living background: a sky for the time of day over a meadow or mountains.
// Progress lives in the scene: the moon fills as the goal nears, one flower per habit opens when
// it is met, fireflies at night are the habits done. Stars keep clear of the top left, where
// screens put their words, so text never sits on a starfield.
import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Mask, Path, Rect, Stop } from 'react-native-svg';
import { seeded, type Phase } from '../lib/scene';

const AG = Animated.createAnimatedComponent(G);

const SKIES: Record<Phase, [string, number][]> = {
  night: [['#03060F', 0], ['#0A1330', 0.55], ['#1B2752', 0.82], ['#2A3360', 1]],
  dusk: [['#14163A', 0], ['#2E2F63', 0.42], ['#7A5378', 0.68], ['#D48A72', 0.86]],
  dawn: [['#8FA9CE', 0], ['#C7D4E4', 0.45], ['#F1DCC6', 0.7], ['#F6D2AE', 0.84]],
  day: [['#A9C3E0', 0], ['#D6E3EF', 0.55], ['#EEF1EA', 0.84]],
  sunrise: [['#FFF1DC', 0], ['#FFD7A3', 0.55], ['#FF9F6E', 0.84]],
};
const HILLS: Record<Phase, [string, string, string]> = {
  night: ['#141B33', '#0D1326', '#05080F'],
  dusk: ['#3E3157', '#251E3D', '#16122A'],
  dawn: ['#A9BFA2', '#86A57F', '#5C8756'],
  day: ['#B7CBA9', '#93B184', '#6E9A62'],
  sunrise: ['#8E5F78', '#553A5E', '#2E2140'],
};

/** A twinkling layer: one group of stars fading between dim and bright on its own beat. */
function useTwinkle(ms: number, delay: number) {
  const v = useRef(new Animated.Value(0.35)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(v, { toValue: 1, duration: ms / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      Animated.timing(v, { toValue: 0.35, duration: ms / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [v, ms, delay]);
  return v;
}

export type SceneProps = { phase: Phase; moon?: number; habits?: { met: boolean }[] };

export function Scene({ phase, moon = 0, habits = [] }: SceneProps) {
  const { width: W, height: H } = useWindowDimensions();
  const t1 = useTwinkle(3200, 0), t2 = useTwinkle(4600, 1100), t3 = useTwinkle(2400, 600);
  const dark = phase === 'night' || phase === 'dusk';

  const g = useMemo(() => {
    const r = seeded(7);
    // Stars: denser to the right and lower down; the top-left (title, lead line) stays clear.
    const stars: { x: number; y: number; r: number; k: number }[] = [];
    while (stars.length < 90) {
      const x = r() * W, y = r() * H * 0.68, rr = [0.6, 0.7, 0.8, 1, 1.2, 1.5][Math.floor(r() * 6)];
      if (y < 300 && x < W * 0.78) continue;
      stars.push({ x, y, r: rr, k: Math.floor(r() * 4) });
    }
    // The meadow: a far hill, a near hill and grass along the nearest ridge.
    const base = H * 0.84, far = H * 0.76, mid = H * 0.8;
    const ridge = (x: number) => base - 18 * Math.sin((x / W) * Math.PI * 1.2 + 0.3);
    let grass = `M0 ${H} L0 ${ridge(0).toFixed(0)}`;
    const gr = seeded(3);
    for (let x = 0; x < W;) {
      const y = ridge(x), h = 6 + gr() * 10, w = 2 + gr() * 2;
      grass += ` L${x.toFixed(0)} ${y.toFixed(0)} L${(x + w / 2 + gr() * 4 - 2).toFixed(0)} ${(y - h).toFixed(0)} L${(x + w).toFixed(0)} ${y.toFixed(0)}`;
      x += w + gr() * 2;
    }
    grass += ` L${W} ${H} Z`;
    const farHill = `M0 ${far} C${W * 0.18} ${far - 18} ${W * 0.36} ${far - 20} ${W * 0.54} ${far - 4} C${W * 0.72} ${far + 12} ${W * 0.86} ${far + 14} ${W} ${far + 2} L${W} ${H} L0 ${H} Z`;
    const midHill = `M0 ${mid} C${W * 0.15} ${mid - 10} ${W * 0.33} ${mid - 8} ${W * 0.5} ${mid + 6} C${W * 0.68} ${mid + 20} ${W * 0.86} ${mid + 22} ${W} ${mid + 14} L${W} ${H} L0 ${H} Z`;
    const peaks = `M0 ${far} L${W * 0.18} ${far - 44} L${W * 0.31} ${far - 16} L${W * 0.5} ${far - 80} L${W * 0.67} ${far - 20} L${W * 0.8} ${far - 52} L${W} ${far - 8} L${W} ${H} L0 ${H} Z`;
    return { stars, grass, farHill, midHill, peaks, ridge, mid };
  }, [W, H]);

  const sky = SKIES[phase], hills = HILLS[phase];
  const mx = W - 84, my = 130, mr = 27;
  const mountains = phase === 'dusk' || phase === 'sunrise';
  const flowers = habits.slice(0, 6);
  const fireflies = dark ? habits.filter((h) => h.met).length : 0;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width={W} height={H}>
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">{sky.map(([c, o]) => <Stop key={o} offset={o} stopColor={c} />)}</LinearGradient>
          <Mask id="moon"><Circle cx={mx} cy={my} r={mr} fill="#fff" /><Circle cx={mx - 2 * mr * Math.max(0.08, Math.min(1, moon))} cy={my - 4} r={mr} fill="#000" /></Mask>
        </Defs>
        <Rect width={W} height={H} fill="url(#sky)" />
        {dark && [0, 1, 2, 3].map((k) => (
          <AG key={k} opacity={k === 0 ? t1 : k === 1 ? t2 : k === 2 ? t3 : 0.75}>
            {g.stars.filter((s) => s.k === k).map((s, i) => <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" />)}
          </AG>
        ))}
        {phase === 'night' && (
          <G>
            <Circle cx={mx} cy={my} r={mr} fill="#2A3150" opacity={0.6} />
            <Circle cx={mx} cy={my} r={mr} fill="#F1EBD2" mask="url(#moon)" />
          </G>
        )}
        {phase === 'dawn' && <Circle cx={W * 0.2} cy={H * 0.66} r={28} fill="#FFF3DC" />}
        {phase === 'sunrise' && <Circle cx={W * 0.55} cy={H * 0.84} r={40} fill="#FFF4E2" />}
        {phase === 'dusk' && <Circle cx={W * 0.84} cy={H * 0.76} r={22} fill="#F6C9A0" />}
        {phase === 'day' && (
          <G fill="#FFFFFF" opacity={0.75}>
            <Ellipse cx={W * 0.86} cy={210} rx={46} ry={12} /><Ellipse cx={W * 0.79} cy={202} rx={26} ry={12} /><Ellipse cx={W * 0.3} cy={H * 0.5} rx={38} ry={9} />
          </G>
        )}
        <Path d={mountains ? g.peaks : g.farHill} fill={hills[0]} />
        <Path d={g.midHill} fill={hills[1]} />
        <Path d={g.grass} fill={hills[2]} />
        {(phase === 'dawn' || phase === 'day') && flowers.map((f, i) => {
          const x = W * (0.12 + i * (0.76 / Math.max(1, flowers.length - 1 || 1))), y = g.ridge(x) - 2, top = y - 34;
          return (
            <G key={i}>
              <Path d={`M${x} ${y} Q${x - 2} ${y - 18} ${x + 2} ${top}`} stroke="#3E6338" strokeWidth={2} fill="none" />
              {f.met ? (
                <G>
                  {[0, 72, 144, 216, 288].map((a) => <Circle key={a} cx={x + 2 + 6 * Math.sin((a * Math.PI) / 180)} cy={top - 6 * Math.cos((a * Math.PI) / 180)} r={5} fill="#F7F4EC" />)}
                  <Circle cx={x + 2} cy={top} r={4} fill="#E7B84A" />
                </G>
              ) : <Ellipse cx={x + 2} cy={top - 4} rx={3.5} ry={6} fill="#86A57F" />}
            </G>
          );
        })}
        {fireflies > 0 && (
          <AG opacity={t2}>
            {Array.from({ length: Math.min(8, fireflies) }, (_, i) => <Circle key={i} cx={W * (0.14 + 0.11 * i)} cy={g.mid - 14 - (i % 3) * 9} r={1.6} fill="#F6E7A8" />)}
          </AG>
        )}
      </Svg>
    </View>
  );
}
