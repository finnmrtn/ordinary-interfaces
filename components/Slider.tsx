import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { ground, tick, useTheme, webKeys, type Look } from './theme';

type Props = { label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number; format?: (value: number) => string; /** A small dot for every step. Only drawn while there is room for them. */ marks?: boolean; small?: boolean; disabled?: boolean; /** Its ground. Without it, the one from your theme. */ look?: Look; };

export function Slider({ label, value, onChange, min = 0, max = 100, step = 1, format = String, marks = false, small = false, disabled = false, look }: Props) {
  const t = useTheme(look);
  const high = small ? 44 : 56;
  const span = max - min || 1; // never divide by nothing
  const [width, setWidth] = useState(0);
  const p = useSharedValue((value - min) / span);
  const from = useSharedValue(0);
  const pull = useSharedValue(0);
  const held = useSharedValue(0);
  const last = useSharedValue(value);

  useEffect(() => {
    if (held.value) return;
    last.value = value;
    p.value = withSpring((value - min) / span, t.spring);
  }, [value, min, max, p, last, held, t.spring]);

  const set = (next: number) => {
    if (disabled) return;
    const v = Math.min(max, Math.max(min, next));
    if (v === value) return;
    // The end always counts. In between only where the steps are few enough to feel one by one.
    if (v === min || v === max) tick('limit');
    else if (span / step <= 24) tick('step');
    onChange(v);
  };
  const update = (raw: number) => {
    'worklet';
    const inside = Math.min(1, Math.max(0, raw));
    const over = (raw - inside) * width;
    p.value = inside;
    pull.value = Math.sign(over) * (1 - 1 / (Math.abs(over) / 120 + 1)) * 14;
    const v = Number((Math.round((min + inside * span) / step) * step).toFixed(4));
    if (v !== last.value) {
      last.value = v;
      scheduleOnRN(set, v);
    }
  };

  // Dragging starts from where the value is, so touching the track never makes it jump.
  const pan = Gesture.Pan()
    .enabled(!disabled)
    .activeOffsetX([-4, 4])
    .failOffsetY([-14, 14])
    .onStart(() => {
      from.value = p.value;
      held.value = 1;
    })
    .onUpdate((e) => {
      if (width > 0) update(from.value + e.translationX / width);
    })
    .onFinalize(() => {
      held.value = 0;
      pull.value = withSpring(0, t.bounce);
    });
  const tap = Gesture.Tap().enabled(!disabled).onEnd((e) => {
    if (width <= 0) return;
    const v = Number((Math.round((min + (e.x / width) * span) / step) * step).toFixed(4));
    last.value = v;
    p.value = withSpring((v - min) / span, t.spring);
    scheduleOnRN(set, v);
  });

  const track = useAnimatedStyle(() => ({
    transform: [{ translateX: pull.value / 2 }, { scaleX: 1 + Math.abs(pull.value) / Math.max(1, width) }, { scaleY: 1 - Math.abs(pull.value) / 260 }],
  }));
  const fill = useAnimatedStyle(() => ({ width: Math.max(0, p.value * width) }));

  // How wide the word is. The grip only shows where it does not sit on it.
  const word = useSharedValue(0);
  // A small grip at the edge says where to take hold. It grows while you do.
  const grip = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, (p.value * width - word.value - 34) / 10)) * (0.4 + held.value * 0.6), height: withSpring(held.value ? high / 2 : high / 3, t.spring) }));

  const count = Math.round(span / step);
  const dots = marks && count > 1 && width / count >= 10 ? Array.from({ length: count - 1 }, (_, i) => ((i + 1) / count) * width) : [];
  // Without a ground the words stand free, and a thin rail below them shows the way.
  const slim = t.look === 'plain';
  const post = useAnimatedStyle(() => ({ height: withSpring(held.value ? 26 : 18, t.spring), transform: [{ translateX: Math.min(width - 4, Math.max(0, p.value * width - 2)) }] }));
  const words = (color: string) => (
    <View style={[s.words, slim && { paddingHorizontal: 0, paddingBottom: 18 }, { height: high, width: width || '100%' }]}>
      {dots.map((x) => <View key={x} style={[s.dot, { left: x - 1.5, backgroundColor: color }]} />)}
      <Text numberOfLines={1} onLayout={(e) => (word.value = e.nativeEvent.layout.width)} maxFontSizeMultiplier={1.4} style={[s.text, { flexShrink: 1, color, fontFamily: t.font, fontSize: small ? 15 : 16 }]}>{label}</Text>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[s.text, s.number, { color, fontFamily: t.font, fontSize: small ? 15 : 16 }]}>{format(value)}</Text>
    </View>
  );

  return (
    <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
      <Animated.View
        accessible
        accessibilityRole="adjustable"
        role="slider"
        accessibilityLabel={label}
        accessibilityValue={{ min, max, now: value, text: format(value) }}
        aria-disabled={disabled}
        aria-valuetext={format(value)}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === 'increment' ? step : -step))}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[s.track, { height: high, ...ground(t), borderRadius: slim ? 0 : t.radius, opacity: disabled ? 0.45 : 1 }, slim && { overflow: 'visible' }, track]}
        {...webKeys({ ArrowRight: () => set(value + step), ArrowUp: () => set(value + step), ArrowLeft: () => set(value - step), ArrowDown: () => set(value - step), PageUp: () => set(value + step * 10), PageDown: () => set(value - step * 10), Home: () => set(min), End: () => set(max) })}
      >
        {words(t.text)}
        {slim ? (
          <View aria-hidden style={s.rail}>
            <View style={[s.line, { width: '100%', backgroundColor: t.text, opacity: 0.16 }]} />
            <Animated.View style={[s.line, { backgroundColor: t.accent }, fill]} />
            <Animated.View style={[s.post, { backgroundColor: t.accent }, post]} />
          </View>
        ) : (<>
        {/* The same words again, inside the fill, so the text turns exactly at the edge. */}
        <Animated.View aria-hidden style={[s.fill, { backgroundColor: t.accent }, fill]}>
          {words(t.onAccent)}
          <Animated.View style={[s.grip, { backgroundColor: t.onAccent }, grip]} />
        </Animated.View>
        </>)}
      </Animated.View>
    </GestureDetector>
  );
}

const s = StyleSheet.create({
  track: { overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' },
  rail: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 26, justifyContent: 'center' },
  line: { position: 'absolute', left: 0, height: 4, borderRadius: 2 },
  post: { width: 4, borderRadius: 2 },
  grip: { position: 'absolute', right: 7, top: 0, bottom: 0, marginVertical: 'auto', width: 3, borderRadius: 2 },
  dot: { position: 'absolute', bottom: 5, width: 3, height: 3, borderRadius: 2, opacity: 0.35 },
  words: { paddingHorizontal: 18, gap: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  text: { fontSize: 16, fontWeight: '500' },
  number: { flexShrink: 0, fontVariant: ['tabular-nums'] },
});
