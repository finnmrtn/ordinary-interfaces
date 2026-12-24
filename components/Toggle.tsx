import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Sign } from './parts';
import { Press, tick, useTheme, webKeys } from './theme';

type Props = { icon: string; label: string; value: boolean; onChange: (value: boolean) => void; /** Only the sign. The label is still read out. */ bare?: boolean; /** Fill the sign while it is on. For closed shapes. */ fill?: boolean; disabled?: boolean };

/** A button that stays down. For things that are on or off right where you use them. */
export function Toggle({ icon, label, value, onChange, bare, fill, disabled }: Props) {
  const t = useTheme();
  const on = useSharedValue(value ? 1 : 0);
  const hop = useSharedValue(0);
  const first = React.useRef(true);
  useEffect(() => {
    on.value = withTiming(value ? 1 : 0, { duration: 160 });
    if (!first.current) hop.value = withSequence(withTiming(1, { duration: 80 }), withSpring(0, t.bounce));
    first.current = false;
  }, [value, on, hop, t.bounce]);
  const face = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(on.value, [0, 1], [t.muted, t.accent]) }));
  const word = useAnimatedStyle(() => ({ color: interpolateColor(on.value, [0, 1], [t.text, t.onAccent]) }));
  const sign = useAnimatedStyle(() => ({ transform: [{ scale: 1 - hop.value * 0.22 }] }));
  const lit = useAnimatedStyle(() => ({ opacity: on.value }));
  const dim = useAnimatedStyle(() => ({ opacity: 1 - on.value }));
  const flip = () => {
    if (disabled) return;
    tick('snap');
    onChange(!value);
  };
  return (
    <Press give={0.04} radius={t.radius} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: value, disabled }} aria-pressed={value} disabled={disabled} onPress={flip} {...webKeys({ ' ': flip }, false)} style={{ opacity: disabled ? 0.45 : 1 }}>
      <Animated.View style={[s.box, bare ? s.bare : s.wide, { borderRadius: t.radius }, face]}>
        <Animated.View style={sign}>
          <Animated.View style={dim}><Sign d={icon} color={t.text} /></Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, lit]}><Sign d={icon} color={t.onAccent} fill={fill ? t.onAccent : undefined} /></Animated.View>
        </Animated.View>
        {!bare && <Animated.Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[s.word, { fontFamily: t.font }, word]}>{label}</Animated.Text>}
      </Animated.View>
    </Press>
  );
}

const s = StyleSheet.create({
  box: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  bare: { width: 48 },
  wide: { paddingLeft: 14, paddingRight: 18 },
  word: { fontSize: 16, fontWeight: '500', flexShrink: 1 },
});
