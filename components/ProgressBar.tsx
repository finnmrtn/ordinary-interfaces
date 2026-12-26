import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { Drawn, SIGNS, SwapText } from './parts';
import { useTheme } from './theme';

type Props = { label: string; /** 0 to 1. Leave it out as long as nobody knows. */ value?: number; /** Your words instead of the percent: 12 of 40 photos. */ says?: string; /** What it says at the end. */ done?: string; /** No words, only the bar. The label is still read out. */ bare?: boolean; tall?: number; color?: string };

/** How far it is. It never runs backwards, and glides over jumps. When nobody knows yet, it says that too. */
export function ProgressBar({ label, value, says, done = 'Done', bare, tall = 8, color }: Props) {
  const t = useTheme();
  const still = useReducedMotion();
  const known = value !== undefined;
  // A worker that counts again must not take away what people already saw. Back to 0 is a new start.
  const most = useRef(0);
  const now = Math.max(0, Math.min(1, value ?? 0));
  most.current = now === 0 || !known ? 0 : Math.max(most.current, now);
  const at = most.current, full = known && at >= 1;
  const p = useSharedValue(at), run = useSharedValue(0), lost = useSharedValue(known ? 0 : 1);
  const [wide, setWide] = useState(0);
  useEffect(() => { p.value = at === 0 ? withTiming(0, { duration: 160 }) : withSpring(at, { ...t.spring, duration: 700, dampingRatio: 1 }); }, [at, p, t.spring]);
  useEffect(() => {
    lost.value = withTiming(known ? 0 : 1, { duration: 220 });
    if (known || still) { cancelAnimation(run); return; }
    run.value = 0;
    run.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.quad) }), -1);
    return () => cancelAnimation(run);
  }, [known, still, run, lost]);
  const bar = useAnimatedStyle(() => ({ width: Math.max(p.value > 0.001 ? tall : 0, p.value * wide), opacity: 1 - lost.value }));
  const seek = useAnimatedStyle(() => ({ opacity: lost.value, transform: [{ translateX: still ? wide * 0.3 : -0.4 * wide + run.value * 1.4 * wide }] }));
  const words = full ? done : says ?? (known ? `${Math.floor(at * 100)}%` : '');
  const paint = color ?? t.accent;
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={known ? Math.round(at * 100) : undefined} aria-valuetext={words || 'Not known yet'} accessibilityValue={known ? { min: 0, max: 100, now: Math.round(at * 100), text: words } : { text: 'Not known yet' }} style={{ gap: 10 }}>
      {!bare && (
        <View aria-hidden style={s.top}>
          <Text maxFontSizeMultiplier={1.4} style={{ flex: 1, fontSize: 16, fontWeight: '500', color: t.text, fontFamily: t.font }}>{label}</Text>
          {full && <Drawn d={SIGNS.check} on size={20} color={t.text} />}
          {full ? <SwapText style={s.says}>{done}</SwapText> : <Text maxFontSizeMultiplier={1.4} style={[s.says, { color: t.quiet, fontFamily: t.font }]}>{words}</Text>}
        </View>
      )}
      <View aria-hidden onLayout={(e) => setWide(e.nativeEvent.layout.width)} style={{ height: tall, borderRadius: tall / 2, overflow: 'hidden', backgroundColor: t.muted }}>
        <Animated.View style={[s.bar, { borderRadius: tall / 2, backgroundColor: paint }, bar]} />
        <Animated.View style={[s.bar, { width: '40%', borderRadius: tall / 2, backgroundColor: paint }, seek]} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({ top: { flexDirection: 'row', alignItems: 'center', gap: 6 }, says: { fontSize: 15, fontWeight: '400', fontVariant: ['tabular-nums'] }, bar: { position: 'absolute', left: 0, top: 0, bottom: 0 } });
