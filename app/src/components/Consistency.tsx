import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Pressable } from './Press';
import { addDays, d, key, shortDate } from '../domain/dates';
import { useDays } from '../lib/days';
import { useRecomp } from '../lib/recomp';
import { font, mix, useTheme, type Palette } from '../lib/theme';
import { useInfo } from './ui';

export const DOT_NAME: Record<string, string> = { full: 'all done', most: 'most done', some: 'some done', none: 'missed', empty: 'nothing logged', pend: 'today, in progress', future: 'ahead', out: 'outside the plan' };
/** Colours for r19's dot and calendar states. Lightness differs, not hue alone. */
export const dotFill = (c: Palette, st: string) => landTone(c, st)?.bg ?? (
  st === 'full' ? c.cat.move.fill : st === 'most' ? c.cat.move.fill + '8c' : st === 'some' ? c.cat.move.fill + '40' : st === 'none' ? c.warnSoft : 'transparent');

/** The Landscape look has one quiet accent (moonlight, or deep green by day), so shades of it all
 * looked alike on the sky. There, each state gets its own hue as well as its own lightness:
 * green all done, gold half or more, orange under half, red missed. Night and day each tuned. */
const TONES = {
  night: { full: '#74D38E', most: '#E9C45C', some: '#EE8B4C', none: '#E2605A', on: '#0B1124' },
  day: { full: '#2E8B4F', most: '#C79412', some: '#CC6424', none: '#B3362D', on: '#FFFFFF' },
};
const lum = (h: string) => { const n = (i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) / 255; return 0.2126 * n(0) + 0.7152 * n(1) + 0.0722 * n(2); };
/** The state's colour on the sky (Landscape only), with the colour for a number on it; null elsewhere. */
export const landTone = (c: Palette, st: string): { bg: string; fg: string } | null => {
  if (c.look !== 'landscape') return null;
  const t = lum(c.ink) > 0.5 ? TONES.night : TONES.day;
  const k = ({ full: 'full', most: 'most', some: 'some', none: 'none', 'k-full': 'full', 'k-most': 'most', 'k-some': 'some', 'k-none': 'none', 'k-met': 'full', 'k-miss': 'none', 'k-over': 'none' } as Record<string, keyof typeof t>)[st];
  return k ? { bg: t[k], fg: k === 'most' && t === TONES.day ? '#1E1606' : t.on } : null;
};

/** r19 .cs-d on Today's card: shades of the accent's ink over the soft line colour. */
const csFill = (c: Palette, st: string) => landTone(c, st)?.bg ??
  (st === 'full' ? c.cat.move.ink : st === 'most' ? mix(c.cat.move.ink, c.lineSoft, 0.58) : st === 'some' ? mix(c.cat.move.ink, c.lineSoft, 0.26)
    : st === 'none' ? mix(c.warn, c.lineSoft, 0.45) : st === 'future' || st === 'out' ? 'transparent' : c.lineSoft);

/** Today's Consistency card: four Monday-to-Sunday weeks, one pill a day; tap opens Progress. */
export function ConsistencyCard() {
  const { engine, maxDay } = useRecomp();
  const { D, loaded } = useDays();
  const { c, s } = useTheme('move');
  if (!loaded) return null;
  const { START, END } = engine.T;
  const mx = d(maxDay), dow = (mx.getUTCDay() + 6) % 7, mon = addDays(mx, -dow - 21);
  const cells = Array.from({ length: 28 }, (_, i) => { const dt = addDays(mon, i), k = key(dt); return { k, dt, st: k < START || k > END ? 'out' : D.dotState(k) }; });
  const sk = D.streaks();
  const wm = addDays(mx, -dow); let due = 0, done = 0;
  for (let j = 0; j < 7; j++) {
    const k = key(addDays(wm, j)), pl = engine.plan(k); if (!pl.inRange || pl.type === 'rest') continue;
    due++; if (k <= maxDay && D.dayState(k) === 'done') done++;
  }
  const hp = D.habitsHitPct();
  return (
    <Pressable style={s.card} onPress={() => router.navigate({ pathname: '/progress', params: { at: 'cal' } })} accessibilityLabel={`Consistency: ${done} of ${due} sessions this week. Open the full view`}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={s.cardTitle}>Consistency</Text>
        <Text style={s.label}>{sk.cur > 0 ? <><Text style={{ fontFamily: font.bold, color: c.ink }}>{sk.cur}</Text> session streak</> : sk.best > 0 ? <>Best streak <Text style={{ fontFamily: font.bold, color: c.ink }}>{sk.best}</Text></> : ''}</Text>
      </View>
      <View style={{ flexDirection: 'row' }}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => <Text key={i} style={[s.label, { flex: 1, textAlign: 'center' }]}>{x}</Text>)}</View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 6 }}>
        {cells.map(({ k, dt, st }) => (
          <View key={k} style={{ width: `${100 / 7}%`, paddingHorizontal: 3 }} accessibilityLabel={`${shortDate(dt)}: ${DOT_NAME[st] ?? st}`}>
            <View style={{ height: 20, borderRadius: 8, backgroundColor: csFill(c, st), borderWidth: st === 'future' || st === 'out' ? 1 : 0, borderColor: c.lineSoft,
              ...(k === maxDay ? { borderWidth: 1.5, borderColor: c.ink } : null) }} />
          </View>
        ))}
      </View>
      {c.look === 'landscape' && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 6 }}>
          {([['full', 'All done'], ['most', 'Half or more'], ['some', 'Under half'], ['none', 'Missed']] as const).map(([k, l]) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: csFill(c, k) }} />
              <Text style={s.label}>{l}</Text>
            </View>
          ))}
        </View>
      )}
      <Text style={s.label}>
        {due ? <><Text style={{ fontFamily: font.bold, color: c.ink }}>{done}</Text> of {due} sessions this week</> : null}
        {due && hp != null ? '   ·   ' : ''}
        {hp != null ? <><Text style={{ fontFamily: font.bold, color: c.ink }}>{hp}%</Text> habits</> : null}
      </Text>
    </Pressable>
  );
}

let nudgeOff: string | null = (() => { try { return localStorage.getItem('goa:nudgeoff'); } catch { return null; } })();

/** r19 missed-session nudge: a slim warm line after skipped sessions, hidden until tomorrow on ×. */
export function Nudge() {
  const { real, maxDay, setDay } = useRecomp();
  const { D, loaded } = useDays();
  if (!loaded || nudgeOff === real) return null;
  const m = D.missStats();
  // Today already counts (a walk, steps or a session): the nudge has done its job, so it goes.
  // The run is counted from yesterday back, so without this it stayed up after the walk it asked for.
  if (m.since === 0 || !(m.run >= 2 || m.since >= 3)) return null;
  const hard = m.run >= 4 || m.since >= 6;
  const count = m.run >= 2 ? m.run : m.since;
  const lab = m.run >= 2 ? 'skipped' : (m.since > 1 ? 'days' : 'day') + ' idle';
  const msg = !hard ? "You've skipped a couple. Don't aim for the whole session: one ten-minute walk today puts you back on the board."
    : m.since >= 8 || m.run >= 7 ? 'This is the gap the plan warned about. The fix is not a better week. It is the next ten minutes. Shoes on, out the door, that’s the win.'
    : 'This is becoming the pattern. Forget the full plan for today, just get outside for ten minutes and log it. Starting again costs one walk.';
  return <NudgeCard hard={hard} count={count} lab={lab} msg={msg} onLog={() => { setDay(maxDay); router.push('/quick'); }}
    onHide={() => { nudgeOff = real; try { localStorage.setItem('goa:nudgeoff', real); } catch { /* ignore */ } setDay(maxDay); }} />;
}

/** The tip's panel sits under the whole row, full width, not inside the slot between the count and the button. */
function NudgeCard({ hard, count, lab, msg, onLog, onHide }: { hard: boolean; count: number; lab: string; msg: string; onLog: () => void; onHide: () => void }) {
  const { c, s } = useTheme('move');
  const tip = useInfo(msg, 'Why this matters');
  return (
    <View style={{ backgroundColor: hard ? c.warnSoft : c.surface, borderRadius: 16, padding: 14, gap: 8, borderLeftWidth: 4, borderLeftColor: c.warn }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text style={{ fontFamily: font.bold, fontSize: 24, color: c.warn }}>{count}</Text>
        <Text style={s.body}>{lab}</Text>
        {tip.button}
        <View style={{ flex: 1 }} />
        <Pressable onPress={onLog} style={[s.outline, { minHeight: 40 }]}><Text style={s.outlineText}>Log a walk</Text></Pressable>
        <Pressable onPress={onHide} accessibilityLabel="Hide until tomorrow" hitSlop={8}><Text style={{ fontSize: 18, color: c.ink2 }}>×</Text></Pressable>
      </View>
      {tip.panel}
    </View>
  );
}
