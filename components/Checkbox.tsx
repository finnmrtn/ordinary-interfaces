import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import type { Fit } from './fit';
import { Drawn, SIGNS } from './parts';
import { ground, hem, lineColor, markColor, MIDDLE, Press, roomOf, roomy, rowType, tick, useTheme, webKeys, type Look } from './theme';
import { Text, Whole } from './words';

type Props = Fit & { label: string; note?: string; value: boolean | 'mixed'; onChange: (value: boolean) => void; /** Says what is missing. The box turns red until it is ticked. */ problem?: string; /** Put the box after the words, for lists that line up on the right. */ end?: boolean; /** The box in the middle of the line, also where there is a note. Without it, it stands beside the first line. */ middle?: boolean; /** Give the whole line a ground. It stands free without it. */ look?: Look; disabled?: boolean; /** Milliseconds before it moves, so a list can go one after the other. */ wait?: number };

/** The whole line is the target. The tick is drawn the way you would draw it. */
export function Checkbox({ label, note, value, onChange, problem, end, middle, look = 'plain', disabled, wait = 0, testID, accessibilityHint }: Props) {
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
    <Press testID={testID} accessibilityHint={accessibilityHint} radius={free ? Math.min(12, t.radius) : t.radius} accessibilityRole="checkbox" accessibilityLabel={[label, note, wrong && problem].filter(Boolean).join('. ')} aria-invalid={wrong} accessibilityState={{ checked: value, disabled }} aria-checked={value} disabled={disabled} onPress={flip} onPressIn={() => { held.value = withTiming(1, { duration: 80 }); }} onPressOut={() => { held.value = withSpring(0, t.bounce); }} {...webKeys({ ' ': flip }, false)} style={[s.row, !free && s.block, !free && ground({ ...t, look }), { paddingHorizontal: side }, end && { flexDirection: 'row-reverse' }]}>
      <Animated.View style={[s.box, middle ? MIDDLE : t.rowText.size !== 16 && { top: (t.rowText.size - 16) / 2 }, { borderRadius: corner, backgroundColor: disabled ? 'transparent' : t.paper ?? t.surface }, box]}>
        <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: corner, ...hem(wrong ? t.danger : disabled ? lineColor(t, '40') : markColor(t), t.lineWidth) }, edge]} />
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: disabled ? `${t.text}24` : t.accent, borderRadius: corner }, fill]} />
        <View style={StyleSheet.absoluteFill}><Drawn d={SIGNS.check} size={BOX} on={value === true} color={pen} wait={wait} /></View>
        <View style={StyleSheet.absoluteFill}><Drawn d={SIGNS.dash} size={BOX} on={value === 'mixed'} color={pen} wait={wait} /></View>
      </Animated.View>
      <View style={{ flex: 1, opacity: disabled ? 0.78 : 1 }}>
        <Whole maxFontSizeMultiplier={1.4} style={[rowType(t, 24), { color: words, fontFamily: t.font }]}>{label}</Whole>
        {!!note && <Whole maxFontSizeMultiplier={1.4} style={[s.note, { color: t.quiet, fontFamily: t.font }]}>{note}</Whole>}
        {wrong && <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.4} style={[s.note, { fontSize: t.hintText.size, lineHeight: t.hintText.size + 6, fontWeight: t.hintText.weight }, { color: t.danger, fontFamily: t.font }]}>{problem}</Text>}
      </View>
    </Press>
  );
}

const BOX = 22;
const styles = roomy((r, h, g) => ({
  row: { minHeight: h(44), paddingVertical: r(10), marginHorizontal: -r(8), flexDirection: 'row', gap: r(12) },
  block: { marginHorizontal: 0, paddingVertical: r(14) },
  // One point down: the middle of the box is the middle of the first line.
  box: { width: BOX, height: BOX, marginTop: 1 + g(12) },
  note: { fontSize: 14, lineHeight: 20 },
}));
