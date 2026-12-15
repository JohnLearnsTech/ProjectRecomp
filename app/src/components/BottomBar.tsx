import type { BottomTabBarProps } from 'expo-router/tabs';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Pressable } from './Press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font, useTheme, type Category } from '../lib/theme';
import { useDays } from '../lib/days';
import { useRecomp } from '../lib/recomp';
import { Icon } from './Icon';
import { useRoutines } from '../lib/routines';

const TABS: Record<string, { label: string; cat: Category; icon: string }> = {
  index: { label: 'Today', cat: 'move', icon: 'nav-home' }, food: { label: 'Food', cat: 'food', icon: 'nav-food' }, routines: { label: 'Routines', cat: 'habit', icon: 'nav-routines' }, train: { label: 'Train', cat: 'train', icon: 'nav-workout' }, progress: { label: 'Progress', cat: 'body', icon: 'nav-progress' },
};

/** Floating bar: Today, Food, the black +, Routines, Train, Progress. Active tab wears its screen's soft tint. */
export function BottomBar({ state, navigateToTab }: BottomTabBarProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { engine, maxDay } = useRecomp();
  const { entries, habits } = useDays();
  // r19 renderNavBadges: a dot when today still has food, a lift or a build habit to do.
  const e = entries[maxDay] ?? {}, pl = engine.plan(maxDay);
  const rt = useRoutines();
  const due: Record<string, boolean> = {
    food: pl.inRange && !(e.kcal && +e.kcal > 0),
    train: pl.inRange && pl.type === 'lift' && !(e.sets && Object.values(e.sets).some((a) => a.some((x) => x && (x.w != null || x.r != null || x.b != null)))),
    routines: (pl.inRange && habits.some((h) => { const v = e.habits?.[h.id]; return h.type === 'build' && !(v != null && v >= h.goal); })) || rt.today.some((x) => x.late),
  };
  const routes = state.routes.filter((r) => TABS[r.name]);
  const land = c.look === 'landscape';
  const tab = (r: (typeof routes)[number]) => {
    const t = TABS[r.name], active = state.routes[state.index]?.key === r.key;
    // Landscape: icons only on the open sky, the current tab at full strength with a dot under it.
    if (land) return (
      <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => navigateToTab(r.key)} accessibilityLabel={t.label}
        style={{ flex: 1, height: 52, alignItems: 'center', justifyContent: 'center', gap: 5 }}>
        <Icon name={t.icon} size={22} stroke={active ? 2.1 : 1.6} color={active ? c.ink : c.ink2} />
        <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: active ? c.ink : due[r.name] ? c.warn : 'transparent' }} />
      </Pressable>
    );
    return (
      <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => navigateToTab(r.key)}
        accessibilityLabel={t.label}
        style={{ flex: 1, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 3, backgroundColor: active ? c.cat[t.cat].soft : 'transparent' }}>
        <View>
          <Icon name={t.icon} size={19} stroke={1.9} color={active ? c.cat[t.cat].ink : c.ink2} />
          {due[r.name] && <View style={{ position: 'absolute', top: -2, right: -4, width: 6, height: 6, borderRadius: 3, backgroundColor: c.warn }} />}
        </View>
        <Text style={{ fontFamily: font.semibold, fontSize: 11, color: active ? c.cat[t.cat].ink : c.ink2 }}>{t.label}</Text>
      </Pressable>
    );
  };
  if (land) return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 10 }}>
      {/* A solid frosted bar so the icons read over any sky. */}
      <View style={{ height: 66, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, borderRadius: 33, backgroundColor: c.sheet + 'EB',
        borderWidth: StyleSheet.hairlineWidth, borderColor: c.ink + '33', elevation: 10, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 18, shadowOffset: { width: 0, height: 6 } }}>
        {routes.slice(0, 2).map(tab)}
        <Pressable accessibilityLabel="Quick log" onPress={() => router.push('/quick')}
          style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: c.ink, alignItems: 'center', justifyContent: 'center', marginHorizontal: 6 }}>
          <Icon name="plus" size={20} stroke={1.8} color={c.ink} />
        </Pressable>
        {routes.slice(2).map(tab)}
      </View>
    </View>
  );
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom: insets.bottom + 12 }}>
      <View style={{ height: 68, borderRadius: 22, backgroundColor: c.surface, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, gap: 2,
        borderWidth: 1, borderColor: c.lineSoft, elevation: 8, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 4 } }}>
        {routes.slice(0, 2).map(tab)}
        <Pressable accessibilityLabel="Quick log" onPress={() => router.push('/quick')}
          style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="plus" size={22} stroke={2.4} color={c.sheet} />
        </Pressable>
        {routes.slice(2).map(tab)}
      </View>
    </View>
  );
}
