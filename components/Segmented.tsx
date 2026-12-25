import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Sign } from './parts';
import { ground, Press, tick, useTheme, webKeys, type Look } from './theme';

type Props = { items: string[]; value: number; onChange: (index: number) => void; label?: string; /** One sign for each item, a path on a 24 grid. */ icons?: string[]; /** Signs only. The words are still read out. */ bare?: boolean; small?: boolean; /** Its ground. Without it, the one from your theme. */ look?: Look; disabled?: boolean };

export function Segmented({ items, value, onChange, label, icons, bare = false, small = false, look, disabled = false }: Props) {
  const t = useTheme(look);
  const [width, setWidth] = useState(0);
  const cell = (width - 8) / items.length;
  const x = useSharedValue(value);
  const from = useSharedValue(value);
  const press = useSharedValue(0);

  useEffect(() => {
    x.value = withSpring(value, t.bounce);
  }, [value, x, t.bounce]);

  // A drag ends on top of an item. That must not count as pressing it.
  const dragged = useRef(false);
  const drag = (on: boolean) => {
    dragged.current = on;
  };
  const cells = useRef<({ focus?: () => void } | null)[]>([]);
  // Arrow keys move the choice and the focus with it, as in any radio group.
  const go = (i: number) => {
    const next = (i + items.length) % items.length;
    choose(next);
    cells.current[next]?.focus?.();
  };
  const choose = (i: number) => {
    if (disabled || i === value) return;
    tick();
    onChange(i);
  };

  // The thumb can be dragged as well as tapped. It lands on the nearest item.
  const pan = Gesture.Pan()
    .enabled(!disabled)
    .activeOffsetX([-6, 6])
    .failOffsetY([-12, 12])
    .onBegin(() => scheduleOnRN(drag, false))
    .onStart(() => {
      from.value = x.value;
      press.value = withSpring(1, t.spring);
      scheduleOnRN(drag, true);
    })
    .onUpdate((e) => {
      if (cell > 0) x.value = Math.min(items.length - 1, Math.max(0, from.value + e.translationX / cell));
    })
    .onEnd(() => {
      const next = Math.round(x.value);
      x.value = withSpring(next, t.bounce);
      scheduleOnRN(choose, next);
    })
    .onFinalize(() => {
      press.value = withSpring(0, t.bounce);
    });

  // At the first and last item there is a wall. The thumb gives way against it, it never leaves the track.
  const end = items.length - 1;
  const thumb = useAnimatedStyle(() => {
    const at = Math.min(end, Math.max(0, x.value));
    const over = Math.min(0.12, Math.abs(x.value - at));
    return {
      width: cell > 0 ? cell * (1 - over) : 0,
      transform: [{ translateX: (at + (x.value > end ? over : 0)) * cell }, { scale: 1 - press.value * 0.04 }],
    };
  });

  return (
    <GestureDetector gesture={pan}>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[s.track, { height: small ? 40 : 48, ...ground(t), borderRadius: t.radius, opacity: disabled ? 0.45 : 1 }]}
      >
        <Animated.View style={[s.thumb, t.look === 'filled' ? s.lifted : undefined, { backgroundColor: t.look === 'filled' ? t.surface : t.muted, borderRadius: Math.max(4, t.radius - 4) }, thumb]} />
        {items.map((item, i) => (
          <View key={i} style={{ flex: 1 }}>
          <Press
            ref={(el) => {
              cells.current[i] = el as { focus?: () => void } | null;
            }}
            inset
            radius={Math.max(4, t.radius - 4)}
            veil={i === value ? 'transparent' : undefined}
            disabled={disabled}
            tabIndex={i === value ? 0 : -1}
            accessibilityRole="radio"
            accessibilityLabel={item}
            accessibilityState={{ checked: i === value, disabled }}
            aria-checked={i === value}
            onPress={() => !dragged.current && choose(i)}
            {...webKeys({ ' ': () => choose(i), ArrowRight: () => go(value + 1), ArrowDown: () => go(value + 1), ArrowLeft: () => go(value - 1), ArrowUp: () => go(value - 1) }, false)}
            style={s.item}
          >
            <Label x={x} i={i} text={item} icon={icons?.[i]} bare={bare && !!icons?.[i]} small={small} />
          </Press>
          </View>
        ))}
      </View>
    </GestureDetector>
  );
}

function Label({ x, i, text, icon, bare, small }: { x: SharedValue<number>; i: number; text: string; icon?: string; bare: boolean; small: boolean }) {
  const t = useTheme();
  const style = useAnimatedStyle(() => ({
    color: interpolateColor(Math.min(1, Math.abs(x.value - i)), [0, 1], [t.text, t.quiet]),
  }));
  const sign = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, Math.abs(x.value - i)) * 0.4 }));
  return (
    <>
      {icon && <Animated.View style={sign}><Sign d={icon} size={small ? 18 : 20} color={t.text} /></Animated.View>}
      {!bare && <Animated.Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={[s.text, { fontFamily: t.font, fontSize: small ? 15 : 16 }, style]}>{text}</Animated.Text>}
    </>
  );
}

const s = StyleSheet.create({
  track: { flexDirection: 'row', padding: 4 },
  thumb: { position: 'absolute', left: 4, top: 4, bottom: 4 },
  lifted: { boxShadow: '0 1px 3px rgba(0,0,0,0.16)' },
  item: { width: '100%', height: '100%', paddingHorizontal: 6, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' },
  text: { flexShrink: 1, fontSize: 16, fontWeight: '500' },
});
