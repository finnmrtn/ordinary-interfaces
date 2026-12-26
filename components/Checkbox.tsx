import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { Drawn, SIGNS } from './parts';
import { ground, Press, roomOf, roomy, tick, useTheme, webKeys, type Look } from './theme';

type Props = { label: string; note?: string; value: boolean | 'mixed'; onChange: (value: boolean) => void; /** Says what is missing. The box turns red until it is ticked. */ problem?: string; /** Put the box after the words, for lists that line up on the right. */ end?: boolean; /** Give the whole line a ground. It stands free without it. */ look?: Look; disabled?: boolean; /** Milliseconds before it moves, so a list can go one after the other. */ wait?: number };

/** The whole line is the target. The tick is drawn the way you would draw it. */
export function Checkbox({ label, note, value, onChange, problem, end, look = 'plain', disabled, wait = 0 }: Props) {
  const t = useTheme();
  const s = styles(t);
  const free = look === 'plain';
  const on = value !== false;
  const p = useSharedValue(on ? 1 : 0);
  const held = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(wait, on ? withSpring(1, t.bounce) : withTiming(0, { duration: 140 }));
  }, [on, p, wait, t.bounce]);
  // The box gives under the finger, so the line answers before you let go.
  const box = useAnimatedStyle(() => ({ transform: [{ scale: 1 - held.value * 0.1 }] }));
  const edge = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, Math.max(0, p.value)) }));
  const fill = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 2), transform: [{ scale: 0.5 + p.value * 0.5 }] }));
  const flip = () => {
    if (disabled) return;
    tick('select');
    onChange(value !== true);
  };
  const wrong = !!problem && value === false;
  const corner = Math.max(2, Math.min(7, t.radius * 0.4));
  // Out of reach: the colour leaves and the words step back, but they can still be read.
  const words = disabled ? t.quiet : t.text, pen = disabled ? t.quiet : t.onAccent;
  const side = roomOf(t, free ? 8 : Math.max(16, Math.min(Math.round(t.radius * 0.72), 22)));
  return (
    <Press radius={free ? Math.min(12, t.radius) : t.radius} accessibilityRole="checkbox" accessibilityLabel={[label, note, wrong && problem].filter(Boolean).join('. ')} aria-invalid={wrong} accessibilityState={{ checked: value, disabled }} aria-checked={value} disabled={disabled} onPress={flip} onPressIn={() => { held.value = withTiming(1, { duration: 80 }); }} onPressOut={() => { held.value = withSpring(0, t.bounce); }} {...webKeys({ ' ': flip }, false)} style={[s.row, !free && s.block, !free && ground({ ...t, look }), { paddingHorizontal: side }, end && { flexDirection: 'row-reverse' }]}>
      <Animated.View style={[s.box, { borderRadius: corner, backgroundColor: disabled ? 'transparent' : t.surface }, box]}>
        <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: corner, boxShadow: `inset 0 0 0 1.5px ${wrong ? t.danger : t.strict ? '#85858d' : `${t.text}${disabled ? '40' : '80'}`}` }, edge]} />
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: disabled ? `${t.text}24` : t.accent, borderRadius: corner }, fill]} />
        <View style={StyleSheet.absoluteFill}><Drawn d={SIGNS.check} size={BOX} on={value === true} color={pen} wait={wait} /></View>
        <View style={StyleSheet.absoluteFill}><Drawn d={SIGNS.dash} size={BOX} on={value === 'mixed'} color={pen} wait={wait} /></View>
      </Animated.View>
      <View style={{ flex: 1, opacity: disabled ? 0.78 : 1 }}>
        <Text maxFontSizeMultiplier={1.4} style={[s.label, { color: words, fontFamily: t.font }]}>{label}</Text>
        {!!note && <Text maxFontSizeMultiplier={1.4} style={[s.note, { color: t.quiet, fontFamily: t.font }]}>{note}</Text>}
        {wrong && <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.4} style={[s.note, { color: t.danger, fontFamily: t.font }]}>{problem}</Text>}
      </View>
    </Press>
  );
}

const BOX = 22;
const styles = roomy((r, h) => ({
  row: { minHeight: h(44), paddingVertical: r(10), marginHorizontal: -r(8), flexDirection: 'row', gap: r(12) },
  block: { marginHorizontal: 0, paddingVertical: r(14) },
  // One point down: the middle of the box is the middle of the first line.
  box: { width: BOX, height: BOX, marginTop: 1 },
  label: { fontSize: 16, lineHeight: 24, fontWeight: '500' },
  note: { fontSize: 14, lineHeight: 20 },
}));
