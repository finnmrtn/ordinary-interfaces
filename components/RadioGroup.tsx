import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useRove } from './parts';
import { ground, Press, roomOf, roomy, tick, useTheme, webKeys, type Look } from './theme';

type Item = { id: string; label: string; note?: string; disabled?: boolean };
type Props = { label: string; items: Item[]; value: string | null; onChange: (id: string) => void; /** The dots after the words. */ end?: boolean; /** One ground under all of them. They stand free without it. */ look?: Look };
const DOT = 22;
const CORE = 8;

/** There is only one dot. It travels to what you choose. */
export function RadioGroup({ label, items, value, onChange, end, look = 'plain' }: Props) {
  const t = useTheme();
  const s = styles(t);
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
  const core = useAnimatedStyle(() => ({ opacity: Math.min(1, seen.value), transform: [{ translateY: front.value + (DOT - CORE) / 2 }, { scale: seen.value }] }));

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
  const block = look !== 'plain', asleep = at >= 0 && !!items[at].disabled;
  const across = (inset: number) => (end ? { right: inset } : { left: inset });
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={block && [ground({ ...t, look }), { borderRadius: t.radius, paddingVertical: roomOf(t, 6), paddingHorizontal: roomOf(t, Math.max(16, Math.min(Math.round(t.radius * 0.72), 22))) }]}>
      <View>
        {items.map((it, i) => (
          <View key={it.id} onLayout={(e) => { const top = e.nativeEvent.layout.y + 11; setTops((l) => { if (l[i] === top) return l; const n = [...l]; n[i] = top; return n; }); }}>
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
              style={[s.row, end && { flexDirection: 'row-reverse' }]}
            >
              <View style={[s.ring, { backgroundColor: it.disabled ? 'transparent' : t.surface, boxShadow: `inset 0 0 0 1.5px ${t.strict ? '#85858d' : `${t.text}${it.disabled ? '40' : '80'}`}` }]} />
              <View style={{ flex: 1, opacity: it.disabled ? 0.78 : 1 }}>
                <Text maxFontSizeMultiplier={1.4} style={[s.label, { color: it.disabled ? t.quiet : t.text, fontFamily: t.font }]}>{it.label}</Text>
                {!!it.note && <Text maxFontSizeMultiplier={1.4} style={[s.note, { color: t.quiet, fontFamily: t.font }]}>{it.note}</Text>}
              </View>
            </Press>
          </View>
        ))}
        <Animated.View aria-hidden style={[s.blob, across(0), { backgroundColor: asleep ? t.quiet : t.accent }, blob]} />
        <Animated.View aria-hidden style={[s.core, across((DOT - CORE) / 2), { backgroundColor: asleep ? t.surface : t.onAccent }, core]} />
      </View>
    </View>
  );
}

const styles = roomy((r, h) => ({
  row: { minHeight: h(44), paddingVertical: r(10), paddingHorizontal: r(8), marginHorizontal: -r(8), flexDirection: 'row', gap: r(12) },
  ring: { width: DOT, height: DOT, marginTop: 1, borderRadius: DOT / 2 },
  blob: { position: 'absolute', top: 0, width: DOT, borderRadius: DOT / 2, pointerEvents: 'none' },
  core: { position: 'absolute', top: 0, width: CORE, height: CORE, borderRadius: CORE / 2, pointerEvents: 'none' },
  label: { fontSize: 16, lineHeight: 24, fontWeight: '500' },
  note: { fontSize: 14, lineHeight: 20 },
}));
