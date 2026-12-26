import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { useSeen } from './glance';
import { Drawn, SIGNS, SwapText } from './parts';
import { roomOf, roomy, useTheme } from './theme';

type Props = { label: string; /** 0 to 1. Leave it out as long as nobody knows. */ value?: number; /** Your words instead of the percent: 12 of 40 photos. */ says?: string; /** What it says at the end. */ done?: string; /** No words, only the bar. The label is still read out. */ bare?: boolean; tall?: number; color?: string };

/** How far it is. It never runs backwards, and glides over jumps. When nobody knows yet, it says that too. */
export function ProgressBar({ label, value, says, done = 'Done', bare, tall = 8, color }: Props) {
  const t = useTheme();
  const s = styles(t);
  const still = useReducedMotion();
  const known = value !== undefined;
  // A worker that counts again must not take away what people already saw. Back to 0 is a new start.
  const most = useRef(0);
  const now = Math.max(0, Math.min(1, value ?? 0));
  most.current = now === 0 || !known ? 0 : Math.max(most.current, now);
  const at = most.current, full = known && at >= 1;
  const p = useSharedValue(at), run = useSharedValue(0), lost = useSharedValue(known ? 0 : 1);
  const [wide, setWide] = useState(0), [box, seen] = useSeen();
  const was = useRef(known);
  useEffect(() => {
    // The piece that was looking becomes the bar, so the bar is not on a way of its own as well.
    if (known && !was.current) p.value = at;
    else p.value = at === 0 ? withTiming(0, { duration: 160 }) : withSpring(at, { ...t.spring, duration: 700, dampingRatio: 1 });
    was.current = known;
  }, [at, known, p, t.spring]);
  useEffect(() => { lost.value = known ? withSpring(0, { ...t.spring, dampingRatio: 1 }) : withTiming(1, { duration: 220 }); }, [known, lost, t.spring]);
  useEffect(() => {
    // It stops where it is and turns into the bar from there.
    if (known || still || !seen) { cancelAnimation(run); return; }
    run.value = 0;
    run.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.quad) }), -1);
    return () => cancelAnimation(run);
  }, [known, still, seen, run]);
  // One bar all the way. While nobody knows, it is a piece that runs along. Then its ends go to where they belong.
  const bar = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, lost.value)), from = still ? 0.3 : run.value * 1.4 - 0.4;
    const a = Math.max(0, from) * k, b = Math.min(1, from + 0.4) * k + p.value * (1 - k);
    return { left: a * wide, width: b - a > 0.001 ? Math.max(Math.min(1, (b - a) * 40) * tall, (b - a) * wide) : 0 };
  });
  const words = full ? done : says ?? (known ? `${Math.floor(at * 100)}%` : '');
  const paint = color ?? t.accent;
  return (
    <View ref={box} accessible accessibilityRole="progressbar" accessibilityLabel={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={known ? Math.round(at * 100) : undefined} aria-valuetext={words || 'Not known yet'} accessibilityValue={known ? { min: 0, max: 100, now: Math.round(at * 100), text: words } : { text: 'Not known yet' }} style={{ gap: roomOf(t, 10) }}>
      {!bare && (
        <View aria-hidden style={s.top}>
          <Text maxFontSizeMultiplier={1.4} style={{ flex: 1, marginRight: roomOf(t, 8), fontSize: 16, lineHeight: 22, fontWeight: '500', color: t.text, fontFamily: t.font }}>{label}</Text>
          {full && <Drawn d={SIGNS.check} on size={18} color={t.text} />}
          {full ? <SwapText style={s.says}>{done}</SwapText> : <Text maxFontSizeMultiplier={1.4} style={[s.says, { color: t.quiet, fontFamily: t.font }]}>{words}</Text>}
        </View>
      )}
      <View aria-hidden onLayout={(e) => setWide(e.nativeEvent.layout.width)} style={{ height: tall, borderRadius: tall / 2, overflow: 'hidden', backgroundColor: t.muted }}>
        <Animated.View style={[s.bar, { borderRadius: tall / 2, backgroundColor: paint }, bar]} />
      </View>
    </View>
  );
}

const styles = roomy((r) => ({ top: { flexDirection: 'row', alignItems: 'center', gap: r(4) }, says: { fontSize: 14, lineHeight: 20, fontWeight: '400', fontVariant: ['tabular-nums'] }, bar: { position: 'absolute', top: 0, bottom: 0 } }));
