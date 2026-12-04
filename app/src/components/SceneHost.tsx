// The scene behind the app's screens, fed from the log: the moon is the share of the goal reached
// and each habit is a flower (by day) or a firefly once met (at night). Only for Landscape.
import { useEffect } from 'react';
import { habitMet } from '../domain/days';
import { useDays } from '../lib/days';
import { useRecomp } from '../lib/recomp';
import { setSceneOverride, usePhase, type Phase } from '../lib/scene';
import { usePrefs } from '../lib/theme';
import { Scene } from './Scene';

export function SceneHost({ phase: own }: { phase?: Phase }) {
  const { look } = usePrefs();
  const clock = usePhase();
  const { engine, maxDay } = useRecomp();
  const { D, habits, loaded } = useDays();
  // A screen with its own sky (a training session) holds it while it is open.
  useEffect(() => { if (!own) return; setSceneOverride(own); return () => setSceneOverride(null); }, [own]);
  if (look !== 'landscape') return null;
  const { START_KG, TARGET_KG } = engine.T;
  const last = loaded ? D.series().filter((x) => x.w != null).pop()?.w ?? null : null;
  // On the day the goal is reached the moon is full, whatever the real one is doing.
  const fullMoon = last != null && (START_KG > TARGET_KG ? last <= TARGET_KG : last >= TARGET_KG);
  const hs = loaded ? habits.map((h) => { const v = D.habitVal(maxDay, h.id); return { met: v != null && habitMet(h, v) }; }) : [];
  return <Scene phase={own ?? clock} fullMoon={fullMoon} habits={hs} />;
}
