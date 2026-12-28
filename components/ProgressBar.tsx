import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { useReducedMotion } from './calm';
import type { Fit } from './fit';
import { useSeen } from './glance';
import { TurnText } from './FieldError';
import { Drawn, SIDE, SIGNS } from './parts';
import { numberOf, roomOf, roomy, upper, useTheme, wordOf } from './theme';
import { Text } from './words';

type Props = Fit & { label: string; /** 0 to 1. Leave it out as long as nobody knows. It may fall as well, for the next upload in the same bar. */ value?: number; /** Your words instead of the percent: 12 of 40 photos. */ says?: string; /** What it says at the end. Without it Done, and with `bare` or `exact` nothing of its own: full is not always finished. */ done?: string; /** For what is measured and not loaded: storage, days that are left. It follows at once, back as well. */ exact?: boolean; /** No words, only the bar. The label is still read out, and how far it is. */ bare?: boolean; tall?: number; color?: string };

/** How far it is. Counted again it does not run backwards, and it glides over jumps. When nobody knows yet, it says that too. */
export function ProgressBar({ label, value, says, done, exact, bare, tall = 8, color, testID, accessibilityHint }: Props) {
  const t = useTheme();
  const s = styles(t);
  const still = useReducedMotion();
  const known = value !== undefined;
  // A worker that counts again must not take away what people already saw, so a small step back waits. After the end, or below half, it is a new start.
  const most = useRef(0), [, again] = useState(0);
  const now = Math.max(0, Math.min(1, value ?? 0)), back = !exact && known && most.current < 1 && now < most.current && now >= most.current / 2;
  if (!back) most.current = known ? now : 0;
  // What is still smaller after a second is simply true.
  useEffect(() => {
    if (!back) return;
    const id = setTimeout(() => { most.current = 0; again((n) => n + 1); }, 1000);
    return () => clearTimeout(id);
  }, [back]);
  // The word for the end, where there is one. Only then a full bar is an end.
  const at = most.current, end = done ?? (bare || exact ? undefined : wordOf(t, 'finished')), full = known && at >= 1 && end !== undefined;
  const p = useSharedValue(at), run = useSharedValue(0), lost = useSharedValue(known ? 0 : 1);
  const [wide, setWide] = useState(0), [box, seen] = useSeen();
  const was = useRef(known), last = useRef(at);
  useEffect(() => {
    // The piece that was looking becomes the bar, so the bar is not on a way of its own as well.
    if (known && !was.current) p.value = at;
    else if (exact) p.value = withSpring(at, { ...t.spring, dampingRatio: 1 });
    else p.value = at < last.current ? withTiming(at, { duration: 160 }) : withSpring(at, { ...t.spring, duration: 700, dampingRatio: 1 });
    was.current = known;
    last.current = at;
  }, [at, known, exact, p, t.spring]);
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
    return { [SIDE.start]: a * wide, width: b - a > 0.001 ? Math.max(Math.min(1, (b - a) * 40) * tall, (b - a) * wide) : 0 } as object;
  });
  const words = full ? end : says ?? (known ? numberOf(t, Math.floor(at * 100), { percent: true }) : '');
  // A number that counts along stays plain. One that changes now and then rolls, and the last word always does.
  const count = useRef({ words, at: 0, still: false }), said = count.current;
  if (said.words !== words) count.current = { words, at: Date.now(), still: !full && Date.now() - said.at < 250 };
  // The tick is drawn once the bar has arrived.
  const [there, arrive] = useState(full);
  useEffect(() => {
    const id = setTimeout(() => arrive(full), full ? 300 : 0);
    return () => clearTimeout(id);
  }, [full]);
  const paint = color ?? t.accent;
  return (
    <View ref={box} testID={testID} accessibilityHint={accessibilityHint} accessible accessibilityRole="progressbar" accessibilityLabel={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={known ? Math.round(at * 100) : undefined} aria-valuetext={words || upper(t, wordOf(t, 'unknown'))} accessibilityValue={known ? { min: 0, max: 100, now: Math.round(at * 100), text: words } : { text: wordOf(t, 'unknown') }} style={{ gap: roomOf(t, 10) }}>
      {!bare && (
        <View aria-hidden style={s.top}>
          <Text maxFontSizeMultiplier={1.4} style={{ flexGrow: 1, flexShrink: 1, flexBasis: t.grown > 1 ? 'auto' : 0, marginEnd: roomOf(t, 8), fontSize: 16, lineHeight: 22, fontWeight: '500', color: t.text, fontFamily: t.font }}>{label}</Text>
          <View style={s.end}>
            {/* Its place is always there, so the label never breaks anew at the very end. Large words need it themselves. */}
            {(full || t.grown === 1) && <Drawn d={SIGNS.check} on={there} size={18} color={t.text} />}
            <TurnText right wrap={t.grown > 1} still={count.current.still} style={s.says} color={full ? t.text : t.quiet}>{words}</TurnText>
          </View>
        </View>
      )}
      <View aria-hidden onLayout={(e) => setWide(e.nativeEvent.layout.width)} style={{ height: tall, borderRadius: tall / 2, overflow: 'hidden', backgroundColor: t.muted }}>
        <Animated.View style={[s.bar, { borderRadius: tall / 2, backgroundColor: paint }, bar]} />
      </View>
    </View>
  );
}

const styles = roomy((r, _h, _g, big) => ({ top: { flexDirection: 'row', alignItems: 'center', columnGap: r(4), flexWrap: big ? 'wrap' : 'nowrap' }, end: { flexShrink: big ? 1 : 0, flexDirection: 'row', alignItems: 'center', gap: r(4) }, says: { fontSize: 14, lineHeight: 20, fontWeight: '400', fontVariant: ['tabular-nums'] }, bar: { position: 'absolute', top: 0, bottom: 0 } }));
