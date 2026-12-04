// The Landscape look's scene: which sky the app shows. It follows the clock (dawn, day, dusk,
// night); a screen can ask for its own (Train shows a sunrise) while it is in front.
import { useSyncExternalStore } from 'react';

export type Phase = 'dawn' | 'day' | 'dusk' | 'night' | 'sunrise';

export function phaseAt(d = new Date()): Phase {
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 5 && h < 9) return 'dawn';
  if (h >= 9 && h < 16.5) return 'day';
  if (h >= 16.5 && h < 19) return 'dusk';
  return 'night';
}
/** Dark skies take light text; light skies take dark text. */
export const isDarkPhase = (p: Phase) => p === 'night' || p === 'dusk' || p === 'sunrise';

let clock: Phase = phaseAt();
let override: Phase | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
let timer: ReturnType<typeof setInterval> | null = null;
function ensureTimer() {
  if (timer) return;
  timer = setInterval(() => { const p = phaseAt(); if (p !== clock) { clock = p; emit(); } }, 60000);
}
export const currentPhase = (): Phase => override ?? clock;
/** A screen's own sky while it is focused; null gives the sky back to the clock. */
export function setSceneOverride(p: Phase | null) { if (p !== override) { override = p; emit(); } }
export function usePhase(): Phase {
  ensureTimer();
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, currentPhase, currentPhase);
}

/** A small seeded random generator, so a scene draws the same every time. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
