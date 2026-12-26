import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Sign, Spin, SwapText } from './parts';
import { buttonLook, ground, light, Press, useTheme } from './theme';

type Props = { label: string; onPress: () => void; /** A path on a 24 grid. */ icon?: string; /** A sign after the words, for where it leads. */ end?: string; /** How loud it is. One main button a screen, `danger` for what cannot be undone. */ kind?: 'main' | 'quiet' | 'line' | 'plain' | 'danger'; /** Short for kind="quiet". */ quiet?: boolean; small?: boolean; busy?: boolean; /** What it says meanwhile, with light running through it. With an icon, the ring takes its place. Without words there is only a ring. */ busyLabel?: string; disabled?: boolean };

/** The plain one. Everything special has its own component. */
export function Button({ label, onPress, icon, end, quiet, kind = quiet ? 'quiet' : 'main', small, busy, busyLabel, disabled }: Props) {
  const t = useTheme();
  const calm = { ink: t.text, weight: '500' as const };
  const loud = kind === 'main' || kind === 'danger';
  const awake = {
    main: () => buttonLook(t),
    quiet: () => ({ ...calm, face: ground(t) }),
    line: () => ({ ...calm, face: ground({ ...t, look: 'outline' }) }),
    plain: () => ({ ...calm, face: { backgroundColor: 'transparent' } }),
    danger: () => buttonLook({ ...t, accent: t.danger, onAccent: t.onDanger }),
  }[kind]();
  // Asleep it has no colour at all. So the moment it can be used, the colour says it.
  const { ink, face, weight } = disabled ? { ...awake, ink: t.quiet, face: !loud ? awake.face : t.button === 'line' ? ground({ ...t, look: 'outline' }) : { backgroundColor: t.muted } } : awake;
  // Words that need two lines cannot roll. The ring stands in for them, and what it does is still read out.
  const says = busyLabel && Math.max(label.length, busyLabel.length) < 32 ? busyLabel : undefined;
  const at = useSharedValue(busy ? 1 : 0);
  useEffect(() => {
    at.value = withTiming(busy ? 1 : 0, { duration: busy ? 160 : 110 });
  }, [busy, at]);
  const words = useAnimatedStyle(() => ({ opacity: says ? 1 : 1 - at.value }), [says]);
  const away = useAnimatedStyle(() => ({ opacity: 1 - at.value, transform: [{ scale: 1 - at.value * 0.3 }] }));
  const ring = useAnimatedStyle(() => ({ opacity: at.value, transform: [{ scale: 0.7 + at.value * 0.3 }] }));
  const size = small ? 18 : 20;
  const text = { color: ink, fontSize: small ? 15 : 16, fontWeight: weight };
  // Round ends eat into the room beside the words.
  const side = small ? Math.max(14, Math.min(17, t.radius * 0.6)) : Math.max(20, Math.min(25, t.radius * 0.9));
  return (
    <Press
      give={small ? 0.04 : 0.02}
      radius={small && t.radius > 10 ? Math.min(18, t.radius * 0.78) : t.radius}
      hitSlop={small ? 4 : undefined}
      veil={!loud || t.button !== 'solid' || disabled ? undefined : 'rgba(255,255,255,0.12)'}
      accessibilityRole="button"
      accessibilityLabel={busy && busyLabel ? busyLabel : label}
      accessibilityState={{ disabled, busy }}
      aria-busy={busy}
      disabled={disabled}
      onPress={() => !busy && onPress()}
      style={[s.box, small ? s.small : s.big, { paddingLeft: icon ? side - 4 : side, paddingRight: end ? side - 4 : side }, face]}
    >
      {/* The words keep their place while it works, so the button never changes size. */}
      <Animated.View style={[s.row, disabled && { opacity: 0.8 }, words]}>
        {icon && (
          <View>
            <Animated.View style={away}><Sign d={icon} size={size} color={ink} /></Animated.View>
            {busy && says && <Animated.View style={[s.over, ring]}><Spin color={ink} size={size} /></Animated.View>}
          </View>
        )}
        {says ? <SwapText busy={busy && !icon} low={light(ink) > 0.5 ? 0.82 : 0.68} down={!busy} hold={[label, says]} style={text}>{busy ? says : label}</SwapText> : <Text maxFontSizeMultiplier={1.4} style={[{ textWrap: 'balance' } as object, { flexShrink: 1, lineHeight: small ? 20 : 21, textAlign: 'center', fontFamily: t.font }, text]}>{label}</Text>}
        {end && <Animated.View style={away}><Sign d={end} size={size} color={ink} /></Animated.View>}
      </Animated.View>
      {busy && !says && <Animated.View style={[s.over, ring]}><Spin color={ink} size={small ? 18 : 22} /></Animated.View>}
    </Press>
  );
}

const s = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  big: { minHeight: 48, paddingVertical: 10 },
  small: { minHeight: 36, minWidth: 44, paddingVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  over: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
