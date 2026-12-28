import React, { useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { within, type Fit } from './fit';
import { Sign, useRove } from './parts';
import { asleep, buttonType, ground, Press, roomOf, roomy, tick, useTheme, webKeys, type Look } from './theme';
import { useWay } from './way';
import { useColumn, Whole } from './words';

type Item = { id: string; label: string; icon?: string; onPress: () => void; /** Only the sign. The label is still read out. */ bare?: boolean; disabled?: boolean };
type Props = Fit & { label: string; items: Item[]; /** Its ground. Without it, the one from your theme. */ look?: Look; };
const GAP = 3;

/** Actions that belong together, in one bar. The lines step aside for the one you touch. */
export function ButtonGroup({ label, items, look, testID }: Props) {
  const t = useTheme(look), s = styles(t), way = useWay();
  const rove = useRove(items.length), off = asleep(t, 'quiet');
  const [hot, setHot] = useState(-1);
  const [held, hold] = useState(-1), line = useColumn(items.map((x) => x.label).join(), GAP * 2 + items.length - 1), down = line.down;
  return (
    <View testID={testID} accessibilityRole="toolbar" accessibilityLabel={label} onLayout={line.place} style={[s.bar, down && { flexDirection: 'column' }, { ...(items.every((x) => x.disabled) ? off.face : ground(t)), borderRadius: t.radius }]}>
      {items.map((it, i) => (
        <View key={it.id} onLayout={line.piece(i)} style={[s.cell, !it.bare && { flexGrow: 1, flexShrink: 1 }, line.whole]}>
          {i > 0 && <Rule off={[i, i - 1].some((x) => x === hot || x === held)} down={down} />}
          <Press
            ref={rove.hold(i)}
            testID={within(testID, it.id)}
            inset
            give={0.04}
            radius={Math.max(2, t.radius - GAP)}
            reach
            veil={`${t.text}0b`}
            tabIndex={i === rove.at ? 0 : -1}
            accessibilityRole="button"
            accessibilityLabel={it.label}
            accessibilityState={{ disabled: it.disabled }}
            disabled={it.disabled}
            onHoverIn={() => setHot(i)}
            onHoverOut={() => setHot((x) => (x === i ? -1 : x))}
            onPressIn={() => hold(i)}
            onPressOut={() => hold(-1)}
            onFocus={() => rove.setAt(i)}
            onPress={() => {
              tick();
              it.onPress();
            }}
            {...webKeys({ ArrowRight: () => rove.go(i + 1), ArrowLeft: () => rove.go(i - 1), Home: () => rove.go(0), End: () => rove.go(items.length - 1), ...(down ? { ArrowDown: () => rove.go(i + 1), ArrowUp: () => rove.go(i - 1) } : null) }, false, way)}
            style={[s.press, it.icon && !it.bare && { paddingStart: roomOf(t, 11) }]}
          >
            <View style={[s.row, { opacity: it.disabled ? Math.min(0.8, off.left) : 1 }]}>
              {!!it.icon && <Sign d={it.icon} size={20} color={it.disabled ? t.quiet : t.text} />}
              {!it.bare && <Whole numberOfLines={1} maxFontSizeMultiplier={1.4} style={{ flexShrink: 1, ...buttonType(t), color: it.disabled ? t.quiet : t.text, fontFamily: t.font }}>{it.label}</Whole>}
            </View>
          </Press>
        </View>
      ))}
    </View>
  );
}

function Rule({ off, down }: { off: boolean; down: boolean }) {
  const t = useTheme(), s = styles(t);
  const p = useSharedValue(1);
  React.useEffect(() => {
    p.value = withTiming(off ? 0 : 1, { duration: 140 });
  }, [off, p]);
  const style = useAnimatedStyle(() => ({ opacity: p.value * 0.24, transform: [down ? { scaleX: 0.4 + p.value * 0.6 } : { scaleY: 0.4 + p.value * 0.6 }] }), [down]);
  return <Animated.View aria-hidden style={[s.rule, down && s.across, { backgroundColor: t.quiet }, style]} />;
}

const styles = roomy((r, h) => ({
  bar: { flexDirection: 'row', padding: GAP, gap: 1, maxWidth: '100%' },
  cell: { justifyContent: 'center' },
  press: { minHeight: h('button') - GAP * 2, minWidth: 48, paddingHorizontal: r(14), alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: r(8), alignItems: 'center', justifyContent: 'center', maxWidth: '100%' },
  rule: { position: 'absolute', start: -1, top: 13, bottom: 13, width: 1, zIndex: 1, pointerEvents: 'none' },
  across: { start: 13, end: 13, top: -1, bottom: undefined, width: undefined, height: 1 },
}));
