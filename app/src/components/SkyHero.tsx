// Progress in the Landscape look: every day won is a star; days won in a row form a constellation
// of their own, scattered over the sky like real ones rather than plotted in a line. Below them
// the ridge of a hill is the weight, falling toward the goal, dotted for the way still to go.
import { useMemo } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Path, Polyline, Text as SvgText } from 'react-native-svg';
import { d, diffDays } from '../domain/dates';
import { useDays } from '../lib/days';
import { useGame } from '../lib/game';
import { useRecomp } from '../lib/recomp';
import { seeded } from '../lib/scene';
import { font, GUTTER, glass, TEXT_INSET, useTheme } from '../lib/theme';

const sparkle = (x: number, y: number, s: number) =>
  `M${x} ${y - s}L${x + s * 0.25} ${y - s * 0.25}L${x + s} ${y}L${x + s * 0.25} ${y + s * 0.25}L${x} ${y + s}L${x - s * 0.25} ${y + s * 0.25}L${x - s} ${y}L${x - s * 0.25} ${y - s * 0.25}Z`;

export function SkyHero() {
  const g = useGame();
  const { engine, maxDay } = useRecomp();
  const { D, loaded } = useDays();
  const { c } = useTheme('body');
  const { width } = useWindowDimensions();
  const W = Math.min(width, 520) - 2 * GUTTER, SKY = 230, HILL = 150;

  const sky = useMemo(() => {
    if (!g) return null;
    // Runs of days won in a row; each becomes one constellation.
    const runs: { k: string }[][] = []; let cur: { k: string }[] = [];
    const missed: string[] = [];
    g.days.forEach((x) => { if (x.pending) return; if (x.won) cur.push(x); else { if (cur.length) runs.push(cur); cur = []; missed.push(x.k); } });
    if (cur.length) runs.push(cur);
    const today = g.today?.won ? g.today.k : null;
    // Place each constellation in its own patch of sky, a little apart from the others.
    const r = seeded(11), placed: { x: number; y: number }[] = [];
    const shapes = runs.slice(-9).map((run) => {
      let cx = 0, cy = 0;
      for (let t = 0; t < 40; t++) {
        cx = 34 + r() * (W - 68); cy = 28 + r() * (SKY - 56);
        if (placed.every((p) => Math.hypot(p.x - cx, p.y - cy) > 70)) break;
      }
      placed.push({ x: cx, y: cy });
      let x = cx - 10 * (run.length - 1) / 2, y = cy, a = r() * Math.PI * 2;
      const pts = run.map((day, i) => {
        if (i) { a += (r() - 0.5) * 2.2; x += Math.cos(a) * (16 + r() * 10); y += Math.sin(a) * (12 + r() * 10); }
        x = Math.max(8, Math.min(W - 8, x)); y = Math.max(8, Math.min(SKY - 8, y));
        return { x, y, k: day.k, big: i % 3 === 1 || day.k === today };
      });
      return pts;
    });
    const dim = missed.slice(-12).map(() => ({ x: 10 + r() * (W - 20), y: 10 + r() * (SKY - 20) }));
    return { shapes, dim, today };
  }, [g, W]);

  const ridge = useMemo(() => {
    if (!loaded) return null;
    const { START, TOTAL, TARGET_KG } = engine.T;
    const pts = D.series().map((x, i) => ({ i, w: x.w })).filter((p): p is { i: number; w: number } => p.w != null);
    if (!pts.length) return null;
    const hi = Math.max(...pts.map((p) => p.w)) + 0.5, lo = TARGET_KG - 0.5;
    const X = (i: number) => (i / Math.max(1, TOTAL - 1)) * W, Y = (w: number) => 18 + ((hi - w) / (hi - lo)) * (HILL - 40);
    const line = pts.map((p, j) => `${j ? 'L' : 'M'}${X(p.i).toFixed(1)} ${Y(p.w).toFixed(1)}`).join(' ');
    const last = pts[pts.length - 1];
    const end = { x: W, y: Y(TARGET_KG) };
    return { line, fill: `${line} L${end.x} ${end.y} L${W} ${HILL} L0 ${HILL} L0 ${Y(pts[0].w).toFixed(1)} Z`, last: { x: X(last.i), y: Y(last.w), w: last.w }, end, todayX: X(diffDays(d(START), d(maxDay))) };
  }, [loaded, D, engine.T, W, maxDay]);

  if (!g || !sky) return null;
  const star = c.ink;
  const pct = ridge ? Math.round(Math.max(0, Math.min(1, (engine.T.START_KG - ridge.last.w) / Math.max(0.1, engine.T.START_KG - engine.T.TARGET_KG))) * 100) : 0;
  const num = { fontFamily: font.num, fontSize: 30, letterSpacing: -0.6, color: c.ink, fontVariant: ['tabular-nums' as const] };
  const lab = { fontFamily: font.regular, fontSize: 13, color: c.ink2, marginTop: 2 };
  return (
    <View style={{ gap: 14 }}>
      <View style={{ gap: 8, maxWidth: 320 + 2 * TEXT_INSET, paddingHorizontal: TEXT_INSET }}>
        <Text style={{ fontFamily: font.display, fontSize: 38, letterSpacing: -0.8, color: c.ink }} accessibilityRole="header">Your sky</Text>
        <Text style={{ fontFamily: font.regular, fontSize: 15.5, lineHeight: 23, color: c.ink2 }}>Every day you win becomes a star. Days won in a row gather into a constellation.</Text>
      </View>
      <Svg width={W} height={SKY} accessibilityLabel={`${g.totalWon} stars, one for each day won`}>
        <G fill={star} opacity={0.35}>{sky.dim.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={0.9} />)}</G>
        {sky.shapes.map((pts, i) => (
          <G key={i}>
            {pts.length > 1 && <Polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={star} strokeOpacity={0.28} strokeWidth={0.8} />}
            {pts.map((p) => p.k === sky.today ? <Path key={p.k} d={sparkle(p.x, p.y, 8)} fill={c.cat.body.ink} />
              : p.big ? <Path key={p.k} d={sparkle(p.x, p.y, 5)} fill={star} /> : <Circle key={p.k} cx={p.x} cy={p.y} r={1.9} fill={star} />)}
          </G>
        ))}
      </Svg>
      <View style={[glass(c), { flexDirection: 'row', gap: 10 }]}>
        <View style={{ flex: 1 }}><Text style={num}>{g.totalWon}</Text><Text style={lab}>days won · {g.level.name}</Text></View>
        <View style={{ flex: 1 }}><Text style={num}>{g.streak}</Text><Text style={lab}>in a row now</Text></View>
        <View style={{ flex: 1 }}><Text style={num}>{pct}<Text style={{ fontSize: 18 }}>%</Text></Text><Text style={lab}>of the way to {engine.G.name || 'the goal'}</Text></View>
      </View>
      {ridge && (
        <View style={{ gap: 6 }}>
          <Svg width={W} height={HILL} accessibilityLabel={`Weight ${ridge.last.w} kilograms, falling toward ${engine.T.TARGET_KG}`}>
            <Path d={ridge.fill} fill={c.ink} fillOpacity={0.14} />
            <Path d={ridge.line} fill="none" stroke={c.ink} strokeWidth={1.6} strokeLinejoin="round" />
            <Path d={`M${ridge.last.x} ${ridge.last.y} L${ridge.end.x} ${ridge.end.y}`} stroke={c.ink} strokeOpacity={0.55} strokeWidth={1.2} strokeDasharray="3 5" />
            <Circle cx={ridge.last.x} cy={ridge.last.y} r={3.5} fill={c.ink} />
            <SvgText x={Math.min(W - 40, Math.max(30, ridge.last.x))} y={Math.max(14, ridge.last.y - 10)} textAnchor="middle" fontSize={13} fontFamily={font.medium} fill={c.ink}>{ridge.last.w.toFixed(1)} kg</SvgText>
            <SvgText x={W - 2} y={Math.min(HILL - 6, ridge.end.y + 18)} textAnchor="end" fontSize={12} fontFamily={font.regular} fill={c.ink2}>{engine.G.name || 'Goal'} · {engine.T.TARGET_KG}</SvgText>
          </Svg>
          <Text style={{ fontFamily: font.regular, fontSize: 13.5, lineHeight: 20, color: c.ink2, paddingHorizontal: TEXT_INSET }}>The hill is your weight. Its ridge falls as you do; the dotted line is the way still to go.</Text>
        </View>
      )}
    </View>
  );
}
