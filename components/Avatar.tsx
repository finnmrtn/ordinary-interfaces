import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { Fit } from './fit';
import { apart, seen as readable, useTheme, wordOf } from './theme';
import { Text } from './words';

type Props = Fit & { name: string; /** A picture. The letters stay until it is really there. */ src?: string; size?: number; shape?: 'round' | 'soft'; /** Is this person here? */ here?: 'on' | 'away'; /** Its ground, light or dark: the letters go with it. Without it, the name decides, and it is always the same one. */ color?: string; /** The name already stands next to it. */ quiet?: boolean };

/** The letters of a name in any script. One sign where one is enough, never half an emoji. */
export function initials(name: string, locale?: string) {
  const cut = (w: string): string => {
    const Seg = (Intl as any).Segmenter;
    return (Seg ? [...new Seg().segment(w)][0]?.segment : [...w][0]) ?? '';
  };
  const words = name.trim().split(/[\s-]+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).map((w) => w.replace(/^[^\p{L}\p{N}]+/u, ''));
  if (!words.length) return cut(name.trim()) || '?';
  // Chinese, Japanese and Korean names are known by one sign.
  if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(words[0])) return cut(words[0]);
  return (words.length > 1 ? cut(words[0]) + cut(words[words.length - 1]) : cut(words[0])).toLocaleUpperCase(locale);
}

/** #rrggbb out of every way to write a colour in numbers. One with a name stays unknown. */
const hexOf = (color: string) => {
  const short = /^#([\da-f])([\da-f])([\da-f])[\da-f]?$/i.exec(color), rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/.exec(color);
  return /^#[\da-f]{6}/i.exec(color)?.[0] ?? (short ? `#${short.slice(1).map((x) => x + x).join('')}` : rgb ? `#${rgb.slice(1).map((x) => Math.min(255, Number(x)).toString(16).padStart(2, '0')).join('')}` : undefined);
};
/** The letters on it: dark or white, whichever the eye reads better there. Strict holds them to 4.5 to 1. */
const inkOn = (ground: string, strict: boolean) => {
  const hex = hexOf(ground);
  if (!hex) return '#232322';
  return strict ? ['#232322', '#ffffff'].find((x) => apart(x, hex) >= 4.5) ?? '#000000' : readable('#ffffff', hex) > readable('#232322', hex) ? '#ffffff' : '#232322';
};

/** Someone, as a picture or as letters. A picture that is broken or late is never seen as a hole. */
export function Avatar({ name, src, size = 44, shape = 'round', here, color, quiet, testID, accessibilityHint }: Props) {
  const t = useTheme();
  const { sky, pink, sun, mint, coral } = t.pop, all = [sky, pink, sun, mint, coral];
  const ground = color ?? all[[...name].reduce((n, c) => (n * 31 + (c.codePointAt(0) ?? 0)) >>> 0, 7) % all.length];
  const [ok, setOk] = useState('');
  const p = useSharedValue(0);
  const seen = !!src && ok === src;
  useEffect(() => { p.value = seen ? withTiming(1, { duration: 200 }) : 0; }, [seen, p]);
  // Once the picture stands there, what was behind it goes. Otherwise a hair of its colour would show around the edge.
  const [full, setFull] = useState('');
  useEffect(() => { if (!seen) return; const id = setTimeout(() => setFull(src!), 260); return () => clearTimeout(id); }, [seen, src]);
  const bare = seen && full === src;
  const fade = useAnimatedStyle(() => ({ opacity: p.value }));
  const r = shape === 'round' ? size / 2 : Math.min(t.radius, size * 0.3), dot = Math.max(9, Math.round(size * 0.26));
  // Two letters need room. A small one shows the first and keeps it large enough to read.
  const text = initials(size < 34 ? name.trim().split(/[\s-]+/)[0] : name, t.locale);
  return (
    <View testID={testID} accessibilityHint={accessibilityHint} accessible={!quiet} aria-hidden={quiet} accessibilityRole="image" accessibilityLabel={`${name}${here ? (here === 'on' ? `, ${wordOf(t, 'here')}` : `, ${wordOf(t, 'away')}`) : ''}`} style={{ width: size, height: size }}>
      <View style={[s.face, { borderRadius: r, backgroundColor: bare ? 'transparent' : ground }]}>
        {!bare && <Text aria-hidden numberOfLines={1} allowFontScaling={false} style={{ fontSize: Math.round(size * (text.length > 1 ? 0.35 : size < 34 ? 0.48 : 0.42)), fontWeight: '600', letterSpacing: -0.2, color: inkOn(ground, t.strict), fontFamily: t.font }}>{text}</Text>}
        {!!src && <Animated.View style={[StyleSheet.absoluteFill, fade]}><Image source={{ uri: src }} onLoad={() => setOk(src)} onError={() => setOk('')} style={{ width: size, height: size }} /></Animated.View>}
      </View>
      {!!here && (
        <View aria-hidden style={[s.dot, { width: dot, height: dot, borderRadius: dot / 2, end: shape === 'round' ? size * 0.02 : -3, bottom: shape === 'round' ? size * 0.02 : -3, backgroundColor: here === 'on' ? t.good : t.surface, boxShadow: `0 0 0 2px ${t.surface}` }]}>
          {here === 'away' && <View style={{ flex: 1, margin: 1, borderRadius: dot, borderWidth: 2, borderColor: t.quiet }} />}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({ face: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, dot: { position: 'absolute' } });
