import React, { createContext, useContext } from 'react';
import { StyleSheet, Text as Plain, TextInput as Box, type StyleProp, type TextInputProps, type TextProps, type TextStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { faceOf, textScale, useTheme } from './theme';

// All words of every part go through here, so one theme value reaches each of them: `fonts` picks the family for the
// weight, `grow` says how far they follow the text size of the phone. With neither of them set they pass straight on.

/** `held` keeps the limit of the part: on a cover, in a chart and in a badge the room is what it is. */
type Held = { held?: boolean };
type Spot = { ref?: React.Ref<any> };
type Said = Held & { style?: unknown; maxFontSizeMultiplier?: number | null; allowFontScaling?: boolean };
/** How heavy the words around these are, for a piece in the middle of them that does not say it. */
const Around = createContext<TextStyle['fontWeight']>(undefined);

/** What the theme adds, or nothing. A part that holds its words to 1 has cells of its own and grows them itself, by `grown`. */
function useDress({ style, maxFontSizeMultiplier: own, allowFontScaling, held: fixed }: Said) {
  const t = useTheme(), around = useContext(Around), scale = textScale();
  // A browser never lets words grow. Only a test that plays a phone with large text does.
  const played = scale !== 1 && textScale.played;
  if (!t.fonts && t.grow === undefined && !played) return null;
  const flat = (StyleSheet.flatten(style as StyleProp<TextStyle>) ?? {}) as TextStyle, add: { fontFamily?: string; fontWeight?: TextStyle['fontWeight']; fontSize?: number; lineHeight?: number } = {}, held = fixed || own === 1 || allowFontScaling === false;
  const weight = flat.fontWeight ?? around, limit = held ? own ?? (t.grow === undefined ? own : 1.2) : t.grow ?? own;
  // A family of yours that the theme does not know stays.
  if (t.fonts && (!flat.fontFamily || flat.fontFamily === t.font) && ('fontFamily' in flat || flat.fontWeight !== undefined || around === undefined)) Object.assign(add, faceOf(t, weight));
  if (played && own !== 1 && allowFontScaling !== false) {
    const k = limit ? Math.min(scale, limit) : scale;
    if (flat.fontSize) add.fontSize = flat.fontSize * k;
    if (flat.lineHeight) add.lineHeight = flat.lineHeight * k;
  }
  return { weight: t.fonts ? weight ?? '400' : undefined, props: { style: [style, add] as any, maxFontSizeMultiplier: limit ?? undefined } };
}
const alone = (x: React.ReactNode) => typeof x === 'string' || typeof x === 'number';

export function Text({ held, ...p }: TextProps & Spot & Held) {
  const d = useDress({ ...p, held });
  if (!d) return <Plain {...p} />;
  const words = <Plain {...p} {...d.props} />;
  return d.weight === undefined || alone(p.children) ? words : <Around.Provider value={d.weight}>{words}</Around.Provider>;
}
export function AnimatedText({ held, ...p }: React.ComponentProps<typeof Animated.Text> & Spot & Held) {
  const d = useDress({ ...(p as Said), held });
  return d ? <Animated.Text {...p} {...d.props} /> : <Animated.Text {...p} />;
}
export function TextInput(p: TextInputProps & Spot) {
  const d = useDress(p);
  return d ? <Box {...p} {...d.props} /> : <Box {...p} />;
}
