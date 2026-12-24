import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useRove } from './parts';
import { Press, tick, useTheme, webKeys } from './theme';

type Item = { id: string; label: string; note?: string; disabled?: boolean };
type Props = { label: string; items: Item[]; value: string | null; onChange: (id: string) => void };
const DOT = 24;

/** There is only one dot. It travels to what you choose. */
export function RadioGroup({ label, items, value, onChange }: Props) {
  const t = useTheme();
  const at = items.findIndex((i) => i.id === value);
  const [tops, setTops] = useState<number[]>([]);
  const rove = useRove(items.length);
  const front = useSharedValue(-1);
  const back = useSharedValue(-1);
  const seen = useSharedValue(at >= 0 ? 1 : 0);
  const y = at >= 0 ? tops[at] : undefined;
  useEffect(() => {
    if (y === undefined) {
      if (at < 0) seen.value = withTiming(0, { duration: 140 });
      return;
    }
    if (front.value < 0 || seen.value === 0) {
      front.value = y;
      back.value = y;
    } else {
      // The front leaves first and the back catches up. That is the stretch.
      front.value = withSpring(y, { ...t.spring, duration: t.spring.duration * 0.6 });
      back.value = withSpring(y, t.spring);
    }
    seen.value = withSpring(1, t.bounce);
  }, [y, at, front, back, seen, t.spring, t.bounce]);

  const blob = useAnimatedStyle(() => ({ opacity: Math.min(1, seen.value), height: DOT + Math.abs(front.value - back.value), transform: [{ translateY: Math.min(front.value, back.value) }, { scale: 0.5 + seen.value * 0.5 }] }));
  const core = useAnimatedStyle(() => ({ opacity: Math.min(1, seen.value), transform: [{ translateY: front.value + 8 }, { scale: seen.value }] }));

  const choose = (i: number) => {
    if (items[i].disabled || i === at) return;
    tick();
    onChange(items[i].id);
  };
  const go = (from: number, by: number) => {
    let i = from;
    for (let n = 0; n < items.length; n++) {
      i = (i + by + items.length) % items.length;
      if (!items[i].disabled) break;
    }
    rove.go(i);
    choose(i);
  };
  const stop = at >= 0 ? at : items.findIndex((i) => !i.disabled);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label}>
      {items.map((it, i) => (
        <View key={it.id} onLayout={(e) => { const top = e.nativeEvent.layout.y + 10; setTops((l) => { if (l[i] === top) return l; const n = [...l]; n[i] = top; return n; }); }}>
          <Press
            ref={rove.hold(i)}
            radius={Math.min(12, t.radius)}
            tabIndex={i === stop ? 0 : -1}
            accessibilityRole="radio"
            accessibilityLabel={it.note ? `${it.label}. ${it.note}` : it.label}
            accessibilityState={{ checked: i === at, disabled: it.disabled }}
            aria-checked={i === at}
            disabled={it.disabled}
            onPress={() => choose(i)}
            {...webKeys({ ' ': () => choose(i), ArrowDown: () => go(i, 1), ArrowRight: () => go(i, 1), ArrowUp: () => go(i, -1), ArrowLeft: () => go(i, -1) }, false)}
            style={[s.row, { opacity: it.disabled ? 0.45 : 1 }]}
          >
            <View style={[s.ring, { backgroundColor: t.surface }]} />
            <View style={{ flex: 1 }}>
              <Text maxFontSizeMultiplier={1.4} style={[s.label, { color: t.text, fontFamily: t.font }]}>{it.label}</Text>
              {it.note && <Text maxFontSizeMultiplier={1.4} style={[s.note, { color: t.quiet, fontFamily: t.font }]}>{it.note}</Text>}
            </View>
          </Press>
        </View>
      ))}
      <Animated.View aria-hidden style={[s.blob, { backgroundColor: t.accent }, blob]} />
      <Animated.View aria-hidden style={[s.core, { backgroundColor: t.onAccent }, core]} />
    </View>
  );
}

const s = StyleSheet.create({
  row: { minHeight: 44, paddingVertical: 10, paddingHorizontal: 8, marginHorizontal: -8, flexDirection: 'row', gap: 12 },
  ring: { width: DOT, height: DOT, borderRadius: DOT / 2, boxShadow: 'inset 0 0 0 1.75px #85858d' },
  blob: { position: 'absolute', left: 0, top: 0, width: DOT, borderRadius: DOT / 2, pointerEvents: 'none' },
  core: { position: 'absolute', left: 8, top: 0, width: 8, height: 8, borderRadius: 4, pointerEvents: 'none' },
  label: { fontSize: 16, lineHeight: 24, fontWeight: '500' },
  note: { fontSize: 14, lineHeight: 20 },
});
