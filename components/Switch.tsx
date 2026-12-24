import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Drawn, SIGNS, Spin } from './parts';
import { Press, tick, useTheme, webKeys } from './theme';

type Props = { value: boolean; onValueChange: (value: boolean) => void; label: string; /** While your server thinks about it. It has moved already, and a ring turns in the knob. */ busy?: boolean; /** A tick in the knob while it is on, for those who cannot tell by the colour. */ mark?: boolean; disabled?: boolean };

const WIDTH = 46;
const KNOB = 22;

export function Switch({ value, onValueChange, label, busy, mark, disabled }: Props) {
  const t = useTheme();
  const on = useSharedValue(value ? 1 : 0);
  const press = useSharedValue(0);

  useEffect(() => {
    on.value = withSpring(value ? 1 : 0, t.bounce);
  }, [value, on, t.bounce]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.value, [0, 1], ['#8e8e96', t.accent]),
  }));
  // While held, the knob stretches toward the side it is about to go to.
  const knob = useAnimatedStyle(() => {
    const width = KNOB + press.value * 6;
    return { width, transform: [{ translateX: Math.min(1.04, Math.max(-0.04, on.value)) * (WIDTH - 6 - width) }] };
  });

  const toggle = () => {
    if (disabled || busy) return;
    tick('snap');
    onValueChange(!value);
  };

  return (
    <Press
      radius={14}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled, busy }}
      aria-busy={busy}
      aria-checked={value}
      disabled={disabled}
      hitSlop={9}
      veil="rgba(0,0,0,0.05)"
      onPressIn={() => {
        press.value = withSpring(1, t.spring);
      }}
      onPressOut={() => {
        press.value = withSpring(0, t.bounce);
      }}
      onPress={toggle}
      {...webKeys({ ' ': toggle }, false)}
      style={{ width: WIDTH, opacity: disabled ? 0.45 : 1 }}
    >
      <Animated.View style={[s.track, track]}>
        <Animated.View style={[s.knob, knob]}>{busy ? <Spin color="#232322" size={14} /> : mark ? <Drawn d={SIGNS.check} on={value} size={16} color="#232322" /> : null}</Animated.View>
      </Animated.View>
    </Press>
  );
}

const s = StyleSheet.create({
  track: { width: WIDTH, height: KNOB + 6, padding: 3, borderRadius: 14 },
  knob: { alignItems: 'center', justifyContent: 'center', height: KNOB, borderRadius: 11, backgroundColor: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.25)' },
});
