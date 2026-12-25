import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Drawn, Sign, SIGNS } from './parts';
import { ground, Press, resting, tick, useTheme, webKeys, type Look } from './theme';

type Props = { label: string; selected?: boolean; onPress?: () => void; /** Adds a small cross. Called once the chip is gone. */ onRemove?: () => void; icon?: string; /** Show a tick while chosen. The chip gets wider for it. */ mark?: boolean; /** How many there are behind it. */ count?: number; small?: boolean; /** Its ground. Without it, the one from your theme. */ look?: Look; role?: 'button' | 'radio' | 'checkbox'; disabled?: boolean };

/** A small word you can choose, or take away. */
export function Chip({ label, selected = false, onPress, onRemove, icon, mark = !icon, role = 'button', count, small, look, disabled }: Props) {
  const t = useTheme(look);
  const on = useSharedValue(selected ? 1 : 0);
  const room = useSharedValue(selected && mark ? 1 : 0);
  const left = useSharedValue(1);
  const [wide, setWide] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    on.value = withTiming(selected ? 1 : 0, { duration: 160 });
    room.value = withSpring(selected && mark ? 1 : 0, t.spring);
  }, [selected, mark, on, room, t.spring]);

  const face = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(on.value, [0, 1], [resting(t), t.accent]) }));
  const word = useAnimatedStyle(() => ({ color: interpolateColor(on.value, [0, 1], [t.text, t.onAccent]) }));
  const slot = useAnimatedStyle(() => ({ width: Math.max(0, room.value) * 22, opacity: Math.min(1, Math.max(0, room.value)) }));
  // It folds up before it goes, so the ones after it close the gap in the same movement.
  const fold = useAnimatedStyle(() => (left.value === 1 ? {} : { width: Math.max(0, left.value) * wide, opacity: Math.max(0, left.value * 1.6 - 0.6), transform: [{ scale: 0.7 + left.value * 0.3 }] }));
  const remove = () => {
    if (leaving || disabled) return;
    tick('drop');
    setLeaving(true);
    left.value = withTiming(0, { duration: 180 });
    timer.current = setTimeout(() => onRemove?.(), 190);
  };
  const press = () => {
    if (disabled) return;
    tick();
    onPress?.();
  };
  const state = role === 'button' ? { accessibilityState: { selected, disabled }, 'aria-pressed': onPress && !onRemove ? selected : undefined } : { accessibilityState: { checked: selected, disabled }, 'aria-checked': selected };
  const words = (
    <>
      {icon && <Sign d={icon} size={18} color={selected ? t.onAccent : t.text} />}
      {!icon && mark && <Animated.View style={[s.slot, slot]}><Drawn d={SIGNS.check} on={selected} size={20} color={t.onAccent} /></Animated.View>}
      <Animated.Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[s.word, { fontFamily: t.font, fontSize: small ? 14 : 15 }, word]}>{label}</Animated.Text>
      {count !== undefined && <Animated.Text maxFontSizeMultiplier={1.4} style={[s.count, { fontFamily: t.font }, word]}>{count}</Animated.Text>}
    </>
  );
  const high = small ? 32 : 38;
  const inside = [s.inside, { height: high }, small && { paddingHorizontal: 12 }, icon ? s.withSign : undefined, onRemove ? { paddingRight: 4 } : undefined];
  return (
    <Animated.View onLayout={(e) => !leaving && setWide(e.nativeEvent.layout.width)} style={[s.chip, { height: high, borderRadius: Math.min(t.radius, 20), opacity: disabled ? 0.45 : 1 }, !selected && ground(t), leaving && { overflow: 'hidden' }, face, fold]}>
      {onPress ? (
        <Press hitSlop={{ top: 4, bottom: 4 }} radius={Math.min(t.radius, 20)} accessibilityRole={role} accessibilityLabel={count === undefined ? label : `${label}, ${count}`} {...state} disabled={disabled} onPress={press} {...webKeys({ ' ': press, ...(onRemove ? { Delete: remove, Backspace: remove } : {}) }, false)} style={inside}>{words}</Press>
      ) : (
        <View style={inside}>{words}</View>
      )}
      {onRemove && (
        <Press hitSlop={{ top: 4, bottom: 4, right: 4 }} inset radius={Math.min(t.radius, 20)} accessibilityRole="button" accessibilityLabel={`Remove ${label}`} disabled={disabled} onPress={remove} style={[s.x, { height: high }]}>
          <Sign d={SIGNS.cross} size={16} color={selected ? t.onAccent : t.quiet} />
        </Press>
      )}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  chip: { height: 38, flexDirection: 'row', maxWidth: '100%', alignSelf: 'flex-start', flexShrink: 0 },
  inside: { height: 38, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  withSign: { paddingLeft: 11, gap: 6 },
  slot: { height: 20, overflow: 'hidden' },
  word: { fontSize: 15, fontWeight: '500', flexShrink: 1 },
  count: { fontSize: 14, marginLeft: 6, opacity: 0.85, fontVariant: ['tabular-nums'] },
  x: { width: 32, height: 38, alignItems: 'center', justifyContent: 'center' },
});
