import 'expo-sqlite/localStorage/install';
import { useMemo, useSyncExternalStore } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import { isDarkPhase, usePhase } from './scene';

/** Space between the screen's edge and the cards, and inside a card. Cards run nearly edge to edge;
 * titles and loose text keep TEXT_INSET more so they don't sit on the glass's edge. */
export const GUTTER = 10, PAD = 16, TEXT_INSET = 10;
/** Width of what sits inside a card, for charts sized in points. */
export const cardInner = (width: number) => Math.min(width, 520) - 2 * GUTTER - 2 * PAD;

// reference/design/tokens.json plus r19's palettes (Me, Settings, Colour). Multi, the default, gives
// each kind of thing its own colour (move, food, protein, train, habit, body) and each screen's
// accent follows its tab. Lime, Cobalt, Violet, Ember and Graphite use one accent everywhere.
const base = {
  light: {
    paper: '#F4F5F1', surface: '#FFFFFF', surface2: '#FAFBF6', ink: '#101210', ink2: '#3B403A', muted: '#5F665D',
    line: '#DFE1DA', lineSoft: '#ECEEE7', warn: '#B05C10', warnSoft: '#FBEBD6', danger: '#B93326', dangerSoft: '#FADCD8',
    gold: '#87680F', goldSoft: '#F8F0D2', pauseBg: '#101210', pauseInk: '#F3F5F0', sheet: '#FFFFFF',
  },
  dark: {
    paper: '#08090A', surface: '#131416', surface2: '#1B1D20', ink: '#F3F5F0', ink2: '#AEB4AB', muted: '#8A9188',
    line: '#242729', lineSoft: '#1C1E20', warn: '#F0A24A', warnSoft: '#33230F', danger: '#FF7466', dangerSoft: '#3A1C19',
    gold: '#E4C468', goldSoft: '#2E2612', pauseBg: '#1F2B0D', pauseInk: '#F3F5F0', sheet: '#131416',
  },
};
const multi = {
  light: { move: ['#9EDB2B', '#0B1203', '#4D7C0F'], food: ['#F59E0B', '#1F1300', '#B45309'], protein: ['#E8336E', '#FFFFFF', '#BE185D'],
    train: ['#2F6BFF', '#FFFFFF', '#1D4ED8'], habit: ['#14B8A6', '#04201C', '#0F766E'], body: ['#7C4DFF', '#FFFFFF', '#6D28D9'] },
  dark: { move: ['#C9F24C', '#0B0D06', '#C9F24C'], food: ['#FBBF24', '#1F1300', '#FBBF24'], protein: ['#FF6B9A', '#2A0612', '#FF8FB3'],
    train: ['#6B9BFF', '#071126', '#8FB2FF'], habit: ['#2DD4BF', '#04201C', '#5EEAD4'], body: ['#A88BFF', '#120A2B', '#C4B0FF'] },
} as const;
export type Category = keyof typeof multi.light;

// r19 :root[data-accent=...]: [accent, soft, ink, on, paper, surface2, line, lineSoft, pauseBg]
type Single = [string, string, string, string, string, string, string, string, string];
const DARK_GROUND = ['#08090A', '#1B1D20', '#242729', '#1C1E20'] as const;
const singles: Record<string, { light: Single; dark: Single }> = {
  lime: { light: ['#C9F24C', '#EEF9CF', '#42620A', '#0B0D06', '#F4F5F1', '#FAFBF6', '#DFE1DA', '#ECEEE7', '#101210'],
    dark: ['#C9F24C', '#1F2B0D', '#C9F24C', '#0B0D06', ...DARK_GROUND, '#1F2B0D'] },
  cobalt: { light: ['#2F6BFF', '#E6EEFF', '#1F4FCC', '#FFFFFF', '#F4F5F8', '#FAFAFC', '#DFE1E7', '#ECEEF3', '#0F1B3D'],
    dark: ['#6B9BFF', '#14213F', '#8FB2FF', '#071126', ...DARK_GROUND, '#14213F'] },
  violet: { light: ['#7C4DFF', '#EFE8FF', '#5B2FD6', '#FFFFFF', '#F5F4F8', '#FBFAFD', '#E2DFE8', '#EEECF3', '#1C1238'],
    dark: ['#A88BFF', '#221740', '#C4B0FF', '#120A2B', ...DARK_GROUND, '#221740'] },
  ember: { light: ['#FF6A2B', '#FFEDE3', '#B8430F', '#1A0C05', '#F5F4F2', '#FBFAF8', '#E3E0DB', '#EEECE8', '#2A140A'],
    dark: ['#FF7A3D', '#3A1C0E', '#FF9D6E', '#1A0C05', ...DARK_GROUND, '#3A1C0E'] },
  dot: { light: ['#000000', '#EAEAEA', '#E5281B', '#FFFFFF', '#EFEFEF', '#F6F6F6', '#D8D8D8', '#E6E6E6', '#000000'],
    dark: ['#FFFFFF', '#1C1C1C', '#FF3B2E', '#000000', '#000000', '#171717', '#2A2A2A', '#1B1B1B', '#0E0E0E'] },
  signal: { light: ['#E5281B', '#FDE3E0', '#B31D12', '#FFFFFF', '#F4F4F2', '#FAFAF9', '#E0E0DD', '#ECECEA', '#16181A'],
    dark: ['#FF3B2E', '#3A1210', '#FF6E64', '#1A0605', ...DARK_GROUND, '#2A0F0D'] },
  teal: { light: ['#0FA89A', '#DDF5F2', '#0B7A70', '#FFFFFF', '#F2F5F4', '#F9FBFA', '#DCE3E1', '#E9EFED', '#0B2421'],
    dark: ['#2DD4BF', '#0D2B27', '#5EEAD4', '#04201C', ...DARK_GROUND, '#0D2B27'] },
  gold: { light: ['#D9A300', '#FBF1D2', '#8A6700', '#1F1600', '#F6F4EE', '#FBFAF5', '#E4E0D4', '#EFECE3', '#241C05'],
    dark: ['#F5C542', '#2E2510', '#F7D774', '#1F1600', ...DARK_GROUND, '#2E2510'] },
  rose: { light: ['#E8336E', '#FCE3EB', '#B8184D', '#FFFFFF', '#F6F3F4', '#FBF9FA', '#E5DEE1', '#F0EAED', '#2A0B16'],
    dark: ['#FF6B9A', '#3A1222', '#FF8FB3', '#2A0612', ...DARK_GROUND, '#3A1222'] },
  // Landscape: one quiet accent that reads on the scene (moonlight on dark skies, deep green on light).
  land: { light: ['#16251B', '#16251B14', '#1F5A3A', '#F2F0E8', '#00000000', '#FFFFFF8C', '#16251B33', '#16251B1F', '#16251B'],
    dark: ['#F2F0E8', '#F2F0E81A', '#F2E9C9', '#0E1322', '#00000000', '#141B33A6', '#F2F0E833', '#F2F0E81F', '#0B1124'] },
  graphite: { light: ['#16181A', '#E9EAE6', '#16181A', '#FFFFFF', '#F4F4F3', '#FAFAF9', '#E0E0DD', '#ECECEA', '#16181A'],
    dark: ['#F3F5F0', '#2A2C2E', '#F3F5F0', '#0B0D0A', ...DARK_GROUND, '#1B1D20'] },
};
export const ACCENTS: [AccentPref, string, string[]][] = [
  ['multi', 'Multi', ['#C9F24C', '#F59E0B', '#E8336E', '#2F6BFF', '#14B8A6', '#7C4DFF']], ['lime', 'Lime', ['#C9F24C']], ['cobalt', 'Cobalt', ['#2F6BFF']],
  ['violet', 'Violet', ['#7C4DFF']], ['ember', 'Ember', ['#FF6A2B']], ['signal', 'Signal', ['#E5281B']], ['teal', 'Teal', ['#0FA89A']],
  ['gold', 'Gold', ['#D9A300']], ['rose', 'Rose', ['#E8336E']], ['graphite', 'Graphite', ['#2A2C2E']],
];
export type AccentPref = 'multi' | 'lime' | 'cobalt' | 'violet' | 'ember' | 'signal' | 'teal' | 'gold' | 'rose' | 'graphite';

// Themes: the ground the app sits on (backgrounds, cards, lines, text). They combine with any
// colour and with light/dark. Dot Matrix also sets its own accent (white, black and one red), to
// match the home screen widgets; True Black is dark only.
export type LookPref = 'landscape' | 'standard' | 'dotmatrix' | 'amoled' | 'paper' | 'forest' | 'ocean' | 'sunset';
type Ground = Partial<typeof base.light>;
const GROUNDS: Record<LookPref, { light?: Ground; dark?: Ground }> = {
  // Landscape: no ground of its own; the scene shows through. Cards are frosted panes of the sky.
  landscape: {
    light: { paper: '#00000000', surface: '#FFFFFFD1', surface2: '#FFFFFFB8', ink: '#14221A', ink2: '#26352B', muted: '#3A483E', line: '#14221A33', lineSoft: '#14221A1F', pauseBg: '#14221A', pauseInk: '#F2F0E8', warn: '#8A3F06', danger: '#9A2418', sheet: '#F4F2EC' },
    dark: { paper: '#00000000', surface: '#0A1024D6', surface2: '#141B33C7', ink: '#F2F0E8', ink2: '#E2DFD4', muted: '#C4C1B6', line: '#F2F0E833', lineSoft: '#F2F0E81F', pauseBg: '#0B1124', pauseInk: '#F2F0E8', sheet: '#0E1322' },
  },
  standard: {},
  dotmatrix: {
    light: { paper: '#EFEFEF', surface: '#FFFFFF', surface2: '#F6F6F6', ink: '#000000', ink2: '#333333', muted: '#6B6B6B', line: '#D8D8D8', lineSoft: '#E6E6E6', pauseBg: '#000000', pauseInk: '#FFFFFF' },
    dark: { paper: '#000000', surface: '#0E0E0E', surface2: '#171717', ink: '#FFFFFF', ink2: '#BDBDBD', muted: '#8C8C8C', line: '#2A2A2A', lineSoft: '#1B1B1B', pauseBg: '#0E0E0E', pauseInk: '#FFFFFF' },
  },
  amoled: { dark: { paper: '#000000', surface: '#0B0B0C', surface2: '#141416', line: '#222326', lineSoft: '#17181A', pauseBg: '#0B0B0C' } },
  paper: {
    light: { paper: '#F3EEE4', surface: '#FFFCF6', surface2: '#F8F3EA', ink: '#1E1A14', ink2: '#4A4238', muted: '#7A6F60', line: '#E2D9C9', lineSoft: '#ECE5D8', pauseBg: '#2A241B' },
    dark: { paper: '#14110D', surface: '#1E1A15', surface2: '#26211B', ink: '#F3ECE0', ink2: '#C4B8A6', muted: '#978B79', line: '#332C24', lineSoft: '#29231D', pauseBg: '#2A241B' },
  },
  forest: {
    light: { paper: '#ECF2EC', surface: '#FFFFFF', surface2: '#F4F8F4', line: '#D6E2D7', lineSoft: '#E4ECE5', pauseBg: '#0F2418' },
    dark: { paper: '#08120C', surface: '#0F1C14', surface2: '#16261C', line: '#1F3326', lineSoft: '#18291E', pauseBg: '#122A1B' },
  },
  ocean: {
    light: { paper: '#EBF1F6', surface: '#FFFFFF', surface2: '#F3F7FA', line: '#D3DEE8', lineSoft: '#E2EAF1', pauseBg: '#0B1D2E' },
    dark: { paper: '#07111B', surface: '#0E1B28', surface2: '#142434', line: '#1D3044', lineSoft: '#172838', pauseBg: '#102538' },
  },
  sunset: {
    light: { paper: '#F7EDEA', surface: '#FFFFFF', surface2: '#FBF4F2', line: '#EBD9D3', lineSoft: '#F2E6E2', pauseBg: '#2A1219' },
    dark: { paper: '#170D12', surface: '#22141B', surface2: '#2C1A23', line: '#3A2330', lineSoft: '#2F1D27', pauseBg: '#2E1520' },
  },
};
export const LOOKS: [LookPref, string, string][] = [
  ['landscape', 'Landscape', 'A living sky that follows the time of day'],
  ['standard', 'Standard', 'The original look'], ['dotmatrix', 'Dot Matrix', 'Black, white and one red, like the widgets'],
  ['amoled', 'True Black', 'Pure black, for OLED screens (dark only)'], ['paper', 'Paper', 'Warm off-white and ink'],
  ['forest', 'Forest', 'Deep greens'], ['ocean', 'Ocean', 'Navy and blue-grey'], ['sunset', 'Sunset', 'Plum and rose'],
];
/** A few colours to preview a theme in the picker: [paper, surface, ink]. */
export function lookSwatch(look: LookPref, scheme: 'light' | 'dark') {
  const g = { ...base[scheme], ...(GROUNDS[look][scheme] ?? {}) };
  return [g.paper, g.surface, g.ink];
}
export type ThemePref = 'auto' | 'light' | 'dark';

/** CSS color-mix(in srgb, a p%, b) for two #rrggbb colours. */
export function mix(a: string, b: string, p: number) {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(ch(a, i) * p + ch(b, i) * (1 - p)).toString(16).padStart(2, '0')).join('');
}

export type Cat = { fill: string; on: string; ink: string; soft: string };
function build(scheme: 'light' | 'dark', accent0: AccentPref, look: LookPref) {
  const cat = {} as Record<Category, Cat>;
  const ground = GROUNDS[look][scheme] ?? {};
  const accent = (look === 'dotmatrix' ? 'dot' : look === 'landscape' ? 'land' : accent0) as AccentPref;
  if (accent === 'multi') {
    const b = { ...base[scheme], ...(scheme === 'light' ? { paper: '#F4F4F2', surface2: '#FAFAF8', line: '#E1E1DC', lineSoft: '#EDEDE9', pauseBg: '#141618' } : { pauseBg: '#1A1C20' }), ...ground };
    (Object.keys(multi[scheme]) as Category[]).forEach((k) => {
      const [fill, on, ink] = multi[scheme][k];
      cat[k] = { fill, on, ink, soft: mix(fill, b.surface, scheme === 'dark' ? 0.22 : 0.16) };
    });
    return { ...b, cat, multi: true, look };
  }
  const [fill, soft, ink, on, paper, surface2, line, lineSoft, pauseBg] = singles[accent][scheme];
  const b = { ...base[scheme], paper, surface2, line, lineSoft, pauseBg, ...ground };
  // The soft tint follows the theme's card colour so it sits right on every ground.
  const soft2 = look === 'standard' || look === 'dotmatrix' || look === 'landscape' ? soft : mix(fill, b.surface, scheme === 'dark' ? 0.2 : 0.14);
  (Object.keys(multi.light) as Category[]).forEach((k) => { cat[k] = { fill, on, ink, soft: soft2 }; });
  return { ...b, cat, multi: false, look };
}
export type Palette = ReturnType<typeof build>;
const cache = new Map<string, Palette>();
const paletteFor = (scheme: 'light' | 'dark', accent: AccentPref, look: LookPref) => {
  const k = scheme + accent + look; if (!cache.has(k)) cache.set(k, build(scheme, accent, look)); return cache.get(k)!;
};

// Theme and colour preferences, kept on the phone (r19 goa:theme / goa:accent).
let prefs: { theme: ThemePref; accent: AccentPref; look: LookPref } = { theme: 'auto', accent: 'multi', look: 'landscape' };
try {
  const t = globalThis.localStorage?.getItem('recomp:theme'); const a = globalThis.localStorage?.getItem('recomp:accent');
  if (t === 'light' || t === 'dark' || t === 'auto') prefs.theme = t;
  if (a && ACCENTS.some((x) => x[0] === a)) prefs.accent = a as AccentPref;
  const l = globalThis.localStorage?.getItem('recomp:look');
  if (l && LOOKS.some((x) => x[0] === l)) prefs.look = l as LookPref;
  // The redesign: everyone moves to Landscape once; other looks stay in Settings.
  if (globalThis.localStorage?.getItem('recomp:land1') !== '1') { prefs.look = 'landscape'; globalThis.localStorage?.setItem('recomp:land1', '1'); globalThis.localStorage?.setItem('recomp:look', 'landscape'); }
} catch { /* storage unavailable */ }
const subs = new Set<() => void>();
export const getPrefs = () => prefs;
export function setPrefs(p: Partial<typeof prefs>) {
  prefs = { ...prefs, ...p };
  applyFonts(prefs.look);
  try { localStorage.setItem('recomp:theme', prefs.theme); localStorage.setItem('recomp:accent', prefs.accent); localStorage.setItem('recomp:look', prefs.look); } catch { /* ignore */ }
  subs.forEach((f) => f());
}
export const usePrefs = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, getPrefs, getPrefs);

// Each look's type. The display faces are for titles and moments; the others for words and numbers.
//   display: screen titles · displayMedium: card titles · displayBold: Food's title
//   displayHeavy: Train's exercise names and counts · displayItalic: Today's headline, ceremonies
//   mono: small instrument labels (sets, timers)
type Fonts = { regular: string; medium: string; semibold: string; bold: string; num: string; display: string; displayMedium: string; displayBold: string; displayHeavy: string; displayItalic: string; mono: string };
const JOST: Fonts = { regular: 'Jost_400Regular', medium: 'Jost_500Medium', semibold: 'Jost_600SemiBold', bold: 'Jost_700Bold', num: 'Jost_700Bold',
  display: 'Jost_700Bold', displayMedium: 'Jost_700Bold', displayBold: 'Jost_700Bold', displayHeavy: 'Jost_700Bold', displayItalic: 'Jost_600SemiBold', mono: 'Jost_500Medium' };
// Landscape: one family, many moods. Fraunces carries every title and number, light and italic on
// Today, heavier on Food, heaviest on Train; Geist carries the words; Geist Mono the small labels.
const LAND: Fonts = { regular: 'Geist_400Regular', medium: 'Geist_500Medium', semibold: 'Geist_600SemiBold', bold: 'Geist_600SemiBold', num: 'Fraunces_500Medium',
  display: 'Fraunces_400Regular', displayMedium: 'Fraunces_500Medium', displayBold: 'Fraunces_600SemiBold', displayHeavy: 'Fraunces_900Black', displayItalic: 'Fraunces_300Light_Italic', mono: 'GeistMono_400Regular' };
const DOTFONTS: Fonts = { regular: 'SpaceGrotesk_400Regular', medium: 'SpaceGrotesk_500Medium', semibold: 'SpaceGrotesk_700Bold', bold: 'SpaceGrotesk_700Bold', num: 'Doto_900Black',
  display: 'SpaceGrotesk_700Bold', displayMedium: 'SpaceGrotesk_700Bold', displayBold: 'SpaceGrotesk_700Bold', displayHeavy: 'Doto_900Black', displayItalic: 'SpaceGrotesk_500Medium', mono: 'SpaceGrotesk_500Medium' };
/** The app's type. Screens read it as they render, so it follows the theme: Dot Matrix swaps in
 *  Space Grotesk for text and Doto (dot-matrix) for big numbers. */
export const font: Fonts = { ...JOST };
function applyFonts(look: LookPref) { Object.assign(font, look === 'dotmatrix' ? DOTFONTS : look === 'landscape' ? LAND : JOST); }
applyFonts(prefs.look);

const makeStyles = (c: Palette, accent: Cat) =>
  StyleSheet.create({
    screen: { flexGrow: 1, backgroundColor: c.paper, paddingHorizontal: GUTTER, paddingTop: 8, paddingBottom: 120, gap: 14 },
    title: { color: c.ink, fontSize: c.look === 'landscape' ? 38 : 32, fontFamily: c.look === 'landscape' ? font.display : font.bold, letterSpacing: c.look === 'landscape' ? -0.8 : 0 },
    cardTitle: { color: c.ink, fontSize: c.look === 'landscape' ? 23 : 23, fontFamily: c.look === 'landscape' ? font.displayMedium : font.bold, letterSpacing: c.look === 'landscape' ? -0.4 : 0 },
    section: { color: c.ink, fontSize: 19, fontFamily: font.semibold },
    stat: { color: c.ink, fontSize: c.look === 'landscape' ? 26 : 23, fontFamily: c.look === 'dotmatrix' || c.look === 'landscape' ? font.num : font.semibold, fontVariant: ['tabular-nums'] },
    row16: { color: c.ink, fontSize: 16, fontFamily: font.regular },
    body: { color: c.ink, fontSize: 15, fontFamily: font.regular },
    body2: { color: c.ink2, fontSize: 15, fontFamily: font.regular },
    label: { color: c.muted, fontSize: 13, fontFamily: font.regular },
    num: { fontVariant: ['tabular-nums'] },
    error: { color: c.danger, fontSize: 13, fontFamily: font.regular },
    card: { backgroundColor: c.surface, borderRadius: c.look === 'dotmatrix' ? 24 : c.look === 'landscape' ? 22 : 16, padding: PAD, gap: 12, ...(c.look === 'dotmatrix' ? { borderWidth: 1, borderColor: c.line } : null) },
    input: {
      backgroundColor: c.surface2, color: c.ink, borderColor: c.lineSoft, borderWidth: 1, borderRadius: 12, minWidth: 0,
      paddingHorizontal: 14, minHeight: 48, fontSize: 16, fontFamily: font.regular, fontVariant: ['tabular-nums'],
    },
    primary: { backgroundColor: accent.fill, borderRadius: c.look === 'dotmatrix' || c.look === 'landscape' ? 999 : 14, minHeight: 52, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
    primaryText: { color: accent.on, fontFamily: font.bold, fontSize: 16 },
    outline: { borderColor: c.look === 'landscape' ? c.ink + '8C' : c.line, borderWidth: c.look === 'landscape' ? 1.5 : 1, borderRadius: c.look === 'landscape' ? 999 : 14, minHeight: 48, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
    outlineText: { color: c.ink, fontSize: 15, fontFamily: font.medium },
    chip: { backgroundColor: c.surface2, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
    chipText: { color: c.ink2, fontSize: 13, fontFamily: font.regular },
    row: { flexDirection: 'row', gap: 10 },
    hairline: { height: StyleSheet.hairlineWidth, backgroundColor: c.lineSoft },
  });

/** accentOf: which category colours this screen's one primary button (Today move, Food food, ...). */
export function useTheme(accentOf: Category = 'move') {
  const sys = useColorScheme() === 'dark' ? 'dark' : 'light';
  const p = usePrefs();
  const phase = usePhase();
  // Landscape takes its light or dark from the sky on screen, not from a setting.
  const scheme = p.look === 'landscape' ? (isDarkPhase(phase) ? 'dark' : 'light') : p.look === 'amoled' ? 'dark' : p.theme === 'auto' ? sys : p.theme;
  return useMemo(() => {
    const c = paletteFor(scheme, p.accent, p.look);
    const accent = c.cat[accentOf];
    return { c, accent, s: makeStyles(c, accent), dark: scheme === 'dark' };
  }, [scheme, accentOf, p.accent, p.look]);
}

/** A panel of frosted glass for words and numbers that sit straight on the Landscape sky: the
 *  same translucent fill and hairline edge as its cards, so the stars stay behind, not among them. */
export const glass = (c: { surface: string; lineSoft: string }) => ({
  backgroundColor: c.surface, borderRadius: 22, borderWidth: 1, borderColor: c.lineSoft, paddingVertical: 16, paddingHorizontal: PAD,
});
