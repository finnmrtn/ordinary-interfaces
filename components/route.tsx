import React, { useEffect } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { SIDE } from './parts';
import { numberOf, useTheme, wordOf, type Theme } from './theme';

/** Says that something new waits. Up to 99, or a dot when the number does not matter. */
export type Count = number | true;
export const countText = (t: Theme, n: Count) => (n === true ? '' : n > 99 ? `${numberOf(t, 99)}+` : numberOf(t, n));
/** The same read out: 3 new, or 3 and your word for it. */
export const newOnes = (t: Theme, n: Count, says?: string) => (n === true ? says ?? wordOf(t, 'fresh') : says ? `${numberOf(t, n)} ${says}` : wordOf(t, 'freshOnes', '', n));

/**
 * One moving mark, shared by every bar. It travels to the chosen place and gets a little longer on the way.
 * It moves by share of the row, so it is right before anything was measured.
 * Outside of the row, `at` below 0 or past the end, it has shrunk away over the edge it left by.
 */
export function Mark({ at, of, style, inner }: { at: number; of: number; style?: StyleProp<ViewStyle>; inner?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const x = useSharedValue(at);
  const tail = useSharedValue(at);
  useEffect(() => {
    x.value = withSpring(at, t.spring);
    tail.value = withSpring(at, { ...t.spring, duration: t.spring.duration * 1.35 });
  }, [at, x, tail, t.spring]);
  const move = useAnimatedStyle(() => {
    const a = Math.max(0, Math.min(x.value, tail.value)), b = Math.min(of - 1, Math.max(x.value, tail.value)), wide = Math.max(0, b - a + 1);
    return { [SIDE.start]: `${(Math.min(a, of) / of) * 100}%`, width: `${(wide / of) * 100}%`, opacity: Math.min(1, wide) } as object;
  });
  return <View aria-hidden style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, pointerEvents: 'none' }, style]}><Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, alignItems: 'center' }, move]}><View style={inner} /></Animated.View></View>;
}
