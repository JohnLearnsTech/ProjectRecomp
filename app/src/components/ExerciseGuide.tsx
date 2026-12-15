// How an exercise looks and what it works: two photos that alternate (start and end of the
// movement) and a front-and-back body diagram with the working muscles filled in.
import { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { Pressable } from './Press';
import Body, { type ExtendedBodyPart, type Slug } from 'react-native-body-highlighter';
import { exInfo, muscleWords, REGION } from '../domain/exinfo';
import { font, useTheme } from '../lib/theme';

/** Every part of the body diagram except the head, which keeps the library's light grey. */
const BODY: Slug[] = ['abs', 'adductors', 'ankles', 'biceps', 'calves', 'chest', 'deltoids', 'feet', 'forearm', 'gluteal', 'hair', 'hamstring', 'hands', 'knees', 'lower-back', 'neck', 'obliques', 'quadriceps', 'tibialis', 'trapezius', 'triceps', 'upper-back'];
const lum = (h: string) => { const n = (i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) / 255; return 0.2126 * n(0) + 0.7152 * n(1) + 0.0722 * n(2); };
import { hasDrawing, MovePlayer, MoveThumb } from './MoveView';

/** Fetch the photos for a session ahead of time, so they are there in a gym with poor signal. */
export function prefetchExercises(names: string[]) {
  names.filter((n) => !hasDrawing(n)).forEach((n) => exInfo(n).frames?.forEach((u) => { Image.prefetch(u).catch(() => {}); }));
}

/** The small picture on an exercise row; a plain tile when there is no photo. */
export function ExerciseThumb({ name, size = 46 }: { name: string; size?: number }) {
  if (hasDrawing(name)) return <MoveThumb name={name} size={size} />;
  return <PhotoThumb name={name} size={size} />;
}

function PhotoThumb({ name, size }: { name: string; size: number }) {
  const { c } = useTheme('train');
  const f = exInfo(name).frames;
  const [bad, setBad] = useState(false);
  return (
    <View style={{ width: size, height: size, borderRadius: 10, overflow: 'hidden', backgroundColor: c.surface2, borderWidth: 1, borderColor: c.lineSoft }}>
      {f && !bad && <Image source={{ uri: f[1] }} style={{ width: size, height: size }} resizeMode="cover" onError={() => setBad(true)} accessibilityIgnoresInvertColors />}
    </View>
  );
}

function Frames({ frames, name }: { frames: [string, string]; name: string }) {
  const { c } = useTheme('train');
  const [i, setI] = useState(0), [play, setPlay] = useState(true), [bad, setBad] = useState(false);
  useEffect(() => { if (!play) return; const t = setInterval(() => setI((x) => 1 - x), 1100); return () => clearInterval(t); }, [play]);
  if (bad) return null;
  // Both frames stay mounted and only their opacity changes, so the swap never flashes.
  return (
    <Pressable onPress={() => setPlay(!play)} accessibilityLabel={`${name}: ${play ? 'pause' : 'play'} the demonstration`}
      style={{ aspectRatio: 1.5, borderRadius: 14, overflow: 'hidden', backgroundColor: '#000' }}>
      {frames.map((u, k) => <Image key={u} source={{ uri: u }} resizeMode="contain" onError={() => setBad(true)} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: k === i ? 1 : 0 }} />)}
      <View style={{ position: 'absolute', right: 8, bottom: 8, borderRadius: 999, backgroundColor: '#000000aa', paddingHorizontal: 10, paddingVertical: 4 }}>
        <Text style={{ fontFamily: font.semibold, fontSize: 11, color: '#fff' }}>{play ? (i ? 'End' : 'Start') : 'Paused · tap to play'}</Text>
      </View>
      <View style={{ position: 'absolute', left: 8, bottom: 10, flexDirection: 'row', gap: 4 }}>
        {[0, 1].map((k) => <View key={k} style={{ width: 16, height: 3, borderRadius: 2, backgroundColor: k === i ? c.cat.train.fill : '#ffffff66' }} />)}
      </View>
    </Pressable>
  );
}

export function ExerciseGuide({ name, framesOnly, noFrames }: { name: string; framesOnly?: boolean; noFrames?: boolean }) {
  const { c, s } = useTheme('train');
  const x = exInfo(name);
  // Fixed, bright colours rather than the theme's accent: the working muscles must jump out from the
  // resting ones in every look. Red-orange works, amber helps (they differ in lightness too, not only hue),
  // on a quiet grey body. A dark card gets a darker body and slightly lighter brights.
  const dark = lum(c.ink) > 0.5;
  const strong = dark ? '#FF6A4D' : '#F2421B', light = dark ? '#FFC94D' : '#FFB020';
  const rest = dark ? '#3B424C' : '#D5D9D3', seam = dark ? '#1B2029' : '#FFFFFF';
  // Primary muscles at full colour, supporting ones lighter; a region both lists name stays primary.
  const parts = new Map<string, number>();
  x.secondary.forEach((m) => { if (REGION[m]) parts.set(REGION[m], 2); });
  x.primary.forEach((m) => { if (REGION[m]) parts.set(REGION[m], 1); });
  const data: ExtendedBodyPart[] = [...parts].map(([slug, intensity]) => ({ slug: slug as Slug, intensity }));
  // The library's own parts carry a built-in dark grey that beats its defaultFill, so every part not
  // highlighted is given the quiet body colour here (the head keeps its own lighter grey; hair a shade deeper).
  const shown: ExtendedBodyPart[] = [...data, ...BODY.filter((sl) => !parts.has(sl)).map((sl) => ({ slug: sl, styles: { fill: sl === 'hair' ? (dark ? '#5A626C' : '#A9AFA8') : rest } }))];
  const body = (side: 'front' | 'back') => (
    <View style={{ alignItems: 'center', gap: 2 }}>
      <Body data={shown} side={side} gender="male" scale={0.62} colors={[strong, light]} border={seam} defaultFill={rest} />
      <Text style={{ fontFamily: font.regular, fontSize: 11, color: c.muted }}>{side === 'front' ? 'Front' : 'Back'}</Text>
    </View>
  );
  // A drawing, when there is one, replaces the photos (and the "similar movement" note).
  const drawn = hasDrawing(name);
  const demo = drawn ? <MovePlayer name={name} /> : x.frames ? <Frames frames={x.frames} name={name} /> : null;
  if (!demo && !data.length) return null;
  if (framesOnly) return demo;
  return (
    <View style={{ gap: 10 }}>
      {!noFrames && demo}
      {!drawn && x.frames && x.like && <Text style={[s.label, { marginTop: -4 }]}>Shown: {x.like}, a similar movement. Follow the notes for your version.</Text>}
      {data.length > 0 && (
        <View style={{ borderRadius: 14, borderWidth: 1, borderColor: c.lineSoft, backgroundColor: c.surface, padding: 12, gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-evenly' }}>{body('front')}{body('back')}</View>
          <View style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: strong }} />
              <Text style={[s.body2, { flex: 1 }]}><Text style={{ fontFamily: font.bold, color: c.ink }}>Works </Text>{muscleWords(x.primary)}</Text>
            </View>
            {x.secondary.length > 0 && (
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: light }} />
                <Text style={[s.body2, { flex: 1 }]}><Text style={{ fontFamily: font.bold, color: c.ink }}>Helps </Text>{muscleWords(x.secondary)}</Text>
              </View>
            )}
          </View>
        </View>
      )}
    </View>
  );
}
