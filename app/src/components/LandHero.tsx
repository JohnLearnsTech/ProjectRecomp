// Today's opening lines in the Landscape look: whether the day is won (or what wins it), three
// numbers, and today's routines hour by hour, each ticked with one tap. Written straight onto the sky, in the
// clear top-left the scene keeps free of stars.
import { Text, View } from 'react-native';
import { Pressable } from './Press';
import { floorFor } from '../domain/game';
import { proteinFloor } from '../domain/plan';
import { useDays } from '../lib/days';
import { useGame } from '../lib/game';
import { useRecomp } from '../lib/recomp';
import { useRoutines } from '../lib/routines';
import { RoutineChecks } from './RoutineChecks';
import { font, glass, TEXT_INSET, useTheme } from '../lib/theme';

const n = (x: number) => Math.round(x).toLocaleString('en-IN');

export function LandHero() {
  const { engine, day, maxDay } = useRecomp();
  const { D, entries, habits, loaded } = useDays();
  const g = useGame();
  const R = useRoutines();
  const { c } = useTheme();
  if (!loaded || day !== maxDay) return null;
  const P = engine.plan(maxDay), e = entries[maxDay] ?? {};
  const f = floorFor(engine, maxDay, e, habits, proteinFloor(engine.PROFILE, engine.G), D.trainedOn(maxDay));
  const won = !!g?.today?.won || f.met;
  const stars = g?.totalWon ?? 0;
  const headline = !P.inRange ? 'A quiet day.' : won ? 'Today is won.' : P.type === 'lift' ? 'Two exercises win today.' : P.type === 'cardio' ? 'Ten minutes of walking wins today.' : 'Rest, and keep it simple.';
  const lead = !P.inRange ? '' : won
    ? `A new star tonight, your ${stars}${stars % 10 === 1 && stars !== 11 ? 'st' : stars % 10 === 2 && stars !== 12 ? 'nd' : stars % 10 === 3 && stars !== 13 ? 'rd' : 'th'}.${g?.level.next ? ` ${g.level.next.need} more to ${g.level.next.name}.` : ''}`
    : f.text;
  const kLeft = Math.round(P.kcal - +(e.kcal ?? 0)), pLeft = Math.max(0, Math.round(P.protein - +(e.protein ?? 0))), steps = +(e.steps ?? 0);
  const next = R.today.find((x) => !x.done);
  const big = { fontFamily: font.num, fontSize: 30, letterSpacing: -0.6, color: c.ink, fontVariant: ['tabular-nums' as const] };
  const small = { fontFamily: font.regular, fontSize: 13, color: c.ink2, marginTop: 2 };
  return (
    <View style={{ gap: 22, paddingTop: 6, paddingBottom: 10 }}>
      <View style={{ gap: 10, maxWidth: 320 + 2 * TEXT_INSET, paddingHorizontal: TEXT_INSET }}>
        <Text style={{ fontFamily: font.displayItalic, fontSize: 38, lineHeight: 42, letterSpacing: -0.8, color: c.ink }} accessibilityRole="header">{headline}</Text>
        {!!lead && <Text style={{ fontFamily: font.regular, fontSize: 15.5, lineHeight: 23, color: c.ink2 }}>{lead}</Text>}
      </View>
      {(P.inRange || next) && <View style={[glass(c), { gap: 16 }]}>
      {P.inRange && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Text style={big}>{n(Math.abs(kLeft))}</Text><Text style={small}>{kLeft >= 0 ? 'kcal left' : 'kcal over'}</Text></View>
          <View style={{ flex: 1 }}><Text style={big}>{pLeft}<Text style={{ fontSize: 18 }}> g</Text></Text><Text style={small}>protein to go</Text></View>
          <View style={{ flex: 1 }}><Text style={big}>{steps >= 10000 ? (steps / 1000).toFixed(1) : n(steps)}{steps >= 10000 ? <Text style={{ fontSize: 18 }}>k</Text> : null}</Text><Text style={small}>of {n(P.steps)} steps</Text></View>
        </View>
      )}
      <RoutineChecks divider={P.inRange} />
      </View>}
    </View>
  );
}
