import React, { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { SwapSign } from './parts';
import { buttonLook, ground, Press, useTheme } from './theme';

type Props = { icon: string; /** Nobody sees it, everybody who listens hears it. */ label: string; onPress: () => void; kind?: 'plain' | 'quiet' | 'line' | 'main'; count?: number; small?: boolean; disabled?: boolean };

export function IconButton({ icon, label, onPress, kind = 'quiet', count = 0, small, disabled }: Props) {
  const t = useTheme();
  const main = buttonLook(t);
  const size = small ? 36 : 48;
  const pop = useSharedValue(1);
  const seen = useSharedValue(count > 0 ? 1 : 0);
  const last = React.useRef(count);
  useEffect(() => {
    seen.value = withSpring(count > 0 ? 1 : 0, t.bounce);
    if (count > last.current && last.current > 0) pop.value = withSequence(withTiming(1.25, { duration: 90 }), withSpring(1, t.bounce));
    last.current = count;
  }, [count, seen, pop, t.bounce]);
  // The number stays readable while its badge shrinks away.
  const shown = React.useRef(count);
  if (count > 0) shown.current = count;
  const badge = useAnimatedStyle(() => ({ opacity: Math.min(1, seen.value * 2), transform: [{ scale: seen.value * pop.value }] }));
  return (
    <Press
      give={0.08}
      radius={Math.min(t.radius, size / 2)}
      hitSlop={small ? 4 : undefined}
      veil={kind === 'main' && t.button === 'solid' ? 'rgba(255,255,255,0.12)' : undefined}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `${label}, ${count} new` : label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.45 : 1 }, kind === 'main' ? main.face : kind === 'plain' ? undefined : ground(kind === 'line' ? { ...t, look: 'outline' } : t)]}
    >
      <SwapSign d={icon} size={small ? 20 : 24} color={kind === 'main' ? main.ink : t.text} />
      <Animated.View aria-hidden style={[s.badge, { backgroundColor: t.danger, boxShadow: `0 0 0 2px ${t.surface}` }, badge]}>
        <Text maxFontSizeMultiplier={1.2} style={[s.count, { color: t.onDanger, fontFamily: t.font }]}>{shown.current > 99 ? '99+' : shown.current || ''}</Text>
      </Animated.View>
    </Press>
  );
}

const s = StyleSheet.create({
  badge: { position: 'absolute', right: -4, top: -4, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
  count: { fontSize: 12, lineHeight: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
