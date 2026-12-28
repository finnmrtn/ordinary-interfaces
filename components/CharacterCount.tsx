import React, { useEffect, useRef, useState } from 'react';
import { Platform, View, type TextInputProps } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { useReducedMotion } from './calm';
import { fade, redOf, TurnText } from './FieldError';
import type { Fit } from './fit';
import { numberOf, penOf, roomy, tick, useTheme, wordOf } from './theme';
import { type HTMLInputElement } from './web';
import { Text } from './words';

// For a phone that can not take a text to pieces by itself: two halves of a flag, then whatever hangs on a letter or is tied to it.
const ONE = /(?:[\u{1F1E6}-\u{1F1FF}]{2}|\r\n|[^])(?:[\u0300-\u036f\u20d0-\u20ff\ufe0e\ufe0f\u{1F3FB}-\u{1F3FF}\u{E0020}-\u{E007F}]|\u200d[^])*/gu;
const pieces = (text: string): string[] => { const Seg = (Intl as any)?.Segmenter; return Seg ? Array.from(new Seg(undefined, { granularity: 'grapheme' }).segment(text), (x: any) => x.segment) : text.match(ONE) ?? []; };
/** Counts what a person sees as one: an accent, a flag, a family emoji. */
export const letters = (text: string) => pieces(text.normalize('NFC')).length;

/**
 * Takes away what no longer fits, and only from what was just put in: what stood before and behind it stays. `caret` is the
 * end of the new piece. Back come the text and the place for the cursor. A text that was too long already may get shorter.
 */
export function cut(now: string, before: string, max: number, caret?: number): [text: string, caret: number] {
  if (letters(now) <= Math.max(max, letters(before))) return [now, caret ?? now.length];
  const was = pieces(before);
  let end = caret ?? -1;
  if (end < 0 || !before.endsWith(now.slice(end))) {
    // Nobody knows where the cursor is. What is the same at both ends was there before.
    const is = pieces(now);
    let i = 0, k = 0;
    while (i < was.length && was[i] === is[i]) i++;
    while (k < was.length - i && was[was.length - 1 - k] === is[is.length - 1 - k]) k++;
    end = is.slice(0, is.length - k).join('').length;
  }
  const tail = now.slice(end), up = pieces(now.slice(0, end));
  let same = 0, long = 0;
  while (same < up.length && up[same] === was[same] && long + up[same].length <= before.length - tail.length) long += up[same++].length;
  const kept = up.slice(0, same + Math.max(0, max - letters(now.slice(0, long) + tail)));
  // Pieces can join at the seam and count anew.
  while (kept.length > same && letters(kept.join('') + tail) > max) kept.pop();
  const text = kept.join('');
  return [text + tail, text.length];
}

/**
 * There is one way to count, the one people count in: an emoji is one, and so is a letter with an accent. As soon as a field counts, `maxLength` is
 * counted like that as well and ends the typing here, because the input itself counts the family emoji as eleven. A `maxLength` alone is left to the input.
 */
export function endOf({ max, count, hard, input }: { max?: number; count?: 'always' | 'of'; hard?: boolean; input?: TextInputProps }) {
  const most = input?.maxLength, ours = max !== undefined || !!count || !!hard;
  if (most === undefined || !ours) return { shown: max, stop: hard ? max : undefined, input };
  return { shown: max ?? (count && most), stop: hard ? Math.min(max ?? most, most) : most, input: { ...input, maxLength: undefined } };
}

type Caret = { where: (now: string, before: string) => number; put: (at: number) => void };
/** For a field where the typing ends at `max`. It counts like the count beside it, so the two never disagree. */
export function useEnd({ max, value, onChange, input, caret }: { /** Without it nothing ends. */ max?: number; value: string; onChange: (text: string) => void; input: React.RefObject<any>; caret: Caret }) {
  const [, again] = useState(0), word = useRef<string | null>(null);
  const take = (text: string, before: string) => {
    if (max === undefined) return onChange(text);
    // Letters that are still being put together are left alone. What is too much goes when the word is done.
    if (word.current !== null) return onChange(text);
    // A browser says where its cursor is, but not in a field for mail. A phone may say it a moment too early, so there it has to fit.
    const end = caret.where(text, value), put = text.length - before.length;
    const sure = Platform.OS === 'web' ? input.current?.selectionStart != null : put > 0 && before === text.slice(0, Math.max(0, end - put)) + text.slice(end);
    const [kept, at] = cut(text, before, max, sure ? end : undefined);
    // Drawn once more, so the input goes back to the text that is kept, with the cursor where it was.
    if (kept !== text) { tick('limit'); caret.put(at); again((n) => n + 1); }
    if (kept !== value) onChange(kept);
  };
  const now = useRef({ take, value });
  now.current = { take, value };
  const ends = max !== undefined;
  useEffect(() => {
    const el = input.current as HTMLInputElement | null;
    if (!ends || Platform.OS !== 'web' || !el) return;
    const start = () => { word.current = now.current.value; };
    const done = () => { const before = word.current ?? ''; word.current = null; now.current.take(el.value, before); };
    el.addEventListener('compositionstart', start);
    el.addEventListener('compositionend', done);
    return () => { el.removeEventListener('compositionstart', start); el.removeEventListener('compositionend', done); word.current = null; };
  }, [ends, input]);
  return (text: string) => take(text, value);
}

type Props = Fit & { value: string; max: number; /** Start to show it when this many are left. `max` shows it always. */ from?: number; /** `left` says how many are left, `of` says 12 / 80, `ring` fills up and says the number only near the end. */ show?: 'left' | 'of' | 'ring'; /** The words for it, on the screen and read out. */ say?: (left: number) => string };

/** Quiet until it matters. Near the end it counts, past the end it says by how much. */
export function CharacterCount({ value, max, from, show = 'left', say: said, testID }: Props) {
  const t = useTheme();
  const s = styles(t), say = said ?? ((n: number) => (n < 0 ? wordOf(t, 'many', '', -n) : wordOf(t, 'left', '', n)));
  const used = letters(value);
  const left = max - used, near = Math.max(10, Math.round(max / 5));
  const on = left <= (from ?? near);
  // Spoken at a few moments only, not after every key. One that is always there speaks up near the end as well.
  const loud = left === (from === undefined || from >= max ? near : from) || left === 0 || left === -1;
  const ring = show === 'ring';
  const seen = useSharedValue(on ? 1 : 0);
  useEffect(() => { seen.value = withTiming(on ? 1 : 0, fade(160)); }, [on, seen]);
  const look = useAnimatedStyle(() => ({ opacity: seen.value }));
  return (
    <View testID={testID} style={[s.box, ring && s.line]}>
      <Animated.View aria-hidden style={look}><TurnText right style={s.text} color={left < 0 ? redOf(t) : left === 0 ? t.text : t.quiet}>{show === 'of' ? `${numberOf(t, used)} / ${numberOf(t, max)}` : ring ? numberOf(t, left) : say(left)}</TurnText></Animated.View>
      {ring && <Ring part={used / max} />}
      <View accessibilityLiveRegion="polite" style={s.said}><Text style={{ fontFamily: t.font }}>{on && loud ? say(left) : ''}</Text></View>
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
  box: { minHeight: 20, marginStart: 'auto' },
  line: { flexDirection: 'row', alignItems: 'center', gap: r(6) },
  text: { fontSize: 14, lineHeight: 20, fontWeight: '500', fontVariant: ['tabular-nums'] },
  said: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0.01 },
}));
