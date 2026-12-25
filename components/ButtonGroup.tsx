import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Sign, useRove } from './parts';
import { ground, Press, tick, useTheme, webKeys, type Look } from './theme';

type Item = { id: string; label: string; icon?: string; onPress: () => void; /** Only the sign. The label is still read out. */ bare?: boolean; disabled?: boolean };
type Props = { label: string; items: Item[]; /** Its ground. Without it, the one from your theme. */ look?: Look; };

/** Actions that belong together, in one bar. The lines step aside for the one you touch. */
export function ButtonGroup({ label, items, look }: Props) {
  const t = useTheme(look);
  const rove = useRove(items.length);
  const [hot, setHot] = useState(-1);
  return (
    <View accessibilityRole="toolbar" accessibilityLabel={label} style={[s.bar, { ...ground(t), borderRadius: t.radius }]}>
      {items.map((it, i) => (
        <View key={it.id} style={[s.cell, !it.bare && { flexGrow: 1, flexShrink: 1 }]}>
          {i > 0 && <Rule off={hot === i || hot === i - 1} />}
          <Press
            ref={rove.hold(i)}
            inset
            give={0.05}
            radius={Math.max(4, t.radius - 4)}
            veil="rgba(0,0,0,0.04)"
            tabIndex={i === rove.at ? 0 : -1}
            accessibilityRole="button"
            accessibilityLabel={it.label}
            accessibilityState={{ disabled: it.disabled }}
            disabled={it.disabled}
            onHoverIn={() => setHot(i)}
            onHoverOut={() => setHot((x) => (x === i ? -1 : x))}
            onPressIn={() => setHot(i)}
            onPressOut={() => setHot((x) => (x === i ? -1 : x))}
            onFocus={() => rove.setAt(i)}
            onPress={() => {
              tick();
              it.onPress();
            }}
            {...webKeys({ ArrowRight: () => rove.go(i + 1), ArrowLeft: () => rove.go(i - 1), Home: () => rove.go(0), End: () => rove.go(items.length - 1) }, false)}
            style={[s.press, { opacity: it.disabled ? 0.4 : 1 }]}
          >
            {it.icon && <Sign d={it.icon} color={t.text} />}
            {!it.bare && <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={{ flexShrink: 1, fontSize: 16, fontWeight: '500', color: t.text, fontFamily: t.font }}>{it.label}</Text>}
          </Press>
        </View>
      ))}
    </View>
  );
}

function Rule({ off }: { off: boolean }) {
  const t = useTheme();
  const p = useSharedValue(1);
  React.useEffect(() => {
    p.value = withTiming(off ? 0 : 1, { duration: 140 });
  }, [off, p]);
  const style = useAnimatedStyle(() => ({ opacity: p.value * 0.28, transform: [{ scaleY: 0.4 + p.value * 0.6 }] }));
  return <Animated.View aria-hidden style={[s.rule, { backgroundColor: t.quiet }, style]} />;
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', padding: 4, gap: 1, maxWidth: '100%' },
  cell: { justifyContent: 'center' },
  press: { height: 44, minWidth: 48, paddingHorizontal: 12, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  rule: { position: 'absolute', left: -1, top: 13, bottom: 13, width: 1, zIndex: 1, pointerEvents: 'none' },
});
