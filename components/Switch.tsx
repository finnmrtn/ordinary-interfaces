import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Drawn, SIGNS, Spin } from './parts';
import { Press, tick, useTheme, webKeys, type Look } from './theme';

type Props = { value: boolean; onValueChange: (value: boolean) => void; label: string; /** While your server thinks about it. It has moved already, and a ring turns in the knob. */ busy?: boolean; /** A tick in the knob while it is on, for those who cannot tell by the colour. */ mark?: boolean; /** Filled, only an outline until it is on, or a thin rail. Without it, the one from your theme. */ look?: Look; disabled?: boolean };

const WIDTH = 46;
const KNOB = 22;
// Three to one on white, so an empty switch is never overlooked.
const OFF = '#85858d';

export function Switch({ value, onValueChange, label, busy, mark, look, disabled }: Props) {
  const t = useTheme(look);
  const slim = t.look === 'plain', open = t.look === 'outline';
  const on = useSharedValue(value ? 1 : 0);
  const press = useSharedValue(0);

  useEffect(() => {
    on.value = withSpring(value ? 1 : 0, t.bounce);
  }, [value, on, t.bounce]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.value, [0, 1], [open ? `${t.accent}00` : OFF, t.accent]),
    borderColor: interpolateColor(on.value, [0, 1], [OFF, t.accent]),
  }));
  // While held, the knob stretches toward the side it is about to go to.
  const knob = useAnimatedStyle(() => {
    const width = KNOB + press.value * 6;
    return { width, backgroundColor: interpolateColor(on.value, [0, 1], [slim || open ? OFF : '#ffffff', slim ? t.accent : '#ffffff']), transform: [{ translateX: Math.min(1.04, Math.max(-0.04, on.value)) * (WIDTH - 6 - width) }] };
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
      <View style={s.track}>
        <Animated.View style={[s.ground, slim ? s.rail : undefined, open && { borderWidth: 1.75 }, track]} />
        <Animated.View style={[s.knob, t.look === 'filled' && s.lifted, knob]}>{busy ? <Spin color={slim ? value ? t.onAccent : '#ffffff' : open && !value ? '#ffffff' : '#232322'} size={14} /> : mark ? <Drawn d={SIGNS.check} on={value} size={16} color={slim ? t.onAccent : '#232322'} /> : null}</Animated.View>
      </View>
    </Press>
  );
}

const s = StyleSheet.create({
  track: { width: WIDTH, height: KNOB + 6, padding: 3 },
  ground: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 14 },
  rail: { left: 4, right: 4, top: KNOB / 2 + 1, bottom: KNOB / 2 + 1, borderRadius: 2 },
  knob: { alignItems: 'center', justifyContent: 'center', height: KNOB, borderRadius: 11 },
  lifted: { boxShadow: '0 1px 3px rgba(0,0,0,0.25)' },
});
