import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useReducedMotion } from './calm';
import { within, type Fit } from './fit';
import { Drawn, SIDE, Sign, SIGNS } from './parts';
import { gain, ground, Press, resting, roomOf, tick, useTheme, webKeys, wordOf, type Look } from './theme';
import { useWay } from './way';
import { clearTimeout } from './web';
import { AnimatedText } from './words';

type Props = Fit & { label: string; selected?: boolean; onPress?: () => void; /** Adds a small cross. Called once the chip is gone. */ onRemove?: () => void; icon?: string; /** Show a tick while chosen. The chip gets wider for it. */ mark?: boolean; /** How many there are behind it. */ count?: number; small?: boolean; /** Its ground. Without it, the one from your theme. */ look?: Look; role?: 'button' | 'radio' | 'checkbox'; disabled?: boolean; /** Only for groups. */ way?: Way };
/** The room between two chips. One that goes takes it along. */
const GAP = 8;

/** For a group in which the arrow keys go from one chip to the next. */
export type Way = { hold: (el: unknown) => void; stop: boolean; keys: Record<string, () => void> };

/** A small word you can choose, or take away. */
export function Chip({ label, selected = false, onPress, onRemove, icon, mark = !icon, role = 'button', count, small, look, disabled, way, testID, accessibilityHint }: Props) {
  const t = useTheme(look), run = useWay();
  const on = useSharedValue(selected ? 1 : 0);
  const room = useSharedValue(selected && mark ? 1 : 0);
  const left = useSharedValue(1);
  const still = useReducedMotion();
  const [wide, setWide] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    on.value = withTiming(selected ? 1 : 0, { duration: 160 });
    room.value = withSpring(selected && mark ? 1 : 0, t.spring);
  }, [selected, mark, on, room, t.spring]);

  // Out of reach: the colour leaves and the words step back, but they can still be read.
  // With nothing behind them, the chosen one gets the only ground and the others are quiet.
  const plain = t.look === 'plain';
  const rest = disabled || (plain && onPress) ? t.quiet : t.text, ink = disabled ? t.quiet : plain ? t.text : t.onAccent;
  const face = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(on.value, [0, 1], [resting(t), plain ? t.muted : disabled ? `${t.text}26` : t.accent]) }));
  const word = useAnimatedStyle(() => ({ color: interpolateColor(on.value, [0, 1], [rest, ink]) }));
  const more = useAnimatedStyle(() => ({ color: interpolateColor(on.value, [0, 1], [t.quiet, ink]) }));
  const lit = useAnimatedStyle(() => ({ opacity: on.value }));
  const dim = useAnimatedStyle(() => ({ opacity: 1 - on.value }));
  // The tick moves in from the edge, so there is as much room before it as after the word.
  const slot = useAnimatedStyle(() => ({ width: Math.max(0, room.value) * 22, [SIDE.marginStart]: Math.max(0, room.value) * -6, opacity: Math.min(1, Math.max(0, room.value)) }) as object);
  // It folds up before it goes, so the ones after it close the gap in the same movement. Without motion it only fades,
  // or the next cross would jump under a finger that taps twice.
  const fold = useAnimatedStyle(() => (left.value === 1 ? {} : still ? { opacity: left.value } : { width: Math.max(0, left.value) * wide, [SIDE.marginEnd]: (left.value - 1) * GAP, opacity: Math.max(0, left.value * 1.6 - 0.6), transform: [{ scale: 0.7 + left.value * 0.3 }] }) as object);
  const remove = () => {
    if (leaving || disabled) return;
    tick('drop');
    setLeaving(true);
    left.value = withTiming(0, { duration: 180 });
    timer.current = setTimeout(() => onRemove?.(), 190);
  };
  const press = () => {
    // The chosen one of several stays chosen.
    if (disabled || (role === 'radio' && selected)) return;
    tick();
    onPress?.();
  };
  const state = role === 'button' ? { accessibilityState: { selected, disabled }, 'aria-pressed': onPress && !onRemove ? selected : undefined } : { accessibilityState: { checked: selected, disabled }, 'aria-checked': selected };
  const words = (
    <>
      {!!icon && (
        <View style={s.sign}>
          <Animated.View style={dim}><Sign d={icon} size={18} color={rest} /></Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, lit]}><Sign d={icon} size={18} color={ink} /></Animated.View>
        </View>
      )}
      {!icon && mark && <Animated.View style={[s.slot, slot]}><Drawn d={SIGNS.check} on={selected} size={20} color={ink} /></Animated.View>}
      <AnimatedText numberOfLines={1} maxFontSizeMultiplier={1.4} style={[s.word, { fontFamily: t.font }, word]}>{label}</AnimatedText>
      {count !== undefined && <AnimatedText testID={within(testID, 'count')} maxFontSizeMultiplier={1.4} style={[s.count, { fontFamily: t.font }, more]}>{count}</AnimatedText>}
    </>
  );
  const high = roomOf(t, small ? 32 : 38) + gain(t, 14), radius = Math.min(t.radius, 20), reach = Math.max(0, (44 - high) / 2);
  const side = roomOf(t, plain || small ? 12 : 15);
  const inside = [s.inside, { height: high, paddingStart: icon && !plain ? side - 3 : plain && !onPress ? 0 : side, paddingEnd: onRemove ? 0 : side }];
  return (
    <Animated.View onLayout={(e) => !leaving && setWide(e.nativeEvent.layout.width)} style={[s.chip, { height: high, borderRadius: radius, opacity: disabled ? (plain ? 0.66 : t.look === 'outline' && !selected ? t.faint : 0.8) : 1 }, !selected && ground(t), leaving && { overflow: 'hidden' }, face, fold]}>
      {onPress ? (
        <Press ref={way?.hold} {...(way ? { tabIndex: way.stop ? 0 : -1 } : null)} testID={testID} accessibilityHint={accessibilityHint} hitSlop={{ top: reach, bottom: reach }} radius={radius} accessibilityRole={role} accessibilityLabel={count === undefined ? label : `${label}, ${count}`} {...state} disabled={disabled} onPress={press} {...webKeys({ ' ': press, ...way?.keys, ...(onRemove ? { Delete: remove, Backspace: remove } : {}) }, false, run)} style={inside}>{words}</Press>
      ) : (
        <View testID={testID} style={inside}>{words}</View>
      )}
      {onRemove && (
        // Nothing to press beside it: then the cross reaches a little into the word.
        <Press testID={within(testID, 'remove')} hitSlop={{ top: reach, bottom: reach, right: GAP / 2, left: onPress ? 0 : 8 }} inset radius={radius} accessibilityRole="button" accessibilityLabel={wordOf(t, 'remove', label)} disabled={disabled} onPress={remove} style={[s.x, { height: high }, !!onPress && { width: 40 }]}>
          <Sign d={SIGNS.cross} size={18} color={selected || disabled ? ink : t.quiet} />
        </Press>
      )}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  chip: { flexDirection: 'row', maxWidth: '100%', alignSelf: 'flex-start', flexShrink: 0 },
  inside: { gap: 0, flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  sign: { marginEnd: 6 },
  slot: { height: 20, overflow: 'hidden' },
  word: { fontSize: 15, fontWeight: '500', flexShrink: 1 },
  count: { fontSize: 15, fontWeight: '500', marginStart: 6, fontVariant: ['tabular-nums'] },
  x: { width: 33, alignItems: 'center', justifyContent: 'center' },
});
