// The Landscape look's ceremonies: quiet, slow moments instead of a toast. When a day is first
// won, a star is born out of the dark; on a streak milestone the constellation of those days draws
// itself, point by point; when the goal is reached, the moon comes up full. Each happens once.
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, Text, useWindowDimensions, View } from 'react-native';
import { Pressable } from './Press';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { useDays } from '../lib/days';
import { useGame } from '../lib/game';
import { useRecomp } from '../lib/recomp';
import { seeded } from '../lib/scene';
import { font } from '../lib/theme';

const seen = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const mark = (k: string) => { try { localStorage.setItem(k, '1'); } catch { /* ignore */ } };
const MILESTONES = [3, 7, 14, 21, 30, 45, 60, 90, 120, 180, 270, 365];
const INK = '#F2F0E8';

type Moment = { kind: 'star' | 'streak' | 'moon'; key: string; title: string; line: string; n?: number };

const sparkle = (x: number, y: number, s: number) =>
  `M${x} ${y - s}L${x + s * 0.22} ${y - s * 0.22}L${x + s} ${y}L${x + s * 0.22} ${y + s * 0.22}L${x} ${y + s}L${x - s * 0.22} ${y + s * 0.22}L${x - s} ${y}L${x - s * 0.22} ${y - s * 0.22}Z`;

export function Ceremony() {
  const g = useGame();
  const { engine, maxDay } = useRecomp();
  const { D, loaded } = useDays();
  const [m, setM] = useState<Moment | null>(null);

  useEffect(() => {
    if (m || !g || !loaded) return;
    const { START_KG, TARGET_KG } = engine.T;
    const last = D.series().filter((x) => x.w != null).pop()?.w ?? null;
    const reached = last != null && (START_KG > TARGET_KG ? last <= TARGET_KG : last >= TARGET_KG);
    const goal = engine.G.name || 'the goal';
    const queue: Moment[] = [];
    if (reached) queue.push({ kind: 'moon', key: `recomp:rite:moon:${goal}:${TARGET_KG}`, title: 'The moon is full', line: `You reached ${goal}. Every star behind you got you here.` });
    if (g.today?.won) {
      if (MILESTONES.includes(g.streak)) queue.push({ kind: 'streak', key: `recomp:rite:streak:${maxDay}`, n: g.streak, title: `${g.streak} days in a row`, line: 'They have gathered into a constellation of their own.' });
      queue.push({ kind: 'star', key: `recomp:rite:star:${maxDay}`, title: g.today.comeback ? 'A star, after a dark night' : 'A new star', line: g.today.comeback ? 'You came back after a miss. That is the hardest part, done.' : g.streak > 1 ? `Day ${g.streak} in a row. It is in your sky now.` : 'Today is won. It is in your sky now.' });
    }
    const next = queue.find((q) => !seen(q.key));
    if (!next) return;
    // A milestone or the moon includes today's star; don't show both.
    queue.forEach((q) => { if (q.kind === 'star' || q === next) mark(q.key); });
    setM(next);
  }, [g?.today?.won, g?.streak, loaded, maxDay, m]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!m) return null;
  return <Rite m={m} onClose={() => setM(null)} />;
}

export function Rite({ m, onClose }: { m: Moment; onClose: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const dark = useRef(new Animated.Value(0)).current, born = useRef(new Animated.Value(0)).current, words = useRef(new Animated.Value(0)).current;
  const cx = W / 2, cy = H * 0.38;
  // A constellation for a streak: n points wandering outward, shaped by the streak's length.
  const pts = useMemo(() => {
    if (m.kind !== 'streak') return [];
    const r = seeded(m.n! * 31), n = Math.min(m.n!, 12), out: { x: number; y: number }[] = [];
    let x = cx - 90, y = cy + 20, a = -0.4;
    for (let i = 0; i < n; i++) {
      if (i) { a += (r() - 0.5) * 1.6; x += Math.cos(a) * (26 + r() * 14); y += Math.sin(a) * (20 + r() * 14); }
      x = Math.max(36, Math.min(W - 36, x)); y = Math.max(cy - 110, Math.min(cy + 110, y));
      out.push({ x, y });
    }
    return out;
  }, [m, cx, cy, W]);
  const step = useRef(pts.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!alive) return;
      const t = (v: Animated.Value, ms: number, delay = 0, ease = Easing.inOut(Easing.quad)) => Animated.timing(v, { toValue: 1, duration: reduce ? 0 : ms, delay: reduce ? 0 : delay, easing: ease, useNativeDriver: true });
      Animated.sequence([
        t(dark, 1400),
        m.kind === 'streak' ? Animated.stagger(reduce ? 0 : 420, step.map((v) => t(v, 900))) : t(born, m.kind === 'moon' ? 4200 : 2600, 200, Easing.out(Easing.cubic)),
        t(words, 1600, 300),
      ]).start();
    }).catch(() => {});
    const close = setTimeout(onClose, 14000);
    return () => { alive = false; clearTimeout(close); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const lines = pts.slice(1).map((p, i) => {
    const q = pts[i], len = Math.hypot(p.x - q.x, p.y - q.y), ang = Math.atan2(p.y - q.y, p.x - q.x);
    return { left: q.x, top: q.y, len, ang, v: step[i + 1] };
  });
  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityRole="alert" accessibilityLabel={`${m.title}. ${m.line}`}>
        <Animated.View style={{ position: 'absolute', inset: 0, backgroundColor: '#02040CE6', opacity: dark }} />
        {m.kind === 'star' && (
          <Animated.View style={{ position: 'absolute', left: cx - 120, top: cy - 120, width: 240, height: 240, opacity: born, transform: [{ scale: born.interpolate({ inputRange: [0, 1], outputRange: [0.15, 1] }) }, { rotate: born.interpolate({ inputRange: [0, 1], outputRange: ['-25deg', '0deg'] }) }] }}>
            <Svg width={240} height={240}>
              <Defs><RadialGradient id="g" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#FFF4D6" stopOpacity={0.55} /><Stop offset="1" stopColor="#FFF4D6" stopOpacity={0} /></RadialGradient></Defs>
              <Circle cx={120} cy={120} r={110} fill="url(#g)" />
              <Path d={sparkle(120, 120, 34)} fill="#FFF8E6" />
              <Circle cx={120} cy={120} r={5} fill="#FFFFFF" />
            </Svg>
          </Animated.View>
        )}
        {m.kind === 'moon' && (
          <Animated.View style={{ position: 'absolute', left: cx - 130, top: cy - 130, width: 260, height: 260, opacity: born, transform: [{ translateY: born.interpolate({ inputRange: [0, 1], outputRange: [90, 0] }) }] }}>
            <Svg width={260} height={260}>
              <Defs><RadialGradient id="m" cx="50%" cy="50%" r="50%"><Stop offset="0.35" stopColor="#F3EDD6" stopOpacity={0.35} /><Stop offset="1" stopColor="#F3EDD6" stopOpacity={0} /></RadialGradient></Defs>
              <Circle cx={130} cy={130} r={128} fill="url(#m)" />
              <Circle cx={130} cy={130} r={58} fill="#F3EDD6" />
              <Circle cx={110} cy={116} r={13} fill="#DDD3B4" opacity={0.45} /><Circle cx={152} cy={146} r={9} fill="#DDD3B4" opacity={0.4} /><Circle cx={142} cy={106} r={6} fill="#DDD3B4" opacity={0.35} />
            </Svg>
          </Animated.View>
        )}
        {lines.map((l, i) => (
          <Animated.View key={'l' + i} style={{ position: 'absolute', left: l.left, top: l.top, width: l.len, height: 1, backgroundColor: INK, opacity: Animated.multiply(l.v, 0.45), transformOrigin: 'left center', transform: [{ rotate: `${l.ang}rad` }, { scaleX: l.v }] }} />
        ))}
        {pts.map((p, i) => (
          <Animated.View key={'p' + i} style={{ position: 'absolute', left: p.x - 9, top: p.y - 9, width: 18, height: 18, opacity: step[i], transform: [{ scale: step[i].interpolate({ inputRange: [0, 1], outputRange: [2.2, 1] }) }] }}>
            <Svg width={18} height={18}>{i === pts.length - 1 ? <Path d={sparkle(9, 9, 9)} fill="#FFF8E6" /> : <Circle cx={9} cy={9} r={i % 3 === 1 ? 3 : 2.2} fill={INK} />}</Svg>
          </Animated.View>
        ))}
        <Animated.View style={{ position: 'absolute', left: 32, right: 32, top: cy + 150, alignItems: 'center', gap: 10, opacity: words, transform: [{ translateY: words.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>
          <Text style={{ fontFamily: font.displayItalic, fontSize: 34, letterSpacing: -0.6, color: INK, textAlign: 'center' }}>{m.title}</Text>
          <Text style={{ fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: '#C9C6BB', textAlign: 'center', maxWidth: 300 }}>{m.line}</Text>
          <Text style={{ fontFamily: font.regular, fontSize: 13, color: '#8E8B82', marginTop: 18 }}>Tap anywhere to go on</Text>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
