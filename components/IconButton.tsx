import React, { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { SwapSign } from './parts';
import { buttonLook, ground, Press, tallOf, useTheme } from './theme';

type Props = { icon: string; /** Nobody sees it, everybody who listens hears it. */ label: string; onPress: () => void; kind?: 'plain' | 'quiet' | 'line' | 'main'; count?: number; small?: boolean; disabled?: boolean };

export function IconButton({ icon, label, onPress, kind = 'quiet', count = 0, small, disabled }: Props) {
  const t = useTheme();
  const main = buttonLook(t);
  const size = tallOf(t, small ? 36 : 48);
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
  const badge = useAnimatedStyle(() => ({ opacity: Math.min(1, seen.value * 1.6), transform: [{ scale: (0.6 + seen.value * 0.4) * pop.value }] }));
  // With nothing behind the sign the number sits on the sign itself, otherwise on the corner of its ground.
  const bare = kind === 'plain' || (kind === 'quiet' && t.look === 'plain');
  const spot = bare ? { left: size / 2 + (small ? 1 : 3), top: size / 2 - (small ? 19 : 22) } : { left: size - 16, top: small ? -7 : -4 };
  const ink = disabled ? t.quiet : kind === 'main' ? main.ink : t.text;
  const face = kind === 'plain' ? undefined : kind !== 'main' ? ground(kind === 'line' ? { ...t, look: 'outline' } : t) : !disabled ? main.face : t.button === 'line' ? ground({ ...t, look: 'outline' }) : { backgroundColor: t.muted };
  return (
    <Press
      give={0.06}
      // The corners of the small Button, so the two match next to each other.
      radius={Math.min(size / 2, small && t.radius > 10 ? t.radius * 0.78 : t.radius)}
      hitSlop={small ? 4 : undefined}
      veil={kind === 'main' && t.button === 'solid' && !disabled ? 'rgba(255,255,255,0.12)' : undefined}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `${label}, ${count} new` : label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, face]}
    >
      <Animated.View style={{ opacity: disabled ? 0.8 : 1 }}><SwapSign d={icon} size={small ? 20 : 24} color={ink} /></Animated.View>
      {/* It grows to the right, so a long number never covers the sign. */}
      <Animated.View aria-hidden style={[s.badge, spot, { backgroundColor: t.danger }, (bare || kind === 'main') && { boxShadow: `0 0 0 1.5px ${t.surface}` }, badge]}>
        <Text maxFontSizeMultiplier={1.2} style={[s.count, { color: t.onDanger, fontFamily: t.font }]}>{shown.current > 99 ? '99+' : shown.current || ''}</Text>
      </Animated.View>
    </Press>
  );
}

const s = StyleSheet.create({
  badge: { position: 'absolute', minWidth: 20, height: 20, paddingHorizontal: 5.5, borderRadius: 10, alignItems: 'center', justifyContent: 'center', transformOrigin: '10px 10px' as never, pointerEvents: 'none' },
  count: { fontSize: 12.5, lineHeight: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
