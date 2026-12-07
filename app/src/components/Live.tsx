// A small piece of a screen that redraws itself on a clock, so the screen around it doesn't.
// A whole screen re-rendering every second (or four times a second) is what makes a phone feel
// heavy; a clock's text re-rendering costs next to nothing.
import { useEffect, useState, type ReactElement } from 'react';

export function Live({ every = 1000, on = true, children }: { every?: number; on?: boolean; children: (now: number) => ReactElement | null }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!on) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(t);
  }, [every, on]);
  return children(on ? now : Date.now());
}
