import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Pressable } from './Press';
import { d, diffDays, shortDate } from '../domain/dates';
import { useRecomp } from '../lib/recomp';
import { font, TEXT_INSET, useTheme, type Category } from '../lib/theme';
import { Icon } from './Icon';
import { WeekStrip } from './WeekStrip';

/** In Landscape each place speaks in its own weight of Fraunces: Food a little heavier, Train heaviest. */
const VOICE: Record<string, 'displayBold' | 'displayHeavy'> = { Food: 'displayBold', Train: 'displayHeavy' };

/** Title, days-to-goal count, Me avatar, the day line and (optionally) the week strip. */
export function ScreenHeader({ title, strip = true, dayLine = true, onMe = false, cat = 'move' }: { title: string; strip?: boolean; dayLine?: boolean; onMe?: boolean; cat?: Category }) {
  const { engine, day, maxDay, error, setDay } = useRecomp();
  const { c, s } = useTheme(cat);
  // Landscape keeps the week out of sight until the day line is tapped, or while another day is open.
  const land = c.look === 'landscape';
  const [week, setWeek] = useState(false);
  const { G, T } = engine;
  const left = diffDays(d(maxDay), d(T.DEPART));
  const p = engine.plan(day);
  const state = day === maxDay ? 'Today' : day > maxDay ? 'Preview' : 'Backfilling';
  const phaseName = engine.PL.phases[p.phase - 1]?.name.split('·').pop()?.trim();
  const dt = d(day);
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dt.getUTCDay()];
  return (
    <View style={{ gap: 10, paddingHorizontal: TEXT_INSET }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={[s.title, land && VOICE[title] ? { fontFamily: font[VOICE[title]] } : null]} accessibilityRole="header">{title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {left > 0 && (
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontFamily: land ? font.num : font.bold, fontSize: 22, letterSpacing: -0.6, color: c.cat[cat].ink, lineHeight: 23, fontVariant: ['tabular-nums'] }}>{left}</Text>
              <Text style={{ fontFamily: font.bold, fontSize: 9.5, color: c.muted, marginTop: 3 }}>days to {G.name || 'the goal'}</Text>
            </View>
          )}
          {/* r19 sync dot: accent once the account is reachable, orange when it is not. */}
          <View accessibilityLabel={error ? 'Not connected' : 'Synced'} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: error ? c.warn : c.cat[cat].fill }} />
          <Pressable accessibilityLabel="Me: goal, history and settings" onPress={() => (onMe ? (router.canGoBack() ? router.back() : router.replace('/')) : router.push('/me'))}
            style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: onMe ? c.cat.move.fill : c.line, backgroundColor: onMe ? c.cat.move.fill : c.surface, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="me" size={18} color={onMe ? c.cat.move.on : c.ink2} />
          </Pressable>
        </View>
      </View>
      {dayLine && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><Text style={[s.label, { flexShrink: 1 }]}
        onPress={land && strip ? () => setWeek((w) => !w) : undefined} accessibilityHint={land && strip ? 'Shows or hides the week' : undefined}>
        <Text style={{ fontFamily: font.semibold, color: c.ink }}>{weekday}, {shortDate(dt)}</Text>
        {'   '}{[state, p.inRange ? `Week ${p.week}` : null, p.inRange ? phaseName : null].filter(Boolean).join(' · ')}
        {land && strip ? (week || day !== maxDay ? '  ▴' : '  ▾') : ''}
      </Text>
        {day !== maxDay && (
          <Pressable onPress={() => setDay(maxDay)} accessibilityLabel="Back to today" style={{ minHeight: 28, paddingHorizontal: 12, borderRadius: 999, backgroundColor: c.ink, justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.bold, fontSize: 12, color: c.sheet }}>Today</Text>
          </Pressable>
        )}
      </View>}
      {strip && (!land || week || day !== maxDay) && <WeekStrip />}
    </View>
  );
}
