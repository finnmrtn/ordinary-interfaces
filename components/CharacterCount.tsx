import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { fade, TurnText } from './FieldError';
import { penOf, roomy, useTheme } from './theme';

/** Counts what a person sees as one: an accent, a flag, a family emoji. */
export function letters(text: string) {
  const Seg = (Intl as any)?.Segmenter;
  if (!Seg) return Array.from(text.normalize('NFC')).length;
  let n = 0;
  for (const _ of new Seg(undefined, { granularity: 'grapheme' }).segment(text)) n++;
  return n;
}

type Props = { value: string; max: number; /** Start to show it when this many are left. `max` shows it always. */ from?: number; /** `left` says how many are left, `of` says 12 / 80, `ring` fills up and says the number only near the end. */ show?: 'left' | 'of' | 'ring'; /** The words for it, on the screen and read out. */ say?: (left: number) => string };

/** Quiet until it matters. Near the end it counts, past the end it says by how much. */
export function CharacterCount({ value, max, from = Math.max(10, Math.round(max / 5)), show = 'left', say = (n) => (n < 0 ? `${-n} too many` : `${n} left`) }: Props) {
  const t = useTheme();
  const s = styles(t);
  const used = letters(value);
  const left = max - used;
  const on = left <= from;
  // Spoken at a few moments only, not after every key.
  const loud = left === from || left === 0 || left === -1;
  const ring = show === 'ring';
  const seen = useSharedValue(on ? 1 : 0);
  useEffect(() => { seen.value = withTiming(on ? 1 : 0, fade(160)); }, [on, seen]);
  const look = useAnimatedStyle(() => ({ opacity: seen.value }));
  return (
    <View style={[s.box, ring && s.line]}>
      <Animated.View aria-hidden style={look}><TurnText right style={s.text} color={left < 0 ? t.danger : left === 0 ? t.text : t.quiet}>{show === 'of' ? `${used} / ${max}` : ring ? `${left}` : say(left)}</TurnText></Animated.View>
      {ring && <Ring part={used / max} />}
      <View accessibilityLiveRegion="polite" style={s.said}><Text>{on && loud ? say(left) : ''}</Text></View>
    </View>
  );
}

const Arc = Animated.createAnimatedComponent(Circle), ROUND = 2 * Math.PI * 8.5;
/** Fills with every letter. Full and past it, the whole ring takes the colour of what is wrong. */
function Ring({ part }: { part: number }) {
  const t = useTheme(), calm = useReducedMotion(), pen = penOf(t, 20) * 1.1;
  const full = useSharedValue(Math.min(1, part)), over = useSharedValue(part > 1 ? 1 : 0);
  useEffect(() => {
    full.value = calm ? Math.min(1, part) : withSpring(Math.min(1, part), t.spring);
    over.value = withTiming(part > 1 ? 1 : 0, fade(200));
  }, [part, full, over, calm, t.spring]);
  const line = useAnimatedProps(() => ({ strokeDashoffset: ROUND * (1 - Math.max(0, Math.min(1, full.value))), strokeOpacity: full.value > 0.005 ? 1 - over.value : 0 }));
  const red = useAnimatedProps(() => ({ strokeOpacity: over.value }));
  return (
    <Svg aria-hidden width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={8.5} stroke={`${t.text}26`} strokeWidth={pen} />
      <Arc animatedProps={line} cx={12} cy={12} r={8.5} stroke={t.text} strokeWidth={pen} strokeLinecap="round" strokeDasharray={[ROUND, ROUND]} transform="rotate(-90 12 12)" />
      <Arc animatedProps={red} cx={12} cy={12} r={8.5} stroke={t.danger} strokeWidth={pen} />
    </Svg>
  );
}

const styles = roomy((r) => ({
  box: { minHeight: 20, marginLeft: 'auto' },
  line: { flexDirection: 'row', alignItems: 'center', gap: r(6) },
  text: { fontSize: 14, lineHeight: 20, fontWeight: '500', fontVariant: ['tabular-nums'] },
  said: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0.01 },
}));
