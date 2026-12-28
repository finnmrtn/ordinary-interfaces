import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { within, type Fit } from './fit';
import { SwapSign } from './parts';
import { countText, newOnes } from './route';
import { asleep, buttonLook, ground, loudVeil, Press, tallOf, toned, useTheme } from './theme';
import { useWay } from './way';
import { Text } from './words';

type Props = Fit & { icon: string; /** Nobody sees it, everybody who listens hears it. */ label: string; onPress: () => void; kind?: 'plain' | 'quiet' | 'line' | 'main'; /** Your colour or the one of danger for the sign, with a wash or a line of it. With `quiet` the sign steps back, as the cross of a sheet does. Not for `main`. */ tone?: 'accent' | 'danger' | 'quiet'; /** With kind="line" and one of the two colours: the line in the full colour too. */ strong?: boolean; count?: number; /** What the number counts, read out behind it: 3 active. */ says?: string; /** The number in your colour, when it is no alarm: filters that are on. */ countTone?: 'accent' | 'danger'; small?: boolean; disabled?: boolean };

export function IconButton({ icon, label, onPress, kind = 'quiet', tone, strong, count = 0, says, countTone = 'danger', small, disabled, testID, accessibilityHint }: Props) {
  const t = useTheme(), way = useWay();
  const main = buttonLook(t);
  const size = tallOf(t, small ? 'small' : 'button');
  const pop = useSharedValue(1);
  const seen = useSharedValue(count > 0 ? 1 : 0);
  const last = React.useRef(count);
  useEffect(() => {
    seen.value = count > 0 ? withSpring(1, t.bounce) : withTiming(0, { duration: 130 });
    if (count > last.current && last.current > 0) pop.value = withSequence(withTiming(1.2, { duration: 90 }), withSpring(1, t.bounce));
    last.current = count;
  }, [count, seen, pop, t.bounce]);
  // The number stays readable while its badge shrinks away.
  const shown = React.useRef(count);
  if (count > 0) shown.current = count;
  const badge = useAnimatedStyle(() => { const k = (0.6 + seen.value * 0.4) * pop.value; return { opacity: Math.min(1, seen.value * 1.6), transform: way > 0 ? [{ scale: k }] : [{ translateX: (k - 1) * 10 }, { scale: k }] }; });
  // With nothing behind the sign the number sits on the sign itself, otherwise on the corner of its ground.
  const bare = kind === 'plain' || (kind === 'quiet' && t.look === 'plain');
  const spot = bare ? { start: size / 2 + (small ? 1 : 3), top: size / 2 - (small ? 19 : 22) } : { start: size - 16, top: small ? -7 : -4 };
  const off = disabled ? asleep(t, kind) : undefined, shade = tone && tone !== 'quiet' && kind !== 'main' ? toned(t, tone, kind, strong) : undefined;
  const { ink, face } = off ?? shade ?? { ink: kind === 'main' ? main.ink : tone === 'quiet' ? t.quiet : t.text, face: kind === 'main' ? main.face : kind === 'plain' ? undefined : ground(kind === 'line' ? { ...t, look: 'outline' } : t) };
  return (
    <Press
      testID={testID}
      accessibilityHint={accessibilityHint}
      give={0.06}
      // The corners of the small Button, so the two match next to each other.
      radius={Math.min(size / 2, small && t.radius > 10 ? t.radius * 0.78 : t.radius)}
      reach
      veil={disabled ? undefined : shade ? `${ink}12` : kind === 'main' ? loudVeil(t) : undefined}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `${label}, ${newOnes(t, count, says)}` : label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, face]}
    >
      <Animated.View style={{ opacity: off ? Math.min(0.8, off.left) : 1 }}><SwapSign d={icon} size={small ? 20 : 24} color={ink} /></Animated.View>
      {/* It grows away from the sign, so a long number never covers the sign. */}
      <Animated.View aria-hidden style={[s.badge, spot, { transformOrigin: (way > 0 ? '10px 10px' : '100% 10px') as never, backgroundColor: t[countTone] }, (bare || kind === 'main') && { boxShadow: `0 0 0 1.5px ${t.surface}` }, badge]}>
        <Text testID={count > 0 ? within(testID, 'count') : undefined} held maxFontSizeMultiplier={1.2} style={[s.count, { color: countTone === 'accent' ? t.onAccent : t.onDanger, fontFamily: t.font }]}>{shown.current ? countText(t, shown.current) : ''}</Text>
      </Animated.View>
    </Press>
  );
}

const s = StyleSheet.create({
  badge: { position: 'absolute', minWidth: 20, height: 20, paddingHorizontal: 5.5, borderRadius: 10, alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
  count: { fontSize: 12.5, lineHeight: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
