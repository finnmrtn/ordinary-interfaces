import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { within, type Fit } from './fit';
import { SIDE, Sign, useRove } from './parts';
import { ground, Press, roomy, tallOf, tick, useTheme, webKeys, type Look } from './theme';
import { useWay } from './way';
import { Text } from './words';

type Item = { id: string; label: string; /** Without it the word is shown. */ icon?: string; disabled?: boolean };
type Props = Fit & { label: string; items: Item[]; value: string[]; onChange: (ids: string[]) => void; /** The words next to the signs. */ words?: boolean; small?: boolean; /** Its ground. Without it, the one from your theme. */ look?: Look };
const GAP = 4;

/** Several can be on. Neighbours that are both on grow together into one shape. */
export function ToggleGroup({ label, items, value, onChange, words, small, look, testID }: Props) {
  const t = useTheme(look), way = useWay();
  const s = styles(t);
  const rove = useRove(items.length);
  const on = (i: number) => i >= 0 && i < items.length && value.includes(items[i].id);
  return (
    <View testID={testID} accessibilityRole="toolbar" accessibilityLabel={label} style={[s.bar, ground(t), { borderRadius: t.radius }]}>
      {items.map((it, i) => {
        const flip = () => {
          if (it.disabled) return;
          tick('snap');
          onChange(on(i) ? value.filter((id) => id !== it.id) : [...value, it.id]);
        };
        return (
          <View key={it.id} style={s.cell}>
            <Patch on={on(i)} before={on(i - 1)} after={on(i + 1)} look={look} asleep={it.disabled} />
            <Press
              ref={rove.hold(i)}
              testID={within(testID, it.id)}
              inset
              hitSlop={{ top: small ? 6 : 4, bottom: small ? 6 : 4, left: GAP / 2, right: GAP / 2 }}
              radius={Math.max(4, t.radius - 4)}
              tabIndex={i === rove.at ? 0 : -1}
              accessibilityRole="button"
              accessibilityLabel={it.label}
              accessibilityState={{ selected: on(i), disabled: it.disabled }}
              aria-pressed={on(i)}
              disabled={it.disabled}
              onFocus={() => rove.setAt(i)}
              onPress={flip}
              {...webKeys({ ' ': flip, ArrowRight: () => rove.go(i + 1), ArrowLeft: () => rove.go(i - 1), Home: () => rove.go(0), End: () => rove.go(items.length - 1) }, false, way)}
              style={[s.press, small && { height: tallOf(t, 40) - GAP * 2 }, words || !it.icon ? (small ? s.tight : s.wide) : { width: small ? 40 : 48 }, on(i) && t.look !== 'plain' && !it.disabled && { outlineColor: t.onAccent }]}
            >
              <Lit d={it.icon} word={words || !it.icon ? it.label : undefined} small={small} look={look} on={on(i)} asleep={it.disabled} />
            </Press>
          </View>
        );
      })}
    </View>
  );
}

// The ground of one cell. Toward a neighbour that is on it loses its corners and closes the gap.
function Patch({ on, before, after, look, asleep }: { look?: Look; on: boolean; before: boolean; after: boolean; asleep?: boolean }) {
  const t = useTheme(look);
  const s = styles(t);
  const r = Math.max(4, t.radius - 4);
  const p = useSharedValue(on ? 1 : 0), l = useSharedValue(on && before ? 1 : 0), e = useSharedValue(on && after ? 1 : 0);
  useEffect(() => {
    p.value = on ? withSpring(1, t.bounce) : withTiming(0, { duration: 130 });
    l.value = withSpring(on && before ? 1 : 0, t.spring);
    e.value = withSpring(on && after ? 1 : 0, t.spring);
  }, [on, before, after, p, l, e, t.bounce, t.spring]);
  const style = useAnimatedStyle(() => {
    const a = r * (1 - Math.min(1, Math.max(0, l.value))), b = r * (1 - Math.min(1, Math.max(0, e.value)));
    return { opacity: Math.min(1, p.value * 2), [SIDE.start]: (-GAP / 2 - 0.5) * l.value, [SIDE.end]: (-GAP / 2 - 0.5) * e.value, [SIDE.topStart]: a, [SIDE.bottomStart]: a, [SIDE.topEnd]: b, [SIDE.bottomEnd]: b, transform: [{ scaleX: l.value > 0.5 || e.value > 0.5 ? 1 : 0.7 + p.value * 0.3 }, { scaleY: 0.7 + p.value * 0.3 }] } as object;
  });
  return <Animated.View aria-hidden style={[s.patch, { backgroundColor: t.look === 'plain' ? t.muted : asleep ? `${t.text}26` : t.accent }, style]} />;
}

// Sign and word twice, one over the other, so both change in the same moment.
function Lit({ d, word, small, look, on, asleep }: { d?: string; word?: string; small?: boolean; look?: Look; on: boolean; asleep?: boolean }) {
  const t = useTheme(look);
  const s = styles(t);
  const p = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    p.value = withTiming(on ? 1 : 0, { duration: 140 });
  }, [on, p]);
  const lit = useAnimatedStyle(() => ({ opacity: p.value }));
  const dim = useAnimatedStyle(() => ({ opacity: 1 - p.value }));
  const both = (color: string) => (
    <>
      {d && <Sign d={d} size={small ? 20 : 22} color={color} />}
      {word && <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={{ flexShrink: 1, fontSize: small ? 15 : 16, fontWeight: '500', color, fontFamily: t.font }}>{word}</Text>}
    </>
  );
  return (
    <View style={{ maxWidth: '100%', opacity: asleep ? 0.78 : 1 }}>
      <Animated.View style={[s.both, dim]}>{both(t.look === 'plain' || asleep ? t.quiet : t.text)}</Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, s.both, lit]}>{both(asleep ? t.quiet : t.look === 'plain' ? t.text : t.onAccent)}</Animated.View>
    </View>
  );
}

const styles = roomy((r, h) => ({
  bar: { alignSelf: 'flex-start', flexDirection: 'row', gap: GAP, padding: 4, maxWidth: '100%' },
  cell: { flexShrink: 1 },
  press: { maxWidth: '100%', minWidth: 40, height: h('button') - GAP * 2, gap: 0, alignItems: 'center', justifyContent: 'center' },
  wide: { paddingHorizontal: r(14) },
  tight: { paddingHorizontal: r(9) },
  both: { flexDirection: 'row', alignItems: 'center', gap: r(7) },
  patch: { position: 'absolute', top: 0, bottom: 0 },
}));
