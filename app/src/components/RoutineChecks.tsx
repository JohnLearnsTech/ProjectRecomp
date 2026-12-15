// Today's routines, kept small: only the ones closest to now (this hour, else the next hour that
// has any), a line for what comes after, and anything missed folded into one line you can open. Ticking one doesn't make it vanish: the circle fills, a line
// strikes through the name, and the row fades back into the sky before the list closes up.
// Tapping it again while it fades takes the tick back.
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Text, View } from 'react-native';
import { Pressable } from './Press';
import { clock12 } from '../domain/routines';
import { useRecomp } from '../lib/recomp';
import { routinesChanged, setRoutineLog, useRoutines } from '../lib/routines';
import { toast } from '../lib/toast';
import { font, useTheme } from '../lib/theme';
import { Live } from './Live';
import { Chevron, useFold } from './Fold';

type Slot = ReturnType<typeof useRoutines>['today'][number];
const idOf = (x: Slot) => `${x.r.id}:${x.slot}`;
const hourLabel = (h: number) => clock12(`${String(h).padStart(2, '0')}:00`).replace(':00', '');

/** Groups in the order they come up in the day. */
function groups(list: Slot[], now: Date) {
  const cur = now.getHours(), out: { key: string; title: string; items: Slot[] }[] = [];
  const put = (key: string, title: string, x: Slot) => { let g = out.find((o) => o.key === key); if (!g) out.push(g = { key, title, items: [] }); g.items.push(x); };
  const late = list.filter((x) => x.late), timed = list.filter((x) => !x.late && x.time), any = list.filter((x) => !x.late && !x.time);
  late.forEach((x) => put('late', 'Overdue', x));
  timed.forEach((x) => { const h = +x.time!.slice(0, 2); if (h <= cur) put('now', 'Now', x); else put('h' + h, hourLabel(h), x); });
  any.forEach((x) => put('any', 'Any time today', x));
  return out;
}

export function RoutineChecks({ divider }: { divider?: boolean }) {
  const { maxDay } = useRecomp();
  const R = useRoutines();
  const { c } = useTheme('habit');
  // A ticked row as it was when tapped, so it fades out where it was (an overdue one doesn't jump).
  const [leaving, setLeaving] = useState<Record<string, Slot>>({});
  const shown = R.today.map((x) => leaving[idOf(x)] ?? x).filter((x) => !x.done || leaving[idOf(x)]);
  const [lateOpen, toggleLate] = useFold('today-late', false);
  if (!shown.length) return null;

  const tick = (x: Slot) => {
    const id = idOf(x);
    setLeaving((o) => ({ ...o, [id]: x }));
    setRoutineLog(x.r.id, maxDay, x.slot, { done: true, steps: x.r.steps.map((_, i) => i) }).then(routinesChanged)
      .catch((e) => { setLeaving((o) => { const n = { ...o }; delete n[id]; return n; }); toast((e as Error).message); });
  };
  const untick = (x: Slot) => {
    const id = idOf(x);
    setLeaving((o) => { const n = { ...o }; delete n[id]; return n; });
    setRoutineLog(x.r.id, maxDay, x.slot, { done: false, steps: [] }).then(routinesChanged).catch(() => {});
  };
  const gone = (x: Slot) => setLeaving((o) => { const n = { ...o }; delete n[idOf(x)]; return n; });

  return (
    <View style={{ gap: 12 }}>
      {divider && <View style={{ height: 1, backgroundColor: c.lineSoft }} />}
      {/* The groups are rebuilt each minute, so "Now" moves on with the clock. */}
      <Live every={60000}>{(now) => {
        const gs = groups(shown, new Date(now)), late = gs.find((g) => g.key === 'late');
        const ahead = gs.filter((g) => g.key !== 'late'), near = ahead[0], rest = ahead.slice(1);
        const restN = rest.reduce((a, g) => a + g.items.length, 0);
        const row = (x: Slot) => <Check key={idOf(x)} x={x} leaving={!!leaving[idOf(x)]} onTick={() => tick(x)} onUndo={() => untick(x)} onGone={() => gone(x)} />;
        const head = { fontFamily: font.semibold, fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase' as const, color: c.ink2 };
        return (
          <View style={{ gap: 10 }}>
            {late && (
              <View>
                <Pressable onPress={toggleLate} accessibilityRole="button" accessibilityState={{ expanded: lateOpen }} hitSlop={6}
                  accessibilityLabel={`${late.items.length} missed: ${late.items.map((x) => x.r.name).join(', ')}`}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 28 }}>
                  <Text style={[head, { color: c.warn }]}>Missed · {late.items.length}</Text>
                  {!lateOpen && <Text style={{ flex: 1, fontFamily: font.regular, fontSize: 12.5, color: c.ink2 }} numberOfLines={1}>{late.items.map((x) => x.r.name).join(', ')}</Text>}
                  {lateOpen && <View style={{ flex: 1 }} />}
                  <Chevron open={lateOpen} />
                </Pressable>
                {lateOpen && late.items.map(row)}
              </View>
            )}
            {near && (
              <View>
                <Text style={head}>{near.title}</Text>
                {near.items.map(row)}
              </View>
            )}
            {restN > 0 && (
              <Text style={{ fontFamily: font.regular, fontSize: 12.5, color: c.ink2 }} numberOfLines={1}>
                Then {rest[0].title.toLowerCase()}: {rest[0].items.map((x) => x.r.name).join(', ')}{restN > rest[0].items.length ? ` · ${restN - rest[0].items.length} more later` : ''}
              </Text>
            )}
          </View>
        );
      }}</Live>
    </View>
  );
}

function Check({ x, leaving, onTick, onUndo, onGone }: { x: Slot; leaving: boolean; onTick: () => void; onUndo: () => void; onGone: () => void }) {
  const { c } = useTheme('habit');
  const fill = useRef(new Animated.Value(0)).current, strike = useRef(new Animated.Value(0)).current, fade = useRef(new Animated.Value(0)).current;
  const height = useRef(new Animated.Value(0)).current, measured = useRef(0);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!leaving) {
      [fill, strike, fade].forEach((v) => { v.stopAnimation(); v.setValue(0); });
      height.stopAnimation(); setClosing(false);
      return;
    }
    let alive = true, run: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!alive) return;
      const k = reduce ? 0.01 : 1;
      const t = (v: Animated.Value, ms: number, ease = Easing.out(Easing.cubic)) => Animated.timing(v, { toValue: 1, duration: ms * k, easing: ease, useNativeDriver: true });
      run = Animated.sequence([
        t(fill, 180),
        t(strike, 420, Easing.inOut(Easing.cubic)),
        Animated.delay(500 * k),
        t(fade, 650, Easing.in(Easing.quad)),
      ]);
      run.start(({ finished }) => {
        if (!finished || !alive) return;
        // Then the space it left closes up.
        height.setValue(measured.current); setClosing(true);
        Animated.timing(height, { toValue: 0, duration: 260 * k, easing: Easing.inOut(Easing.quad), useNativeDriver: false }).start(({ finished: f }) => { if (f && alive) onGone(); });
      });
    }).catch(() => onGone());
    return () => { alive = false; run?.stop(); };
  }, [leaving]); // eslint-disable-line react-hooks/exhaustive-deps

  const sub = `${x.time ? (x.late ? `Due at ${clock12(x.time)}` : clock12(x.time)) : 'Any time today'}${x.r.steps.length ? ` · ${x.r.steps.join(', ')}` : ''}`;
  return (
    <Animated.View style={closing ? { height, overflow: 'hidden' } : null}>
      <Animated.View onLayout={(e) => { if (!closing) measured.current = e.nativeEvent.layout.height; }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4,
          opacity: fade.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) }, { scale: fade.interpolate({ inputRange: [0, 1], outputRange: [1, 0.97] }) }] }}>
        <Pressable onPress={leaving ? onUndo : onTick} hitSlop={10}
          accessibilityRole="checkbox" accessibilityState={{ checked: leaving }} accessibilityLabel={leaving ? `${x.r.name} done. Tap to undo` : `Mark ${x.r.name} done`}
          style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: x.late && !leaving ? c.warn : c.ink, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={{ position: 'absolute', width: 26, height: 26, borderRadius: 13, backgroundColor: c.ink, opacity: fill, transform: [{ scale: fill.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }} />
          <Animated.Text style={{ fontFamily: font.bold, fontSize: 13, color: c.sheet, opacity: fill }}>✓</Animated.Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          {/* Sized to the name itself, so the strike runs across the words and no further. */}
          <View style={{ alignSelf: 'flex-start', maxWidth: '100%' }}>
            <Text style={{ fontFamily: font.medium, fontSize: 15, color: c.ink }} numberOfLines={1}>{x.r.name}{x.r.dose ? ` · ${x.r.dose}` : ''}</Text>
            <Animated.View pointerEvents="none" style={{ position: 'absolute', left: -2, right: -2, top: '52%', height: 1.6, borderRadius: 1, backgroundColor: c.ink,
              transformOrigin: 'left center', transform: [{ scaleX: strike }] }} />
          </View>
          <Text style={{ fontFamily: font.regular, fontSize: 12, color: x.late && !leaving ? c.warn : c.ink2, marginTop: 1 }} numberOfLines={1}>{sub}</Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
}
