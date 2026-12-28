import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Platform, StyleSheet, Text as Plain, TextInput as Box, View, type LayoutChangeEvent, type StyleProp, type TextInputProps, type TextProps, type TextStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { useNeighbour } from './reach';
import { faceOf, textScale, upper, useTheme, wordOf, type Theme } from './theme';
import { ALIGN, figures, useWay } from './way';
import { document, getComputedStyle, type HTMLInputElement } from './web';

// All words of every part go through here, so one theme value reaches each of them: `fonts` picks the family for the
// weight, `grow` says how far they follow the text size of the phone. With neither of them set they pass straight on.

/** `held` keeps the limit of the part: on a cover, in a chart and in a badge the room is what it is. */
type Held = { held?: boolean };
type Spot = { ref?: React.Ref<any> };
type Said = Held & { style?: unknown; maxFontSizeMultiplier?: number | null; allowFontScaling?: boolean };
/** How heavy the words around these are, for a piece in the middle of them that does not say it. */
const Around = createContext<TextStyle['fontWeight']>(undefined);
/** Whether these words stand inside others. Then they take over their size. */
const Inside = createContext(false);

/** What the theme adds, or nothing. A part that holds its words to 1 has cells of its own and grows them itself, by `grown`. */
function useDress({ style, maxFontSizeMultiplier: own, allowFontScaling, held: fixed }: Said) {
  const t = useTheme(), around = useContext(Around), inside = useContext(Inside), scale = textScale();
  // A browser never lets words grow. Only a test that plays a phone with large text does. And Android keeps the words to their limit but not the lines they stand on, so there both are worked out here.
  const played = scale !== 1 && (textScale.played || android);
  if (!t.fonts && t.grow === undefined && !played) return null;
  const flat = (StyleSheet.flatten(style as StyleProp<TextStyle>) ?? {}) as TextStyle, add: { fontFamily?: string; fontWeight?: TextStyle['fontWeight']; fontSize?: number; lineHeight?: number } = {}, held = fixed || own === 1 || allowFontScaling === false;
  const weight = flat.fontWeight ?? around, limit = held ? own ?? (t.grow === undefined ? own : 1.2) : t.grow ?? own;
  // A family of yours that the theme does not know stays.
  if (t.fonts && (!flat.fontFamily || flat.fontFamily === t.font) && ('fontFamily' in flat || flat.fontWeight !== undefined || around === undefined)) Object.assign(add, faceOf(t, weight));
  if (played && own !== 1 && allowFontScaling !== false) {
    // Without a size of their own they are 14, or as large as what they stand in.
    const size = flat.fontSize ?? (inside ? undefined : 14), own1 = android ? textScale(size) : scale, k = limit ? Math.min(own1, limit) : own1;
    if (size) add.fontSize = size * k;
    if (flat.lineHeight) add.lineHeight = flat.lineHeight * k;
  }
  return { weight: t.fonts ? weight ?? '400' : undefined, props: { style: [style, add] as any, maxFontSizeMultiplier: limit ?? undefined, ...(played && android ? { allowFontScaling: false } : null) } };
}
/** One of the `words` of your theme without a name in it, for a button that shows it: "Show", out of "Show *". */
export const wordAlone = (t: Theme, key: keyof Theme['words']) => upper(t, wordOf(t, key).trim());
const alone = (x: React.ReactNode) => typeof x === 'string' || typeof x === 'number';

const web = Platform.OS === 'web', android = Platform.OS === 'android';
const FROM_START = { textAlign: ALIGN.start } as const, AS_WRITTEN = (web ? { writingDirection: 'ltr', unicodeBidi: 'isolate' } : { writingDirection: 'ltr' }) as TextStyle;
/** From right to left all words start at the right, also foreign ones: a browser would go by their letters. And figures keep their order. From left to right this is nothing. */
function useSide(style: unknown, says: React.ReactNode) {
  if (useWay() > 0) return undefined;
  return { style: [web && FROM_START, figures(Array.isArray(says) && says.every(alone) ? says.join('') : says) && AS_WRITTEN, style] as any };
}

export function Text({ held, ...given }: TextProps & Spot & Held) {
  const p = { ...given, ...useSide(given.style, given.children) }, d = useDress({ ...p, held });
  if (!d) return <Plain {...p} />;
  const words = <Plain {...p} {...d.props} />;
  if (alone(p.children)) return words;
  const all = <Inside.Provider value>{words}</Inside.Provider>;
  return d.weight === undefined ? all : <Around.Provider value={d.weight}>{all}</Around.Provider>;
}
export function AnimatedText({ held, ...given }: React.ComponentProps<typeof Animated.Text> & Spot & Held) {
  const p = { ...given, ...useSide(given.style, given.children as React.ReactNode) }, d = useDress({ ...(p as Said), held });
  if (!d) return <Animated.Text {...p} />;
  const words = <Animated.Text {...p} {...d.props} />;
  return alone(p.children as React.ReactNode) ? words : <Inside.Provider value>{words}</Inside.Provider>;
}
/** From right to left the free room of a field lies before a number or a foreign word, and a browser puts the cursor there. A press on it means the end, as it does from left to right. */
const toEnd = (e: any) => {
  const el = e.currentTarget as HTMLInputElement, look = getComputedStyle(el), n = el.value?.length;
  if (!n || el.tagName !== 'INPUT' || look.direction === 'rtl' || el.selectionStart !== 0 || el.selectionEnd !== 0) return;
  const c = document.createElement('canvas').getContext('2d')!;
  c.font = `${look.fontWeight} ${look.fontSize} ${look.fontFamily}`;
  const wide = c.measureText(el.value).width + n * (parseFloat(look.letterSpacing) || 0);
  if (e.nativeEvent.clientX < el.getBoundingClientRect().right - parseFloat(look.paddingRight) - wide) el.setSelectionRange(n, n);
};
/** `airy`: its box is a good deal larger than its words, so what stands next to it may reach over its empty edge. */
export function TextInput({ ref, airy, ...given }: TextInputProps & Spot & { airy?: boolean }) {
  const el = useRef<any>(null), hold = useCallback((x: any) => { el.current = x; if (typeof ref === 'function') return ref(x); if (ref) ref.current = x; }, [ref]);
  useNeighbour(el, !airy);
  const side = useSide(given.style, given.value), p = { ...given, ...side, ...(web && side ? ({ onClick: toEnd } as object) : {}) }, d = useDress(p);
  return d ? <Box ref={hold} {...p} {...d.props} /> : <Box ref={hold} {...p} />;
}

// No word breaks in two. A part whose words may run out of room asks here how wide the longest one is.

/** By how much words that may grow up to `most` are larger right now. */
export const grownBy = (t: Theme, most: number) => { if (most === 1) return 1; const limit = t.grow ?? most, scale = textScale(); return Math.max(1, limit ? Math.min(limit, scale) : scale); };
/** The smallest a part makes words so they fit: 11, and what is large because somebody asked for it stays at 14 or more. */
export const leastOf = (k: number) => Math.min(11, 14 / k);
/** What a line keeps together. It may end at a space, after a hyphen, and in scripts that write without spaces between any two letters. */
export const pieces = (x: string) => x.match(/[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff\u2e80-\u9fff\uac00-\ud7af\uf900-\uffef]|[^\s\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff\u2e80-\u9fff\uac00-\ud7af\uf900-\uffef-]+-*|-+/g) ?? [x];
/** Words, unseen and each on one line. That tells how much room it would like. */
export function Probes({ words, style, most, onWide }: { words: string[]; style: TextStyle; most: number; onWide: (word: string, wide: number) => void }) {
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={s.unseen}>
      {[...new Set(words)].map((x) => <View key={x} style={s.probe}><Text numberOfLines={1} maxFontSizeMultiplier={most} onLayout={(e) => onWide(x, Math.ceil(e.nativeEvent.layout.width))} style={style}>{x}</Text></View>)}
    </View>
  );
}
/** How wide the longest of these words is at the size of `style`. `asks` gets a rough guess, and only when it says yes they are measured. Draw the second thing somewhere inside. */
export function useLongest(all: string[], style: TextStyle & { fontSize: number }, most: number, asks: (about: number) => boolean): [number | undefined, React.ReactNode] {
  const t = useTheme(), [got, setGot] = useState<Record<string, number>>({});
  if (!asks(Math.max(...all.map((x) => x.length)) * style.fontSize * grownBy(t, most) * 0.66)) return [undefined, null];
  const each = all.map((x) => got[x]);
  return [each.every((x) => x !== undefined) ? Math.max(...each) : undefined, <Probes key="probes" words={all} most={most} style={style} onWide={(x, w) => setGot((m) => (m[x] === w ? m : { ...m, [x]: w }))} />];
}
/**
 * Words that nothing cuts once somebody asked for large text: they take the lines they need, and before their longest word would break in two all of them get a little smaller, never below 14.
 * At the usual size this is `Text` with its `numberOfLines`, or what `as` says. Give the box around it a `minHeight`, not a `height`. `says` is the plain text, where there are pieces inside. With `line` it stays one line, and only gets smaller. A single word in a box that is too narrow for it even then ends in dots.
 */
export function Whole({ as: Say = Text, says, line, ...given }: Omit<TextProps, 'style'> & Spot & { style?: unknown; as?: React.ElementType; says?: string; line?: boolean }) {
  const p = given as TextProps, plain = says ?? p.children;
  return useTheme().grown > 1 && typeof plain === 'string' ? <Fitted Say={Say} says={plain} line={line} {...p} /> : <Say {...p} />;
}
// Until a browser has said how much room there is and how long the words are, a word may break anywhere. Else it would push a box that hugs it as wide as itself, and nobody would learn that there is less.
const UNBROKEN = { overflowWrap: 'normal' } as object, ANYWHERE = { overflowWrap: 'anywhere' } as object;
function Fitted({ Say, says, line, children, style, numberOfLines, ...p }: TextProps & { Say: React.ElementType; says: string; line?: boolean }) {
  const t = useTheme(), most = p.maxFontSizeMultiplier ?? 1.4, { fontSize: size = 16, lineHeight, fontWeight, fontVariant, letterSpacing, padding, paddingHorizontal: side = padding, paddingStart = side, paddingEnd = side } = (StyleSheet.flatten(style) ?? {}) as TextStyle, air = (Number(paddingStart) || 0) + (Number(paddingEnd) || 0);
  const [wide, setWide] = useState(0), [long, probes] = useLongest(line ? [says] : pieces(says), { fontSize: size, fontWeight, fontVariant, letterSpacing, fontFamily: t.font }, most, (w) => !!wide && w > wide);
  // `most` 1 says that the size is the large one already.
  const least = most === 1 ? Math.min(14, size) : leastOf(grownBy(t, most)), one = line || (!!long && (wide / long) * size < least && pieces(says).length === 1), fine = long && long > wide + (web ? 1 : 0) ? Math.max(least, Math.floor((wide / long) * size * 4) / 4) : size;
  // A box that hugs its words gets a little narrower with them. That is no reason to make them smaller once more.
  const fit = (e: LayoutChangeEvent) => { const w = e.nativeEvent.layout.width - air; setWide((was) => (w < was && was - w <= 2 ? was : w)); p.onLayout?.(e); };
  return <>{probes}<Say {...p} numberOfLines={one ? 1 : undefined} onLayout={fit} style={[style, { minWidth: 0 }, web && (!wide || (probes && !long) ? ANYWHERE : fine > least && UNBROKEN), fine < size && { fontSize: fine, lineHeight: lineHeight && Math.round((lineHeight * fine) / size) }]}>{children}</Say></>;
}
/** Whether a row no longer has room for what stands in it, because somebody asked for large text. Then it becomes a column. `place` goes on the row, `piece(i)` on everything in it, `rest` is what the row holds besides, and `words` say when to look again. */
export function useColumn(words: string, rest: number) {
  const big = useTheme().grown > 1, [tight, setTight] = useState(''), seen = useRef({ wide: 0, each: [] as number[], need: 0 }).current, down = big && tight === words;
  const ask = () => { if (!down) seen.need = seen.each.reduce((a, b) => a + b, rest); setTight(seen.need > seen.wide + 1 ? words : ''); };
  return {
    down,
    place: big ? (e: LayoutChangeEvent) => { seen.wide = e.nativeEvent.layout.width; ask(); } : undefined,
    piece: (i: number) => (big && !down ? (e: LayoutChangeEvent) => { seen.each[i] = e.nativeEvent.layout.width; if (seen.wide) ask(); } : undefined),
    /** On each thing in the row: it says how much room it really wants. */
    whole: big && !down ? { flexShrink: 0 } : undefined,
  };
}
/** How high things really are, by name, for a list that puts its rows at places it works out. Only measured once somebody asked for large text, otherwise there is nothing in it. What comes second goes on what is in the row. */
export function useHeights(): [Record<string, number>, (id: string) => ((e: LayoutChangeEvent) => void) | undefined] {
  const big = useTheme().grown > 1, [all, setAll] = useState<Record<string, number>>({});
  return [big ? all : {}, (id) => (big ? (e) => { const h = Math.ceil(e.nativeEvent.layout.height); setAll((m) => (m[id] === h ? m : { ...m, [id]: h })); } : undefined)];
}
const s = StyleSheet.create({
  unseen: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, overflow: 'hidden', opacity: 0, pointerEvents: 'none' },
  probe: { position: 'absolute', left: 0, top: 0, width: 2000, flexDirection: 'row' },
});
