import { useCallback, useRef } from 'react';
import { Pressable as RNPressable, StyleSheet, type GestureResponderEvent, type LayoutChangeEvent, type PressableProps } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

const APressable = Animated.createAnimatedComponent(RNPressable);

/** How long the dip lasts at least, so a quick tap still shows it. */
const MIN_MS = 110;
/** Pressed state: dimmed, and pushed in a little. The push is a few points whatever the size,
 * so a small icon button shows it clearly and a full-width card does not lurch. */
const DIM = 0.7;
const pushFor = (w: number) => 1 - Math.min(0.06, 10 / Math.max(w, 1));

/**
 * The app's Pressable: same props as React Native's, plus a press state on every tap
 * (dims and pushes in while held, springs back on release). With reduced motion on, it only dims.
 * Styles that set their own opacity (a disabled look) keep it; the dim is relative to it.
 */
export function Pressable(props: PressableProps) {
  const { onPressIn, onPressOut, onLayout, style, onPress, onLongPress, disabled } = props;
  const p = useSharedValue(0);
  const push = useSharedValue(0.96);
  const t0 = useRef(0);
  const still = useReducedMotion();
  const live = !disabled && !!(onPress || onLongPress);
  const flat = typeof style === 'function' ? null : StyleSheet.flatten(style);
  const base = flat?.opacity == null ? 1 : +flat.opacity;
  // A style with its own transform keeps it: only the dim applies there.
  const scaleOk = !still && !flat?.transform;

  const anim = useAnimatedStyle(() => {
    const o = base * (1 - (1 - DIM) * p.value);
    return scaleOk ? { opacity: o, transform: [{ scale: 1 - (1 - push.value) * p.value }] } : { opacity: o };
  }, [base, scaleOk]);

  const inH = useCallback((e: GestureResponderEvent) => {
    if (live) { t0.current = Date.now(); p.set(withTiming(1, { duration: 70 })); }
    onPressIn?.(e);
  }, [live, onPressIn, p]);
  const outH = useCallback((e: GestureResponderEvent) => {
    if (live) {
      // A quick tap releases before the dip has drawn: finish it first, hold briefly, then spring back.
      const held = Date.now() - t0.current, back = withSpring(0, { damping: 15, stiffness: 260, mass: 0.6 });
      p.set(held >= MIN_MS ? back : withSequence(withTiming(1, { duration: 60 }), withDelay(Math.max(0, MIN_MS - held - 60), back)));
    }
    onPressOut?.(e);
  }, [live, onPressOut, p]);
  const layH = useCallback((e: LayoutChangeEvent) => {
    push.set(pushFor(Math.max(e.nativeEvent.layout.width, e.nativeEvent.layout.height)));
    onLayout?.(e);
  }, [onLayout, push]);

  // A short press delay: a finger that lands on a card to scroll does not flash it, and a quick tap
  // still gets the press in (React Native signals it on release) and the dip after it.
  return <APressable unstable_pressDelay={50} {...props} onPressIn={inH} onPressOut={outH} onLayout={layH} style={typeof style === 'function' ? style : [style, anim]} />;
}
