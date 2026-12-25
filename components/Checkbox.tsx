import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { Drawn, SIGNS } from './parts';
import { ground, Press, tick, useTheme, webKeys, type Look } from './theme';

type Props = { label: string; note?: string; value: boolean | 'mixed'; onChange: (value: boolean) => void; /** Says what is missing. The box turns red until it is ticked. */ problem?: string; /** Put the box after the words, for lists that line up on the right. */ end?: boolean; /** Give the whole line a ground. It stands free without it. */ look?: Look; disabled?: boolean; /** Milliseconds before it moves, so a list can go one after the other. */ wait?: number };

/** The whole line is the target. The tick is drawn the way you would draw it. */
export function Checkbox({ label, note, value, onChange, problem, end, look = 'plain', disabled, wait = 0 }: Props) {
  const t = useTheme();
  const free = look === 'plain';
  const on = value !== false;
  const p = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    p.value = withDelay(wait, on ? withSpring(1, t.bounce) : withTiming(0, { duration: 140 }));
  }, [on, p, wait, t.bounce]);
  const fill = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 2), transform: [{ scale: 0.4 + p.value * 0.6 }] }));
  const flip = () => {
    if (disabled) return;
    tick('select');
    onChange(value !== true);
  };
  const wrong = problem && value === false;
  const corner = Math.min(8, t.radius * 0.45);
  return (
    <Press radius={free ? Math.min(12, t.radius) : t.radius} accessibilityRole="checkbox" accessibilityLabel={[label, note, wrong && problem].filter(Boolean).join('. ')} aria-invalid={!!wrong} accessibilityState={{ checked: value, disabled }} aria-checked={value} disabled={disabled} onPress={flip} {...webKeys({ ' ': flip }, false)} style={[s.row, !free && s.block, !free && ground({ ...t, look }), end && { flexDirection: 'row-reverse' }, { opacity: disabled ? 0.45 : 1 }]}>
      <View style={[s.box, { borderRadius: corner, boxShadow: `inset 0 0 0 1.75px ${wrong ? t.danger : EDGE}`, backgroundColor: t.surface }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: t.accent, borderRadius: corner }, fill]} />
        <View style={StyleSheet.absoluteFill}><Drawn d={SIGNS.check} on={value === true} color={t.onAccent} wait={wait} /></View>
        <View style={StyleSheet.absoluteFill}><Drawn d={SIGNS.dash} on={value === 'mixed'} color={t.onAccent} wait={wait} /></View>
      </View>
      <View style={{ flex: 1 }}>
        <Text maxFontSizeMultiplier={1.4} style={[s.label, { color: t.text, fontFamily: t.font }]}>{label}</Text>
        {note && <Text maxFontSizeMultiplier={1.4} style={[s.note, { color: t.quiet, fontFamily: t.font }]}>{note}</Text>}
        {wrong && <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.4} style={[s.note, { color: t.danger, fontFamily: t.font }]}>{problem}</Text>}
      </View>
    </Press>
  );
}

// Three to one on white and on the grey ground, so an empty box is never overlooked.
const EDGE = '#85858d';
const s = StyleSheet.create({
  row: { minHeight: 44, paddingVertical: 10, paddingHorizontal: 8, marginHorizontal: -8, flexDirection: 'row', gap: 12 },
  block: { marginHorizontal: 0, paddingHorizontal: 16, paddingVertical: 14 },
  box: { width: 24, height: 24 },
  label: { fontSize: 16, lineHeight: 24, fontWeight: '500' },
  note: { fontSize: 14, lineHeight: 20 },
});
