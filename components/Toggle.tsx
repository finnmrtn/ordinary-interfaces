import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import type { Fit } from './fit';
import { Drawn, SIDE, Sign, SIGNS, SwapText } from './parts';
import { ground, missOf, Press, resting, roomOf, roomy, tallOf, tick, useTheme, webKeys, type Look } from './theme';
import { AnimatedText } from './words';

type Props = Fit & { label: string; /** What is read out, when that is not the words that are drawn. */ says?: string; value: boolean; onChange: (value: boolean) => void; /** A path on a 24 grid. Without it there are only words. */ icon?: string; /** What it says while it is on, like Follow and Following. It never changes its width. */ onLabel?: string; /** Only the sign. The label is still read out. */ bare?: boolean; /** Fill the sign while it is on. For closed shapes. */ fill?: boolean; /** A tick that is drawn while it is on. */ mark?: boolean; small?: boolean; /** Its ground. Without it, the one from your theme. */ look?: Look; disabled?: boolean };

/** A button that stays down. For things that are on or off right where you use them. */
export function Toggle({ icon, label, says, onLabel, value, onChange, bare, fill, small, look, mark, disabled, testID, accessibilityHint }: Props) {
  const t = useTheme(look);
  const only = !!bare && !!icon;
  // With nothing behind it, colour alone would have to say that it is on. A tick says it too.
  const free = t.look === 'plain';
  const ticked = !only && (mark ?? (free && !fill && !onLabel));
  // Out of reach: the colour leaves and the words step back, but on and off still look different.
  const ink = disabled ? t.quiet : free ? t.text : t.onAccent;
  const on = useSharedValue(value ? 1 : 0);
  const room = useSharedValue(value ? 1 : 0);
  const hop = useSharedValue(0);
  const first = React.useRef(true);
  useEffect(() => {
    on.value = withTiming(value ? 1 : 0, { duration: 160 });
    room.value = withSpring(value ? 1 : 0, t.spring);
    if (!first.current) hop.value = withSequence(withTiming(1, { duration: 80 }), withSpring(0, t.bounce));
    first.current = false;
  }, [value, on, room, hop, t.bounce, t.spring]);
  const rest = resting(t), lit2 = free ? (only && !fill ? t.muted : rest) : disabled ? `${t.text}26` : t.accent, dimInk = free || disabled ? t.quiet : t.text;
  const face = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(on.value, [0, 1], [rest, lit2]) }));
  const word = useAnimatedStyle(() => ({ color: interpolateColor(on.value, [0, 1], [dimInk, ink]) }));
  const sign = useAnimatedStyle(() => ({ transform: [{ scale: 1 - hop.value * 0.22 }] }));
  const lit = useAnimatedStyle(() => ({ opacity: on.value }));
  const dim = useAnimatedStyle(() => ({ opacity: 1 - on.value }));
  // The tick moves in from the edge, so there is as much room before it as after the word.
  const slot = useAnimatedStyle(() => ({ width: Math.max(0, room.value) * 23, [SIDE.marginStart]: Math.max(0, room.value) * (small ? -5 : -7), opacity: Math.min(1, Math.max(0, room.value)) }));
  const flip = () => {
    if (disabled) return;
    tick('snap');
    onChange(!value);
  };
  const s = styles(t), size = small ? 20 : 22, text = small ? 15 : 16, radius = small ? Math.round(t.radius * 0.75) : t.radius;
  return (
    <Press testID={testID} accessibilityHint={accessibilityHint} give={0.04} radius={radius} hitSlop={missOf(t, small)} accessibilityRole="button" accessibilityLabel={says ?? label} accessibilityState={{ selected: value, disabled }} aria-pressed={value} disabled={disabled} onPress={flip} {...webKeys({ ' ': flip }, false)} style={{ gap: 0 }}>
      <Animated.View style={[s.box, small && s.small, only ? { width: tallOf(t, small ? 'small' : 'button') } : free ? s.free : icon ? (small ? s.tightSign : s.withSign) : small ? s.tight : s.wide, { borderRadius: radius, opacity: disabled ? (t.look === 'outline' && !value ? t.faint : 0.8) : 1 }, !value && ground(t), face]}>
        {icon && (
          <Animated.View style={[!only && { marginEnd: roomOf(t, small ? 6 : 8) }, sign]}>
            <Animated.View style={dim}><Sign d={icon} size={size} color={dimInk} /></Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, lit]}><Sign d={icon} size={size} color={ink} fill={fill ? ink : undefined} /></Animated.View>
          </Animated.View>
        )}
        {ticked && <Animated.View style={[s.slot, slot]}><Drawn d={SIGNS.check} on={value} size={20} color={ink} /></Animated.View>}
        {!only && (onLabel ? (
          <View aria-hidden><SwapText hold={[label, onLabel]} down={!value} style={{ color: value ? ink : dimInk, fontSize: text }}>{value ? onLabel : label}</SwapText></View>
        ) : (
          <AnimatedText numberOfLines={1} maxFontSizeMultiplier={1.4} style={[s.word, { fontFamily: t.font, fontSize: text }, word]}>{label}</AnimatedText>
        ))}
      </Animated.View>
    </Press>
  );
}

const styles = roomy((r, h) => ({
  box: { height: h('button'), flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  small: { height: h('small') },
  // Nothing behind it: the word starts on the edge of what is around it.
  free: { paddingHorizontal: 8, marginStart: -8 },
  wide: { paddingHorizontal: r(20) },
  tight: { paddingHorizontal: r(14) },
  withSign: { paddingStart: r(16), paddingEnd: r(20) },
  tightSign: { paddingStart: r(11), paddingEnd: r(14) },
  slot: { height: 20, overflow: 'hidden' },
  word: { fontWeight: '500', flexShrink: 1 },
}));
