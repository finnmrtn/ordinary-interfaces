import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from './theme';

/** Counts what a person sees as one: an accent, a flag, a family emoji. */
export function letters(text: string) {
  const Seg = (Intl as any)?.Segmenter;
  if (!Seg) return Array.from(text.normalize('NFC')).length;
  let n = 0;
  for (const _ of new Seg(undefined, { granularity: 'grapheme' }).segment(text)) n++;
  return n;
}

type Props = { value: string; max: number; /** Start to show it when this many are left. `max` shows it always. */ from?: number; /** `left` counts down, `of` says 12 / 80. */ show?: 'left' | 'of'; /** What a screen reader hears. */ say?: (left: number) => string };

/** Quiet until it matters. Near the end it counts, past the end it says by how much. */
export function CharacterCount({ value, max, from = Math.max(10, Math.round(max / 5)), show = 'left', say = (n) => (n < 0 ? `${-n} too many` : `${n} left`) }: Props) {
  const t = useTheme();
  const used = letters(value);
  const left = max - used;
  const on = left <= from;
  // Spoken at a few moments only, not after every key.
  const loud = left === from || left === 0 || left === -1;
  return (
    <View style={s.box}>
      <Text aria-hidden numberOfLines={1} maxFontSizeMultiplier={1.4} style={[s.text, { opacity: on ? 1 : 0, color: left < 0 ? t.danger : left === 0 ? t.text : t.quiet, fontFamily: t.font }]}>{show === 'of' ? `${used} / ${max}` : left}</Text>
      <View accessibilityLiveRegion="polite" style={s.said}><Text>{on && loud ? say(left) : ''}</Text></View>
    </View>
  );
}

const s = StyleSheet.create({
  box: { minHeight: 20, marginLeft: 'auto' },
  text: { fontSize: 14, lineHeight: 20, fontWeight: '500', fontVariant: ['tabular-nums'], textAlign: 'right' },
  said: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0.01 },
});
