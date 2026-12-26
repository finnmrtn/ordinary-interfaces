import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { countText, type Count } from './route';
import { ground, onColor, useTheme } from './theme';

type Tone = 'quiet' | 'main' | 'good' | 'wait' | 'bad';
type Props = {
  /** A word: New, Paid, Sold out. */
  text?: string;
  /** What the word means. The dot has the colour, the word stays easy to read. */
  tone?: Tone;
  small?: boolean;
  /** A number on the corner of something, or `true` for a dot. 0 takes it away. */
  count?: Count;
  /** Read out with the number: 3 new. */
  says?: string;
  /** How far the corner is round, so it sits on the edge of a circle too. */
  round?: boolean;
  /** What it stands on. */
  on?: string;
  children?: React.ReactNode;
};

/** A word or a number on something. A new number gives a small hop, and it cuts itself free from what is behind it. */
export function Badge({ text, tone = 'quiet', small, count = 0, says = 'new', round, on, children }: Props) {
  const t = useTheme();
  const there = count === true || count > 0;
  const seen = useSharedValue(there ? 1 : 0), pop = useSharedValue(1);
  const last = useRef(count), shown = useRef(count);
  if (there) shown.current = count;
  useEffect(() => {
    seen.value = there ? withSpring(1, t.bounce) : withTiming(0, { duration: 130 });
    if (typeof count === 'number' && typeof last.current === 'number' && last.current > 0 && count > last.current) pop.value = withSequence(withTiming(1.22, { duration: 90 }), withSpring(1, t.bounce));
    last.current = count;
  }, [count, there, seen, pop, t.bounce]);
  const look = useAnimatedStyle(() => ({ opacity: Math.min(1, seen.value * 2), transform: [{ scale: seen.value * pop.value }] }));
  if (!children) {
    const dot = { quiet: '', main: '', good: t.good, wait: '#f4b000', bad: t.danger }[tone];
    const main = tone === 'main';
    return (
      <View style={[s.word, { minHeight: small ? 22 : 28, paddingHorizontal: small ? 8 : 10, borderRadius: Math.min(t.radius, 14) }, main ? { backgroundColor: t.accent } : ground(t)]}>
        {!!dot && <View aria-hidden style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} />}
        <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={{ flexShrink: 1, fontSize: small ? 13 : 15, fontWeight: '500', color: main ? t.onAccent : t.text, fontFamily: t.font }}>{text}</Text>
      </View>
    );
  }
  const point = shown.current === true, size = point ? 12 : 20, out = round ? 0 : point ? -3 : -7;
  return (
    <View style={{ alignSelf: 'flex-start' }}>
      {children}
      <Animated.View
        accessible={there}
        accessibilityLabel={there ? (count === true ? says : `${countText(count)} ${says}`) : undefined}
        role={'status' as never}
        style={[s.count, { minWidth: size, height: size, borderRadius: size / 2, paddingHorizontal: point ? 0 : 5, right: out, top: out, backgroundColor: t.danger, boxShadow: `0 0 0 2.5px ${on ?? t.surface}` }, look]}
      >
        {!point && <Text aria-hidden numberOfLines={1} maxFontSizeMultiplier={1.2} style={[s.num, { color: onColor(t.danger, true), fontFamily: t.font }]}>{countText(shown.current)}</Text>}
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  word: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 2 },
  count: { position: 'absolute', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
  num: { fontSize: 12, lineHeight: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
