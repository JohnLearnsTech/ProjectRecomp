import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { Pressable } from '../../../components/Press';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bar } from '../../../components/Bar';
import { ConsistencyCard, Nudge } from '../../../components/Consistency';
import { RoutinesGlance } from '../../../components/RoutinesGlance';
import { LiftPlan } from '../../../components/LiftPlan';
import { Ring } from '../../../components/Ring';
import { ScreenHeader } from '../../../components/ScreenHeader';
import floors from '../../../domain/data/floors.json';
import { d, diffDays, localKey, shortDate } from '../../../domain/dates';
import { currentQuote, nextQuote } from '../../../domain/quotes';
import { Icon } from '../../../components/Icon';
import { WeekCard } from '../../../components/WeekCard';
import { HabitResize, WeekBudget } from '../../../components/Coach';
import { useQuests } from '../../../lib/game';
import { reviewDue } from '../../../domain/ai';
import { Celebrate, GameBar } from '../../../components/Game';
import { LandHero } from '../../../components/LandHero';
import * as db from '../../../lib/db';
import { evidence, latestWeight, trainedOn, useHistory } from '../../../lib/history';
import { useRecomp } from '../../../lib/recomp';
import { allTimers, pauseTimer, startTimer } from '../../../lib/habitTimers';
import { stepsConnected, stepsSupported } from '../../../lib/steps';
import { font, useTheme } from '../../../lib/theme';

const n = (x: number) => Math.round(x).toLocaleString('en-IN');

export default function Today() {
  const { engine, day, maxDay, rev, refresh, error } = useRecomp();
  const { c, s } = useTheme('move');
  const land = c.look === 'landscape';
  const h = useHistory();
  const { habit, stop, start, pause } = useLocalSearchParams<{ habit?: string; stop?: string; start?: string; pause?: string }>();
  // The widget's Start and Pause for a habit timer (a walk's live tracker follows the timer).
  useEffect(() => {
    if (start) startTimer(start, allTimers()[start]?.day ?? localKey());
    if (pause) pauseTimer(pause);
    if (start || pause) router.setParams({ start: undefined, pause: undefined });
  }, [start, pause]);
  // Habits live on Routines now: links from widgets and notifications that open one go there.
  useEffect(() => {
    if (!habit && !stop) return;
    router.setParams({ habit: undefined, stop: undefined });
    router.navigate({ pathname: '/routines', params: habit ? { habit } : { stop: stop! } });
  }, [habit, stop]);
  const [log, setLog] = useState<db.DayLog | null>(null);
  const [quote, setQuote] = useState(currentQuote());
  const [more, setMore] = useState(false);

  useEffect(() => { db.getDayLog(day).then(setLog).catch(() => setLog(null)); }, [day, rev]);
  // Quotes rotate every 3 minutes; tapping the card advances.
  useEffect(() => { const t = setInterval(() => setQuote(nextQuote()), 180000); return () => clearInterval(t); }, [quote]);

  const { G, T, NAMES, LIFTS } = engine;
  const P = engine.plan(day);
  const quests = useQuests();
  const future = day > maxDay, past = day < maxDay;

  // ── hero ──
  const kc = log?.kcal_total ?? 0, pr = log?.protein_total_g ?? 0, hasFood = kc > 0 || pr > 0, steps = log?.steps ?? 0;
  const kLeft = Math.round(P.kcal - kc), pLeft = Math.max(0, Math.round(P.protein - pr));
  const head = P.type === 'lift' ? NAMES[P.session!] : P.type === 'cardio' ? 'Cardio and steps' : 'Rest day';
  const trained = trainedOn(h, day);
  const state = future ? 'Preview' : past ? `Backfilling ${shortDate(d(day))}` : 'Today';
  const dayN = diffDays(d(T.START), d(day)) + 1;

  // ── goal ring (r19 renderFuel) ──
  const nowKg = latestWeight(h);
  const toGo = Math.abs(T.START_KG - T.TARGET_KG);
  const moved = nowKg != null ? (T.TARGET_KG > T.START_KG ? nowKg - T.START_KG : T.START_KG - nowKg) : 0;
  const pct = toGo > 0 && nowKg != null ? Math.max(0, Math.min(100, (moved / toGo) * 100)) : 0;
  const chips = evidence(h, T.START_KG, T.START, maxDay);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }} edges={['top']}>
      <ScrollView contentContainerStyle={s.screen} refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}>
        <ScreenHeader title="Today" />
        {land ? <LandHero /> : <GameBar />}
        {error && <Text style={s.error}>{error}</Text>}
        <Nudge />

        <View style={[s.card, !land && { borderTopWidth: 4, borderTopColor: c.cat.move.fill }]}>
          {!P.inRange ? (
            <>
              <Text style={s.label}>{P.idx < 0 ? 'Before the start line' : 'Plan finished'}</Text>
              <Text style={s.cardTitle}>{P.idx < 0 ? `The plan starts ${shortDate(d(T.START))}` : `${G.name || 'This goal'} is behind you`}</Text>
              <Text style={s.body2}>{P.idx < 0 ? 'Use the strip above to look ahead at the first week.' : 'Open Me to close this goal and set the next one.'}</Text>
            </>
          ) : (
            <>
              <Text style={s.label}>{(state === 'Today' ? '' : state + ', ') + `Day ${dayN} of ${T.TOTAL}, Phase ${P.phase}`}</Text>
              <View style={{ gap: 2 }}>
                <Text style={s.cardTitle}>{head}</Text>
                {P.type === 'lift' && LIFTS[P.session!] && <Text style={s.label}>{LIFTS[P.session!].length} exercises</Text>}
              </View>
              {P.type === 'lift' && (past && trained ? <HeroRow done title="Session" text={`${NAMES[P.session!]} logged`} /> : !future ? <LiftPlan /> : null)}
              {P.type === 'cardio' && (
                <HeroRow done={steps >= P.steps} title="Cardio" text={P.cardio}
                  action={steps >= P.steps || future ? undefined : { label: 'Log steps', onPress: () => router.push('/quick') }} />
              )}
              {P.type === 'rest' && <HeroRow title="Rest day" text={floors.rest} />}
              {day === maxDay && reviewDue(T.START, maxDay, quests.review?.end_date ?? null) && (
                <HeroRow title="Weekly review" text={quests.review ? 'A week since the last one' : 'Your first one is ready'}
                  action={{ label: 'Run it', onPress: () => router.navigate({ pathname: '/progress', params: { at: 'review' } }) }} />
              )}
              {!land && <View style={s.hairline} />}
              {!land && <View style={[s.row, { gap: 14 }]}>
                <Tile value={n(Math.abs(kLeft))} label={kLeft >= 0 ? 'kcal left' : 'kcal over'} frac={kc / (P.kcal || 1)} color={kLeft < 0 ? c.warn : c.cat.food.fill} onPress={() => router.navigate('/food')} />
                <Tile value={String(pLeft)} label="g protein to go" frac={pr / (P.protein || 1)} color={c.cat.protein.fill} onPress={() => router.navigate('/food')} ok={hasFood && pLeft === 0} />
                <Tile value={n(steps)} label={`of ${n(P.steps)} steps`} frac={steps / (P.steps || 1)} color={c.cat.move.fill} onPress={() => router.push('/quick')} ok={steps >= P.steps} />
              </View>}
              {stepsSupported && !stepsConnected() && day === maxDay && (
                <Pressable onPress={() => { try { localStorage.setItem('recomp:metab', 'settings'); } catch { /* ignore */ } router.push('/me'); }} accessibilityRole="button">
                  <Text style={[s.label, { color: c.cat.move.ink, fontFamily: font.semibold }]}>Count steps automatically from your phone ›</Text>
                </Pressable>
              )}
            </>
          )}
        </View>

        {!land && <Pressable onPress={() => setQuote(nextQuote())} accessibilityLabel="Next quote"
          style={[s.card, { backgroundColor: c.pauseBg, gap: 14 }]}>
          <Text style={[s.label, { color: c.pauseInk, opacity: 0.7 }]}>
            {P.inRange ? `Day ${dayN} · for when you don't feel like it` : "For the days you don't feel like it"}
          </Text>
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <Text style={{ flex: 1, color: c.pauseInk, fontFamily: font.bold, fontSize: quote.q.length > 100 ? 21 : 26, lineHeight: quote.q.length > 100 ? 26 : 31 }}>
              {quote.q}
            </Text>
            <View style={{ alignItems: 'center' }}>
              <View style={{ width: 112, height: 112, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ position: 'absolute' }}>
                  <Ring pct={pct} size={112} color={c.cat.move.fill} track="#ffffff22" />
                </View>
                <Text style={{ color: c.pauseInk, fontFamily: font.bold, fontSize: 24 }}>{nowKg == null ? '—' : `${Math.round(pct)}%`}</Text>
              </View>
              <Text style={{ color: c.pauseInk, opacity: 0.7, fontSize: 12, fontFamily: font.medium }}>Of goal</Text>
            </View>
          </View>
          <Text style={{ color: c.pauseInk, opacity: 0.7, fontFamily: font.regular, fontSize: 15 }}>{quote.by}</Text>
          <View style={{ height: 1, backgroundColor: '#ffffff1f' }} />
          <Text style={{ color: c.pauseInk, opacity: 0.7, fontFamily: font.regular, fontSize: 14 }}>Your own evidence</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(chips.length ? chips : [{ b: '', t: 'Nothing logged yet. Day one is the only day that is purely a decision.' }]).map((ch, i) => (
              <View key={i} style={{ borderRadius: 999, borderWidth: 1, borderColor: '#ffffff33', paddingHorizontal: 12, paddingVertical: 7 }}>
                <Text style={{ color: c.pauseInk, fontFamily: font.regular, fontSize: 13 }}>
                  {ch.before === false || !ch.before ? ch.t : ''}
                  {ch.b ? <Text style={{ fontFamily: font.bold, color: c.cat.move.fill }}>{ch.b}</Text> : null}
                  {ch.before ? ch.t : ''}
                </Text>
              </View>
            ))}
          </View>
          <Pressable onPress={() => setQuote(nextQuote())} accessibilityLabel="Show another" hitSlop={8}
            style={{ alignSelf: 'flex-start', width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: '#ffffff33', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="shuffle" size={16} color={c.pauseInk} />
          </Pressable>
        </Pressable>}

        {land && !more ? (
          <Pressable onPress={() => setMore(true)} accessibilityRole="button" style={{ alignSelf: 'center', paddingVertical: 14, paddingHorizontal: 22, borderRadius: 999, backgroundColor: c.sheet + 'B3' }}>
            <Text style={[s.label, { color: c.ink2, fontFamily: font.medium }]}>The week, routines and coach notes ▾</Text>
          </Pressable>
        ) : (
          <>
            <WeekBudget />
            <WeekCard />
            <HabitResize />
            <RoutinesGlance />
            <ConsistencyCard />
          </>
        )}

        {(!land || more) && <Text style={[s.label, { marginTop: 8 }]}>
          Project Recomp is a training, nutrition and habits tool. Its targets come from standard formulas and your own logs; they are not medical advice.
        </Text>}
      </ScrollView>
      <Celebrate />
    </SafeAreaView>
  );
}

function Tile({ value, label, frac, color, onPress, ok }: { value: string; label: string; frac: number; color: string; onPress: () => void; ok?: boolean }) {
  const { c, s } = useTheme('move');
  return (
    <Pressable style={{ flex: 1, gap: 6 }} onPress={onPress} accessibilityLabel={`${value} ${label}`}>
      <Text style={[s.stat, ok && { color: c.cat.move.ink }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={s.label} numberOfLines={2}>{label}</Text>
      <Bar frac={frac} color={color} />
    </Pressable>
  );
}

function HeroRow({ title, text, done, action }: { title: string; text: string; done?: boolean; action?: { label: string; onPress: () => void } }) {
  const { c, s } = useTheme('move');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? c.cat.move.fill : c.lineSoft }}>
        <Text style={{ color: done ? c.cat.move.on : c.muted, fontSize: 13, fontFamily: font.bold }}>{done ? '✓' : '·'}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[s.body, { fontFamily: font.semibold }]}>{title}</Text>
        <Text style={s.body2}>{text}</Text>
      </View>
      {action && (
        <Pressable style={[s.outline, { minHeight: 40 }]} onPress={action.onPress}>
          <Text style={s.outlineText}>{action.label}</Text>
        </Pressable>
      )}
    </View>
  );
}
