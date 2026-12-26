import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, ReduceMotion, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTheme, penOf } from './theme';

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

/** Three dots are lines without a length. They are nothing but their ends, so those stay, whatever the theme asks for. */
const capOf = (d: string, sharp: boolean) => (/[hv]-?0?\.0?1(?!\d)/.test(d) || !sharp ? 'round' : 'butt');

type SignProps = { d: string; size?: number; color?: string; fill?: string };
/** One sign, drawn with the line and the ends your theme asks for. */
export function Sign({ d, size = 22, color, fill = 'none' }: SignProps) {
  const t = useTheme();
  const sharp = t.ends === 'sharp';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={d} fill={fill} stroke={color ?? t.text} strokeWidth={penOf(t, size, d, color)} strokeLinecap={capOf(d, sharp)} strokeLinejoin={sharp ? 'miter' : 'round'} />
    </Svg>
  );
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
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Line animatedProps={line} d={d} stroke={color} strokeWidth={penOf(t, size, d, color)} strokeLinecap={capOf(d, sharp)} strokeLinejoin={sharp ? 'miter' : 'round'} strokeDasharray={[18, 18]} />
    </Svg>
  );
}

export function Spin({ color, size = 22 }: { color: string; size?: number }) {
  const t = useTheme();
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.value = withRepeat(withTiming(1, { duration: 800, easing: Easing.linear }), -1);
    return () => cancelAnimation(turn);
  }, [turn]);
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

// Keeps what was there for one more moment, so the old one can leave while the new one comes.
function useBefore<T>(now: T) {
  const [pair, set] = useState<{ now: T; old: T | null; n: number }>({ now, old: null, n: 0 });
  if (pair.now !== now) set({ now, old: pair.now, n: pair.n + 1 });
  return pair;
}

function Leaf({ out, still, children, shift, left }: { out?: boolean; still: boolean; shift: number; left?: boolean; children: React.ReactNode }) {
  const t = useTheme();
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    // Words go one after the other: two on top of each other can be read by nobody. Signs may cross.
    if (!still) p.value = out ? withTiming(1, { duration: shift ? 95 : 130 }) : withDelay(shift ? 60 : 0, withSpring(1, t.spring));
  }, [still, out, p, shift, t.spring]);
  const style = useAnimatedStyle(() => {
    const seen = out ? 1 - p.value : Math.min(1, p.value);
    const away = out ? p.value : 1 - p.value;
    return { opacity: seen, transform: [{ translateY: away * shift * (out ? -1 : 1) }, { scale: shift ? 1 : 1 - away * 0.5 }] };
  });
  return <Animated.View aria-hidden={out} style={[out && s.over, out && left && s.first, style]}>{children}</Animated.View>;
}

/** The old sign shrinks away while the new one grows in its place. */
export function SwapSign({ d, size = 22, color, fill }: SignProps) {
  const { now, old, n } = useBefore(d);
  return (
    <View style={{ width: size, height: size, pointerEvents: 'none' }}>
      {old && <Leaf key={`o${n}`} out still={false} shift={0}><Sign d={old} size={size} color={color} fill={fill} /></Leaf>}
      <Leaf key={n} still={n === 0} shift={0}><Sign d={now} size={size} color={color} fill={fill} /></Leaf>
    </View>
  );
}

/** Light that wanders through the letters of a word that is still at work. Still under reduced motion. */
export function Shimmer({ children, style, low = 0.45 }: { children: string; style?: StyleProp<TextStyle>; low?: number }) {
  const t = useTheme();
  const clock = useSharedValue(0);
  const letters = [...children];
  useEffect(() => {
    clock.value = 0;
    clock.value = withRepeat(withTiming(1, { duration: 1100 + letters.length * 35, easing: Easing.linear, reduceMotion: ReduceMotion.System }), -1);
    return () => cancelAnimation(clock);
  }, [clock, letters.length]);
  return (
    <View accessible accessibilityLabel={children} style={{ flexDirection: 'row' }}>
      {letters.map((x, i) => <Glint key={i} i={i} of={letters.length} low={low} clock={clock} style={[{ fontSize: 16, fontWeight: '500', color: t.text, fontFamily: t.font }, style]}>{x === ' ' ? '\u00a0' : x}</Glint>)}
    </View>
  );
}
function Glint({ children, i, of, low, clock, style }: { children: string; i: number; of: number; low: number; clock: SharedValue<number>; style: StyleProp<TextStyle> }) {
  const still = useReducedMotion();
  const glow = useAnimatedStyle(() => {
    // The band starts before the first letter and ends after the last, so there is a rest in between.
    const far = (clock.value * (of + 10) - 5 - i) / 3.2;
    return { opacity: still ? 1 : low + (1 - low) * Math.exp(-far * far) };
  });
  return <Animated.Text aria-hidden numberOfLines={1} maxFontSizeMultiplier={1.4} style={[style, glow]}>{children}</Animated.Text>;
}

type SwapTextProps = { children: string; /** The words are still at work. */ busy?: boolean; style?: TextStyle; /** Down instead of up, for a number that falls. */ down?: boolean; /** How dark the light gets between two waves, 0 to 1. */ low?: number; /** Keep it next to a sign instead of in the middle. */ left?: boolean; /** Every text it can show. Keeps the width, so nothing around it moves. */ hold?: string[] };
/** One line of text that rolls to the next. */
export function SwapText({ children, style, down, hold, busy, low, left }: SwapTextProps) {
  const t = useTheme();
  const { now, old, n } = useBefore(children);
  const look = [s.text, { color: t.text, fontFamily: t.font }, style];
  const line = (x: string, whole?: object) => <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[look, whole]}>{x}</Text>;
  const shift = down ? -14 : 14;
  return (
    <View style={{ alignItems: left ? 'flex-start' : 'center', justifyContent: 'center', flexShrink: 1, pointerEvents: 'none' }}>
      {hold?.map((x) => <View key={x} aria-hidden style={{ height: 0, overflow: 'hidden', opacity: 0 }}>{line(x)}</View>)}
      <View>
        {old !== null && <Leaf key={`o${n}`} out left={left} still={false} shift={shift}>{line(old, UNCUT)}</Leaf>}
        <Leaf key={n} still={n === 0} shift={shift}>{busy ? <Shimmer low={low} style={style}>{now}</Shimmer> : line(now)}</Leaf>
      </View>
    </View>
  );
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
const UNCUT = Platform.OS === 'web' ? ({ maxWidth: 'none', overflow: 'visible', whiteSpace: 'nowrap' } as object) : undefined;
const s = StyleSheet.create({
  first: { alignItems: 'flex-start' },
  over: { position: 'absolute', left: 0, right: 0, top: 0, alignItems: 'center' },
  text: { fontSize: 16, fontWeight: '500', textAlign: 'center' },
});
