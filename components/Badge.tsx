import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import type { Fit } from './fit';
import { countText, type Count } from './route';
import { ground, onColor, roomOf, roomy, seen as readable, useTheme } from './theme';
import { Text } from './words';

type Tone = 'quiet' | 'main' | 'good' | 'wait' | 'bad';
type Props = Fit & {
  /** A word: New, Paid, Sold out. */
  text?: string;
  /** What the word means. The dot has the colour, the word stays easy to read. A number is red, with `main` it is in your colour. */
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
export function Badge({ text, tone = 'quiet', small, count = 0, says = 'new', round, on, children, testID, accessibilityHint }: Props) {
  const t = useTheme();
  const s = styles(t);
  const there = count === true || count > 0;
  const seen = useSharedValue(there ? 1 : 0), pop = useSharedValue(1);
  const last = useRef(count), shown = useRef(count);
  if (there) shown.current = count;
  useEffect(() => {
    seen.value = there ? withSpring(1, t.bounce) : withTiming(0, { duration: 130 });
    if (typeof count === 'number' && typeof last.current === 'number' && last.current > 0 && count > last.current) pop.value = withSequence(withTiming(1.22, { duration: 90 }), withSpring(1, t.bounce));
    last.current = count;
  }, [count, there, seen, pop, t.bounce]);
  const look = useAnimatedStyle(() => ({ opacity: Math.min(1, seen.value * 2), transform: [{ scale: (0.5 + seen.value * 0.5) * pop.value }] }));
  if (!children) {
    const dot = { quiet: '', main: '', good: t.good, wait: '#f4b000', bad: t.danger }[tone];
    const main = tone === 'main', bare = !main && t.look === 'plain', side = bare ? 0 : roomOf(t, small ? 8 : 11);
    return (
      <View style={s.hug}><View style={[s.word, { minHeight: small ? 22 : 28, paddingRight: side, paddingLeft: dot && !bare ? side - 1 : side, borderRadius: Math.min(t.radius, 14) }, main ? { backgroundColor: t.accent } : ground(t)]}>
        {!!dot && <View aria-hidden style={{ width: small ? 7 : 8, height: small ? 7 : 8, borderRadius: 4, backgroundColor: dot }} />}
        <Text testID={testID} accessibilityHint={accessibilityHint} numberOfLines={1} maxFontSizeMultiplier={1.4} style={{ flexShrink: 1, fontSize: small ? 13 : 15, lineHeight: small ? 18 : 20, fontWeight: main && readable(t.onAccent, t.accent) < 65 ? '600' : '500', color: main ? t.onAccent : t.text, fontFamily: t.font }}>{text}</Text>
      </View></View>
    );
  }
  const [loud, ink] = tone === 'main' ? [t.accent, t.onAccent] : [t.danger, onColor(t.danger, true)];
  const point = shown.current === true, size = point ? 12 : 20, out = round ? 0 : point ? -3 : -7;
  // A longer number grows to both sides, so it does not cover the sign it belongs to.
  const aside = point ? 0 : (countText(shown.current).length - 1) * 4;
  return (
    <View style={s.hug}><View>
      {children}
      <Animated.View
        // At 0 there is nothing to find.
        testID={there ? testID : undefined}
        accessibilityHint={accessibilityHint}
        accessible={there}
        accessibilityLabel={there ? (count === true ? says : `${countText(count)} ${says}`) : undefined}
        role={'status' as never}
        style={[s.count, { minWidth: size, height: size, borderRadius: size / 2, paddingHorizontal: point ? 0 : 5, right: out - aside, top: out, backgroundColor: loud, boxShadow: `0 0 0 2.5px ${on ?? t.surface}` }, look]}
      >
        {!point && <Text held aria-hidden numberOfLines={1} maxFontSizeMultiplier={1.2} style={[s.num, { color: ink, fontFamily: t.font }]}>{countText(shown.current)}</Text>}
      </Animated.View>
    </View></View>
  );
}

const styles = roomy((r) => ({
  // As wide as what is in it, and still free to stand in the middle of a row.
  hug: { flexDirection: 'row', alignItems: 'flex-start', maxWidth: '100%' },
  word: { flexShrink: 1, maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: r(6), paddingVertical: 2 },
  count: { position: 'absolute', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
  num: { fontSize: 12.5, lineHeight: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
}));
