import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Sign, Spin, SwapText } from './parts';
import { buttonLook, Press, useTheme } from './theme';

type Props = { label: string; onPress: () => void; /** A path on a 24 grid. */ icon?: string; /** A sign after the words, for where it leads. */ end?: string; /** How loud it is. One main button a screen, `danger` for what cannot be undone. */ kind?: 'main' | 'quiet' | 'line' | 'plain' | 'danger'; /** Short for kind="quiet". */ quiet?: boolean; small?: boolean; busy?: boolean; /** What it says meanwhile, with light running through it. Without it there is a ring. */ busyLabel?: string; disabled?: boolean };

/** The plain one. Everything special has its own component. */
export function Button({ label, onPress, icon, end, quiet, kind = quiet ? 'quiet' : 'main', small, busy, busyLabel, disabled }: Props) {
  const t = useTheme();
  const calm = { ink: t.text, weight: '500' as const };
  const { ink, face, weight } = {
    main: () => buttonLook(t),
    quiet: () => ({ ...calm, face: { backgroundColor: t.muted } }),
    line: () => ({ ...calm, face: { backgroundColor: 'transparent', boxShadow: `inset 0 0 0 1.5px ${EDGE}` } }),
    plain: () => ({ ...calm, face: { backgroundColor: 'transparent' } }),
    danger: () => buttonLook({ ...t, accent: t.danger, onAccent: t.onDanger }),
  }[kind]();
  return (
    <Press
      give={0.03}
      radius={small ? Math.min(t.radius, 14) : t.radius}
      hitSlop={small ? 4 : undefined}
      veil={(kind !== 'main' && kind !== 'danger') || t.button !== 'solid' ? undefined : 'rgba(255,255,255,0.12)'}
      accessibilityRole="button"
      accessibilityLabel={busy && busyLabel ? busyLabel : label}
      accessibilityState={{ disabled, busy }}
      aria-busy={busy}
      disabled={disabled}
      onPress={() => !busy && onPress()}
      style={[s.box, small ? s.small : s.big, { opacity: disabled ? 0.45 : 1 }, face]}
    >
      {/* The words keep their place while it works, so the button never changes size. */}
      <View style={[s.row, { opacity: busy && !busyLabel ? 0 : 1 }]}>
        {icon && <Sign d={icon} size={small ? 18 : 20} color={ink} />}
        {busyLabel ? <SwapText busy={busy} low={weight === '600' ? 0.66 : 0.45} down={!busy} hold={[label, busyLabel]} style={{ color: ink, fontSize: small ? 15 : 16, fontWeight: weight }}>{busy ? busyLabel : label}</SwapText> : <Text maxFontSizeMultiplier={1.4} style={{ flexShrink: 1, color: ink, fontSize: small ? 15 : 16, fontWeight: weight, textAlign: 'center', fontFamily: t.font }}>{label}</Text>}
        {end && <Sign d={end} size={small ? 18 : 20} color={ink} />}
      </View>
      {busy && !busyLabel && <View style={s.spin}><Spin color={ink} size={small ? 18 : 22} /></View>}
    </Press>
  );
}

const EDGE = 'rgba(0,0,0,0.16)';
const s = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  big: { minHeight: 48, paddingHorizontal: 20, paddingVertical: 10 },
  small: { minHeight: 36, paddingHorizontal: 14, paddingVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  spin: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
