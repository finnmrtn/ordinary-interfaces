import React, { useEffect } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from './theme';

/** Says that something new waits. Up to 99, or a dot when the number does not matter. */
export type Count = number | true;
export const countText = (n: Count) => (n === true ? '' : n > 99 ? '99+' : String(n));

/**
 * One moving mark, shared by every bar. It travels to the chosen place and gets a little longer on the way.
 * It moves by share of the row, so it is right before anything was measured.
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
    const a = Math.max(0, Math.min(x.value, tail.value)), b = Math.min(of - 1, Math.max(x.value, tail.value));
    return { left: `${(a / of) * 100}%`, width: `${((b - a + 1) / of) * 100}%` };
  });
  return <View aria-hidden style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, pointerEvents: 'none' }, style]}><Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, alignItems: 'center' }, move]}><View style={inner} /></Animated.View></View>;
}
