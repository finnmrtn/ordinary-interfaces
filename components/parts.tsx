import React, { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View, type ColorValue, type LayoutChangeEvent, type ScrollViewProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, ReduceMotion, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useReducedMotion } from './calm';
import { Fading, penOf, useBefore, useDawn, useTheme, type Theme } from './theme';
import { farOf, useWay, type Way } from './way';
import { getComputedStyle } from './web';
import { AnimatedText, Text } from './words';

/** Signs the components need. All on a 24 grid. Pass your own path wherever an `icon` is asked for. */
export const SIGNS = {
  check: 'M6 12.5l4 4L18 8',
  dash: 'M7 12h10',
  cross: 'M7 7l10 10M17 7L7 17',
  plus: 'M12 5v14M5 12h14',
  down: 'M7 10l5 5 5-5',
  right: 'M5 12h13M12.5 6.500l5.500 5.500-5.500 5.500',
  copy: 'M9 9.500A1.500 1.500 0 0 1 10.500 8h7A1.500 1.500 0 0 1 19 9.500v8a1.500 1.500 0 0 1-1.500 1.500h-7A1.500 1.500 0 0 1 9 17.500zM15.500 5h-9A1.500 1.500 0 0 0 5 6.500V15',
  heart: 'M12 19.500S4.500 15 4.500 9.600A4.100 4.100 0 0 1 12 7.300a4.100 4.100 0 0 1 7.500 2.300C19.500 15 12 19.500 12 19.500z',
  star: 'M12 3.800l2.500 5.200 5.700.8-4.100 4 1 5.700L12 16.800l-5.100 2.700 1-5.700-4.100-4 5.700-.8z',
};

const SIDEWAYS = new Set<string>();
/** For a sign that points to a side, such as an arrow or "back": `icon={pointing('M14 6l-6 6 6 6')}`. From right to left it points to the other one. All other signs stay as they are. */
export const pointing = (d: string) => { SIDEWAYS.add(d); return d; };
pointing(SIGNS.right);

/**
 * The two ends of a line, for a style that moves. In a style that stands still `start` and `end` are enough. One that moves is written
 * straight into the page, and a browser knows these places only by their long names.
 */
export const SIDE = (Platform.OS === 'web' ? { start: 'insetInlineStart', end: 'insetInlineEnd', marginStart: 'marginInlineStart', marginEnd: 'marginInlineEnd' } : { start: 'start', end: 'end', marginStart: 'marginStart', marginEnd: 'marginEnd' }) as { start: 'start'; end: 'end'; marginStart: 'marginStart'; marginEnd: 'marginEnd' };
/** The four corners for a style that moves. A phone turns `start` round by itself. In a browser every name for it ends as the left one, whichever way one reads, so there they are named by where they are. */
export const cornersOf = (way: Way) => {
  const web = Platform.OS === 'web', a = !web ? 'Start' : way > 0 ? 'Left' : 'Right', b = !web ? 'End' : way > 0 ? 'Right' : 'Left';
  return { topStart: `borderTop${a}Radius`, topEnd: `borderTop${b}Radius`, bottomStart: `borderBottom${a}Radius`, bottomEnd: `borderBottom${b}Radius` } as const;
};

/** Three dots are lines without a length. They are nothing but their ends, so those stay, whatever the theme asks for. */
const capOf = (d: string, sharp: boolean) => (/[hv]-?0?\.0?1(?!\d)/.test(d) || !sharp ? 'round' : 'butt');

type SignProps = { d: string; size?: number; color?: string; fill?: string };
/** One sign, drawn with the line and the ends your theme asks for. */
/** Beside words that need all the room a sign keeps its size. */
const KEPT = { flexShrink: 0 } as const;
export function Sign({ d, size = 22, color, fill = 'none' }: SignProps) {
  const t = useTheme(), way = useWay();
  const sharp = t.ends === 'sharp';
  const sign = (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={KEPT}>
      <Path d={d} fill={fill} stroke={color ?? t.text} strokeWidth={penOf(t, size, d, color)} strokeLinecap={capOf(d, sharp)} strokeLinejoin={sharp ? 'miter' : 'round'} />
    </Svg>
  );
  return way < 0 && SIDEWAYS.has(d) ? <View style={{ transform: [{ scaleX: -1 }] }}>{sign}</View> : sign;
}

const Line = Animated.createAnimatedComponent(Path);
/** A tick or a dash that is drawn, not shown. */
export function Drawn({ d, on, size = 24, color, wait = 0 }: { d: string; on: boolean; size?: number; color: string; wait?: number }) {
  const t = useTheme();
  const p = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    p.value = on ? withDelay(wait + 50, withTiming(1, { duration: 200, easing: Easing.out(Easing.cubic) })) : withDelay(wait, withTiming(0, { duration: 90 }));
  }, [on, p, wait]);
  const line = useAnimatedProps(() => ({ strokeDashoffset: 18 * (1 - p.value), strokeOpacity: p.value > 0.02 ? 1 : 0 }));
  const sharp = t.ends === 'sharp';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={KEPT}>
      <Line animatedProps={line} d={d} stroke={color} strokeWidth={penOf(t, size, d, color)} strokeLinecap={capOf(d, sharp)} strokeLinejoin={sharp ? 'miter' : 'round'} strokeDasharray={[18, 18]} />
    </Svg>
  );
}

export function Spin({ color, size = 22, on = true }: { color: string; size?: number; /** Whether it turns. Once nobody sees it any more it can rest. */ on?: boolean }) {
  const t = useTheme();
  const turn = useSharedValue(0);
  useEffect(() => {
    // It goes on turning while it fades.
    if (!on) { const id = setTimeout(() => cancelAnimation(turn), 240); return () => clearTimeout(id); }
    turn.value = 0;
    turn.value = withRepeat(withTiming(1, { duration: 800, easing: Easing.linear }), -1);
    return undefined;
  }, [turn, on]);
  useEffect(() => () => cancelAnimation(turn), [turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 360}deg` }] }));
  return (
    <Animated.View style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 1 0 0-17" stroke={color} strokeOpacity={0.25} strokeWidth={penOf(t, size) * 1.06} />
        <Path d="M12 3.500a8.500 8.500 0 0 1 8.500 8.500" stroke={color} strokeWidth={penOf(t, size) * 1.06} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}

/** The ring, for as long as `on`. It comes and goes softly, where it stands. */
export function Working({ on, ...ring }: { on: boolean; color: string; size?: number }) {
  const [there, set] = useState(on), at = useSharedValue(on ? 1 : 0);
  if (on && !there) set(true);
  useEffect(() => { at.value = withTiming(on ? 1 : 0, { duration: on ? 160 : 110, reduceMotion: ReduceMotion.Never }, (ok) => { if (ok && !on) scheduleOnRN(set, false); }); }, [on, at]);
  const look = useAnimatedStyle(() => ({ opacity: at.value }));
  return there ? <Animated.View style={look}><Spin {...ring} /></Animated.View> : null;
}

// Only light changes. That stays when motion is turned off.
const FADE = { duration: 130, reduceMotion: ReduceMotion.Never };
/** One thing that comes, stands and leaves. `shift` is how far a word travels, a sign grows instead. */
function Leaf({ out, still, children, shift, late = shift ? 60 : 0, place }: { out?: boolean; still: boolean; shift: number; late?: number; place?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const t = useTheme(), calm = useReducedMotion();
  // 1 is before it came, 0 is there, -1 is gone.
  const at = useSharedValue(still ? 0 : 1);
  useEffect(() => {
    // Words go one after the other: two on top of each other can be read by nobody. A digit or the end of a word follows at once, or its place would be empty for a moment. Signs may cross.
    if (!out) { if (!still) at.value = calm ? withDelay(late, withTiming(0, FADE), ReduceMotion.Never) : withDelay(late, withSpring(0, t.spring)); }
    // One that has hardly come goes back the way it came, so it does not light up once more.
    else at.value = withTiming(at.value > 0.3 ? 1 : -1, calm ? FADE : { duration: shift ? 95 : 130 });
    // Only coming and going start a movement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [out]);
  const style = useAnimatedStyle(() => {
    const away = Math.abs(at.value);
    return { opacity: Math.max(0, 1 - away), transform: [{ translateY: calm ? 0 : at.value * shift }, { scale: shift || calm ? 1 : 1 - away * 0.5 }] };
  });
  return <Animated.View aria-hidden={out} style={[place, style]}>{children}</Animated.View>;
}

/** The old sign shrinks away while the new one grows in its place. */
export function SwapSign({ d, size = 22, color, fill }: SignProps) {
  const { now, old, n } = useBefore(d);
  return (
    <View style={{ width: size, height: size, pointerEvents: 'none' }}>
      {!!old && <Leaf key={n - 1} out still={false} shift={0} place={s.over}><Sign d={old} size={size} color={color} fill={fill} /></Leaf>}
      <Leaf key={n} still={n === 0} shift={0}><Sign d={now} size={size} color={color} fill={fill} /></Leaf>
    </View>
  );
}

/** Light that wanders through the letters of a word that is still at work. Still under reduced motion. */
export function Shimmer({ children, style, low = 0.45 }: { children: string; style?: StyleProp<TextStyle>; low?: number }) {
  const t = useTheme();
  const clock = useSharedValue(0), into = useSharedValue(0);
  const back = BACK.test(children), letters = WEB || [...children].every((x) => LOOSE.test(x) && !JOINED.test(x)) ? [...children] : children.split(/( )/);
  useEffect(() => {
    clock.value = 0;
    clock.value = withRepeat(withTiming(1, { duration: 1100 + letters.length * 35, easing: Easing.linear, reduceMotion: ReduceMotion.System }), -1);
    return () => cancelAnimation(clock);
  }, [clock, letters.length]);
  // It gets darker on the way, not at once.
  useEffect(() => { into.value = withTiming(1, { duration: 240 }); }, [into]);
  const look = [{ fontSize: 16, fontWeight: '500', color: t.text, fontFamily: t.font }, style] as StyleProp<TextStyle>;
  const lit = letters.map((x, i) => <Glint key={i} i={i} of={letters.length} low={low} clock={clock} into={into} style={WEB ? undefined : look}>{x === ' ' ? '\u00a0' : x}</Glint>);
  // A browser can light up letters inside one word, so they stay as close as the typeface wants them. A phone needs a box for each.
  if (WEB) return <Text accessible accessibilityLabel={children} numberOfLines={1} maxFontSizeMultiplier={1.4} style={look}>{lit}</Text>;
  return <View accessible accessibilityLabel={children} style={{ flexDirection: 'row', direction: back ? 'rtl' : 'ltr' }}>{lit}</View>;
}
function Glint({ children, i, of, low, clock, into, style }: { children: string; i: number; of: number; low: number; clock: SharedValue<number>; into: SharedValue<number>; style: StyleProp<TextStyle> }) {
  const still = useReducedMotion();
  const glow = useAnimatedStyle(() => {
    // The band starts before the first letter and ends after the last, so there is a rest in between.
    const far = (clock.value * (of + 10) - 5 - i) / 3.2;
    return { opacity: still ? 1 : 1 - into.value * (1 - low) * (1 - Math.exp(-far * far)) };
  });
  return <AnimatedText aria-hidden numberOfLines={WEB ? undefined : 1} maxFontSizeMultiplier={1.4} style={[style, glow]}>{children}</AnimatedText>;
}

const WEB = Platform.OS === 'web';
// Letters that stand by themselves, so a word can be parted between any two of them. In all other scripts it is only parted at a space.
const LOOSE = /[ -\u02ff\u0370-\u0482\u048a-\u058f\u05d0-\u05ea\u0620-\u064a\u0671-\u06d3\u1e00-\u1fff\u2010-\u2027\u2030-\u205e\u20a0-\u20bf\u3000-\u3098\u30a0-\u9fff\uac00-\ud7a3]/;
// They change their form with their neighbour, so they need a text they stand in together.
const JOINED = /[\u0600-\u08ff\ufb50-\ufefc]/;
/** Written from right to left, and from left to right. */
const BACK = /[\u0590-\u08ff\ufb1d-\ufefc]/, FORTH = /[A-Za-z\u00c0-\u058f\u3040-\u9fff\uac00-\ud7a3]/;

/**
 * How many letters two texts share at their start and at their end. With fewer than three they are two different words.
 * `most` is what stands still at this moment: what is on its way itself cannot be held on to.
 */
export function common(old: string, now: string, most: readonly number[] = [Infinity, Infinity]): [number, number] | null {
  const back = BACK.test(old + now);
  // Both directions in one line: its parts do not stand in the order they are written in.
  if (back && FORTH.test(old + now)) return null;
  const free = (x: string, i: number) => {
    const p = x[i - 1], q = x[i];
    return !p || !q || p === ' ' || q === ' ' || (LOOSE.test(p) && LOOSE.test(q) && (!back || (BACK.test(p) && BACK.test(q))));
  };
  const n = old.length, m = now.length;
  let a = 0, b = 0;
  while (a < Math.min(n, m, most[0]) && old[a] === now[a]) a++;
  while (a && !(free(old, a) && free(now, a))) a--;
  while (b < Math.min(n - a, m - a, most[1]) && old[n - 1 - b] === now[m - 1 - b]) b++;
  while (b && !(free(old, n - b) && free(now, m - b))) b--;
  return (now.slice(0, a) + now.slice(m - b)).replace(/ /g, '').length < 3 ? null : [a, b];
}

/** The whole text, of which only one part is seen. So every letter stands where it stands in the text, in any size and any script. */
const part = (x: string, from: number, to: number, all?: boolean) => (from || to < x.length ? [x.slice(0, from), x.slice(from, to), x.slice(to)].map((y, i) => (i === 1 || !y ? y : <Text key={i} style={all ? undefined : s.unseen}>{y}</Text>)) : x);

type Said = { now: string; old: string | null; n: number; /** The one that was put there without a movement. */ put: number; /** What the two have in common. */ cut: [number, number] | null; /** How the old one looked. */ was: TextStyle; over: boolean };
type SwapTextProps = { children: string; /** The words are still at work. */ busy?: boolean; style?: TextStyle; /** Down instead of up, for a number that falls. */ down?: boolean; /** How dark the light gets between two waves, 0 to 1. */ low?: number; /** Keep it next to a sign instead of in the middle. */ left?: boolean; /** Every text it can show. Keeps the width, so nothing around it moves. */ hold?: string[]; /** At rest it may take two lines. */ wrap?: boolean; /** The next words are just there, without a movement. */ still?: boolean; /** How far it grows with the text size of the device. */ most?: number; /** Between two different words the width goes along softly as well. For words with a sign beside them. */ glide?: boolean };
/**
 * One line of text that turns into the next. Letters both share at the start and at the end stay, and only
 * what is new between them rolls in: Copy grows into Copied. Two different words roll as a whole.
 */
export function SwapText({ children, style, down, hold, busy, low, left, wrap, still, most = 1.4, glide }: SwapTextProps) {
  const t = useTheme(), way = useWay(), calm = useReducedMotion(), own: TextStyle = { ...s.text, color: t.text, fontFamily: t.font, ...style };
  const [q, set] = useState<Said>({ now: children, old: null, n: 0, put: 0, cut: null, was: own, over: true });
  const last = useRef(own), tall = useRef(false), dawn = useDawn();
  if (q.now !== children) {
    const n = q.over && (still || tall.current) ? q.n : q.n + 1;
    if (still || tall.current) set({ now: children, old: null, n, put: n, cut: null, was: own, over: true });
    else set({ now: children, old: q.now, n, put: q.put, cut: calm ? null : common(q.now, children, q.over ? undefined : q.cut ?? [0, 0]) ?? (glide && q.now && children ? [0, 0] : null), was: dawn ? { ...last.current, color: own.color } : last.current, over: false });
  } else if (dawn && q.was.color !== own.color) set({ ...q, was: { ...q.was, color: own.color } });
  const moves = !q.over && !!q.cut, [a, b] = q.cut ?? [0, 0];
  const wide = useSharedValue(-1), open = useRef(false);
  const flow = useRef<any>(null), full = useRef<any>(null), gone = useRef<any>(null), got = useRef<Record<string, number>>({});
  const box = useAnimatedStyle(() => ({ width: wide.value < 0 ? 'auto' : wide.value }) as object);
  /** It stands in the width of the old one and glides into that of the new one. */
  const go = (from: number, to: number) => {
    if (!open.current) wide.value = from;
    open.current = true;
    wide.value = withSpring(to, t.spring);
  };
  /** One of the two has no room for its whole length. Then it is no word that grows, and in two lines nothing moves at all. */
  const plain = () => set((x) => (wrap ? { ...x, old: null, n: x.n + 1, put: x.n + 1, cut: null, over: true } : { ...x, cut: null }));
  useLayoutEffect(() => {
    got.current = {};
    if (!moves) { wide.value = -1; open.current = false; return; }
    if (!WEB) return;
    const px = (el: any) => parseFloat(getComputedStyle(el).width), to = px(full.current);
    if (open.current) { go(0, to); return; }
    const own = flow.current.firstChild, from = px(flow.current);
    own.data = q.now;
    const fits = px(flow.current) > to - 1 && from > px(gone.current) - 1;
    own.data = q.old;
    if (!fits) { plain(); return; }
    // In a place that gets narrower it stays one line.
    flow.current.style.whiteSpace = 'nowrap';
    go(from, to);
    // Only another word starts a movement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.n, moves]);
  // A phone says a moment later how wide they are. Until then the old one holds the place.
  const sized = (who: string) => (WEB || !moves ? undefined : (e: LayoutChangeEvent) => {
    const g = got.current;
    g[who] = e.nativeEvent.layout.width;
    if (open.current ? who !== 'full' : !(g.flow && g.full && g.gone)) return;
    if (!open.current && g.gone > g.flow + 1) plain(); else go(g.flow, g.full);
  });
  useEffect(() => { last.current = own; });
  useEffect(() => {
    if (q.over) return;
    const id = setTimeout(() => set((x) => (x.n === q.n ? { ...x, old: null, over: true } : x)), 500);
    return () => clearTimeout(id);
  }, [q.n, q.over]);

  const one = { numberOfLines: 1, maxFontSizeMultiplier: most };
  const shift = down ? -14 : 14, back = BACK.test(q.now), start = back ? s.fromRight : s.fromLeft, end = back ? s.fromLeft : s.fromRight;
  // A whole word leaves and comes in the middle, a part of one where its letters begin.
  const place = moves && a + b ? start : !left ? s.amid : way > 0 ? s.fromLeft : s.fromRight;
  const m = q.now.length, rest = { ...one, numberOfLines: wrap ? undefined : 1 };
  return (
    <View style={{ alignItems: left ? 'flex-start' : 'center', justifyContent: 'center', flexShrink: 1, pointerEvents: 'none' }}>
      {hold?.map((x, i) => <View key={i} aria-hidden style={{ height: 0, overflow: 'hidden', opacity: 0 }}><Text {...one} style={own}>{x}</Text></View>)}
      <Animated.View style={[SIDES, box]}>
        {moves && <View aria-hidden style={{ opacity: 0 }}><Text {...(WEB ? rest : one)} ref={flow} onLayout={sized('flow')} style={q.was}>{q.old}</Text></View>}
        {q.old !== null && <Leaf key={q.n - 1} out still={false} shift={shift} place={place}><Text {...one} ref={gone} onLayout={sized('gone')} style={[q.was, UNCUT]}>{part(q.old, a, q.old.length - b)}</Text></Leaf>}
        <Leaf key={q.n} still={q.n === q.put} shift={shift} late={(moves && a + b) || m < 2 ? 15 : 60} place={moves && place}>
          {busy && !moves ? <Shimmer low={low} style={style}>{q.now}</Shimmer> : <Inked {...(moves ? one : rest)} ref={full} onLayout={(e) => { sized('full')?.(e); tall.current = !!wrap && !moves && e.nativeEvent.layout.height > 1.6 * (style?.lineHeight ?? 21); }} style={[own, moves && UNCUT]}>{part(q.now, a, m - b, !moves)}</Inked>}
        </Leaf>
        {moves && a > 0 && <View aria-hidden style={start}><Inked {...one} from={q.was.color} style={[own, UNCUT]}>{part(q.now, 0, a)}</Inked></View>}
        {moves && b > 0 && <View aria-hidden style={end}><Inked {...one} from={q.was.color} style={[own, UNCUT]}>{part(q.now, m - b, m)}</Inked></View>}
      </Animated.View>
    </View>
  );
}
/** Text that takes on a new colour in a moment, not at once. `from` is a colour it had before it was here. */
export const Inked = forwardRef<any, TextProps & { from?: ColorValue }>(function Inked({ from, style, ...rest }, ref) {
  const to = (StyleSheet.flatten(style)?.color ?? '#000000') as string, was = useRef((from ?? to) as string), at = useRef(0), ink = useSharedValue(was.current), dawn = useDawn();
  useEffect(() => {
    // The ground below changes as well. Halfway both are alike, so the letters pass that point quickly and together with it. Turned round on the way it is near already.
    if (was.current === to) return;
    if (dawn) { was.current = to; ink.value = to; return; }
    const late = Date.now() - at.current < 200 ? 0 : 50;
    ink.value = typeof to === 'string' ? withDelay(late, withTiming(to, { duration: 80, reduceMotion: ReduceMotion.Never }), ReduceMotion.Never) : to;
    was.current = to; at.current = Date.now();
    // Only another colour starts it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, ink]);
  const dye = useAnimatedStyle(() => ({ color: ink.value }));
  return <AnimatedText ref={ref} {...rest} style={[style, dye]} />;
});

/** A sign that takes on a new colour in a moment, not at once. */
export function InkedSign(p: SignProps & { color: string }) {
  const { old, n } = useBefore(p.color, useDawn());
  return <View><Sign {...p} />{!!old && <Fading key={n}><Sign {...p} color={old} /></Fading>}</View>;
}

/** One Tab stop for a row of controls. The arrows move inside it. */
export function useRove(count: number) {
  const cells = useRef<({ focus?: () => void } | null)[]>([]);
  const [at, setAt] = useState(0);
  const go = (i: number) => {
    const next = (i + count) % count;
    setAt(next);
    cells.current[next]?.focus?.();
    return next;
  };
  return { at: Math.min(at, count - 1), setAt, go, hold: (i: number) => (el: unknown) => { cells.current[i] = el as { focus?: () => void } | null; } };
}

// A word that leaves may be longer than the one that comes. It keeps its whole length.
const UNCUT = WEB ? ({ maxWidth: 'none', overflow: 'visible', textWrap: 'nowrap' } as object) : undefined;
// As wide as what is in it, however narrow the place is. On a phone that takes a box with more room than any word needs.
const FREE = (WEB ? { width: 'max-content' } : { width: 2000 }) as ViewStyle;
// Left is left in here, also in an app that runs from right to left. In a browser it always is.
const SIDES: ViewStyle | undefined = WEB ? undefined : { direction: 'ltr' };
const s = StyleSheet.create({
  fromLeft: { position: 'absolute', top: 0, left: 0, alignItems: 'flex-start', ...FREE },
  fromRight: { position: 'absolute', top: 0, right: 0, alignItems: 'flex-end', ...FREE },
  unseen: { color: 'transparent' },
  over: { position: 'absolute', left: 0, right: 0, top: 0, alignItems: 'center' },
  amid: { position: 'absolute', top: 0, alignItems: 'center', ...(WEB ? { left: 0, right: 0 } : { left: '50%', marginLeft: -1000, width: 2000 }) },
  text: { fontSize: 16, fontWeight: '500', textAlign: 'center' },
});

// How much of the ground there is on the way in: a soft curve, so no line can be seen where it starts or ends.
const MELT = [[0, 1], [0.18, 0.93], [0.36, 0.76], [0.54, 0.5], [0.72, 0.23], [0.87, 0.06], [1, 0]];
const FROM = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const;
type Side = keyof typeof FROM;
/** Where something scrolls away under a head, a foot or an edge: it melts into the ground there, instead of being cut in half. `at` is the side it stands on, `color` the ground as a hex. */
export function Melt({ color, size = 24, at = 'top' }: { color: string; size?: number; at?: Side }) {
  const id = useId().replace(/:/g, ''), flat = at === 'left' || at === 'right', back = at === 'bottom' || at === 'right', box = { [flat ? 'width' : 'height']: size, [flat ? 'height' : 'width']: '100%', pointerEvents: 'none' } as object;
  if (Platform.OS === 'web') return <View aria-hidden style={[box, { backgroundImage: `linear-gradient(to ${FROM[at]}, ${MELT.map(([k, a]) => `${color}${Math.round(a * 255).toString(16).padStart(2, '0')} ${k * 100}%`).join(', ')})` } as object]} />;
  return (
    <View aria-hidden style={box}>
      <Svg width="100%" height="100%">
        <Defs><LinearGradient id={id} x1={flat && back ? '1' : '0'} y1={!flat && back ? '1' : '0'} x2={flat && !back ? '1' : '0'} y2={!flat && !back ? '1' : '0'}>{MELT.map(([k, a]) => <Stop key={k} offset={k} stopColor={color} stopOpacity={a} />)}</LinearGradient></Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** The soft ends as a mask, for what stands on a ground nobody knows. Say how much lies behind each end. Only a browser can do it. */
export function useSoft(melt = 24, flat?: boolean) {
  const [cut, setCut] = useState('00'), way = useWay();
  const say = useRef((before: number, after: number) => {
    // In four steps, so the edge gets soft on the way instead of at once.
    const much = (n: number) => Math.round(Math.max(0, Math.min(1, n / 16)) * 4);
    if (Platform.OS === 'web') setCut(`${much(before)}${much(after)}`);
  }).current;
  const mask = cut === '00' ? undefined : ({ maskImage: `linear-gradient(to ${flat ? (way > 0 ? 'right' : 'left') : 'bottom'}, rgba(0,0,0,${1 - +cut[0] / 4}), #000 ${melt}px, #000 calc(100% - ${melt}px), rgba(0,0,0,${1 - +cut[1] / 4}))` } as object);
  return [mask, say] as const;
}

type ScrollProps = ScrollViewProps & { /** What it stands on, as a hex. Left out, a browser masks the ends, which fits any ground, and a phone lets it run to the edge of the screen. */ ground?: string; /** How far the soft edge reaches. */ melt?: number; children?: React.ReactNode };
/** A ScrollView with soft ends. What goes on beyond an edge melts away there, and at the very start and the very end nothing does. */
export const Scroll = forwardRef<any, ScrollProps>(function Scroll({ ground, melt = 24, horizontal, style, onScroll, onLayout, onContentSizeChange, children, ...rest }, ref) {
  const at = useSharedValue(0), box = useSharedValue(0), all = useSharedValue(0), way = useWay();
  const first = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, at.value / 12)) }));
  const last = useAnimatedStyle(() => ({ opacity: box.value ? Math.max(0, Math.min(1, (all.value - box.value - at.value - 1) / 12)) : 0 }));
  const [mask, soft] = useSoft(melt, !!horizontal), size = useRef({ at: 0, box: 0, all: 0, moved: false });
  const look = (part: Partial<typeof size.current>) => {
    // On a phone nothing was scrolled until it says so.
    const q = Object.assign(size.current, part), far = horizontal && q.moved ? farOf(way, q.at, q.all, q.box) : q.at;
    at.value = far; box.value = q.box; all.value = q.all;
    if (!ground) soft(far, q.box ? q.all - q.box - far : 0);
  };
  const [a, z]: [Side, Side] = !horizontal ? ['top', 'bottom'] : way > 0 ? ['left', 'right'] : ['right', 'left'], ahead = horizontal ? { top: 0, bottom: 0, start: 0 } : { left: 0, right: 0, top: 0 }, behind = horizontal ? { top: 0, bottom: 0, end: 0 } : { left: 0, right: 0, bottom: 0 };
  return (
    <View style={[{ flexGrow: 0, flexShrink: 1, minHeight: 0 }, mask, style]}>
      <ScrollView
        ref={ref}
        horizontal={horizontal}
        scrollEventThrottle={16}
        {...rest}
        onScroll={(e) => { look({ at: e.nativeEvent.contentOffset[horizontal ? 'x' : 'y'], moved: true }); onScroll?.(e); }}
        onLayout={(e) => { look({ box: e.nativeEvent.layout[horizontal ? 'width' : 'height'] }); onLayout?.(e); }}
        onContentSizeChange={(w, h) => { look({ all: horizontal ? w : h }); onContentSizeChange?.(w, h); }}
      >
        {children}
      </ScrollView>
      {!!ground && <Animated.View style={[{ position: 'absolute', pointerEvents: 'none' }, ahead, first]}><Melt at={a} color={ground} size={melt} /></Animated.View>}
      {!!ground && <Animated.View style={[{ position: 'absolute', pointerEvents: 'none' }, behind, last]}><Melt at={z} color={ground} size={melt} /></Animated.View>}
    </View>
  );
});

/** A word in a sentence that can be pressed: its corner, the wash under a mouse, and its ground at rest and while its answers are open. FilterBuilder and SentenceForm draw it the same way. */
export const wordLook = (t: Theme, high: number, on: boolean, bare?: boolean) => ({ radius: Math.min(t.radius, high > 40 ? 14 : high > 30 ? 11 : 8), veil: `${t.text}0a`, ground: on ? `${t.text}1a` : bare ? 'transparent' : `${t.text}0c` });
