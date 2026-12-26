import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { penOf, useTheme } from './theme';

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
  const used = letters(value);
  const left = max - used;
  const on = left <= from;
  // Spoken at a few moments only, not after every key.
  const loud = left === from || left === 0 || left === -1;
  const ring = show === 'ring', pen = penOf(t, 20) * 1.15, round = 2 * Math.PI * 8.5;
  return (
    <View style={[s.box, ring && s.line]}>
      <Text aria-hidden numberOfLines={1} maxFontSizeMultiplier={1.4} style={[s.text, { opacity: on ? 1 : 0, color: left < 0 ? t.danger : left === 0 ? t.text : t.quiet, fontFamily: t.font }]}>{show === 'of' ? `${used} / ${max}` : ring ? left : say(left)}</Text>
      {ring && (
        <Svg aria-hidden width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Circle cx={12} cy={12} r={8.5} stroke={left < 0 ? t.danger : `${t.text}26`} strokeWidth={pen} />
          {left >= 0 && used > 0 && <Circle cx={12} cy={12} r={8.5} stroke={t.text} strokeWidth={pen} strokeLinecap="round" strokeDasharray={[(used / max) * round, round]} transform="rotate(-90 12 12)" />}
        </Svg>
      )}
      <View accessibilityLiveRegion="polite" style={s.said}><Text>{on && loud ? say(left) : ''}</Text></View>
    </View>
  );
}

const s = StyleSheet.create({
  box: { minHeight: 20, marginLeft: 'auto' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  text: { fontSize: 14, lineHeight: 20, fontWeight: '500', fontVariant: ['tabular-nums'], textAlign: 'right' },
  said: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0.01 },
});
