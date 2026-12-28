import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';
import { useReducedMotion } from './calm';
import type { Fit } from './fit';
import { gain, penOf, toned, useTheme, type Theme } from './theme';
import { lettersOf, runs } from './way';
import { Text } from './words';

/** A change of light only. It stays when motion is turned off, everything that travels does not. */
export const fade = (duration: number) => { 'worklet'; return { duration, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.Never }; };

/** Your red as words. One that is too dark at night, or too light by day, takes on some of the text until it can be read. `on` is what they stand on, if that is not the page. */
export const redOf = (t: Theme, on = t.surface) => toned({ ...t, surface: on }, 'danger', 'plain').ink;

type One<T> = T & { id: number; on: boolean };
/** What is there now, and what is still on its way out. Something that comes back while it leaves turns round. */
function useTurns<T extends { key: string }>(now: T, still?: boolean): [One<T>[], (id: number) => void] {
  const [list, set] = useState<One<T>[]>(() => [{ ...now, id: 0, on: true }]);
  const top = list.find((x) => x.on)!, last = useRef(now);
  if (top.key !== now.key && still) set([{ ...now, id: top.id, on: true }]);
  else if (top.key !== now.key) {
    // The old one leaves as it was seen last, not as it came.
    const back = list.find((x) => x.key === now.key), was = last.current;
    set([...list.filter((x) => x !== back).map((x) => ({ ...x, ...(x.on && was.key === x.key ? was : {}), on: false })), { ...now, id: back ? back.id : Math.max(...list.map((x) => x.id)) + 1, on: true }]);
  }
  last.current = now;
  const gone = useCallback((id: number) => set((was) => was.filter((x) => x.id !== id || x.on)), []);
  return [list.map((x) => (x.on && x.key === now.key ? { ...x, ...now } : x)), gone];
}

/** One of them. It comes from one side, stands, and leaves to the other. Wherever it is, it can go back. */
function Turn({ on, first, far, late = 0, over, gone, children }: { on: boolean; first: boolean; far: number; /** Waits for the old one to be out of the way. */ late?: number; over: object; gone: () => void; children: React.ReactNode }) {
  const calm = useReducedMotion(), t = useTheme();
  // It leaves as wide as it was. The place it had may be gone already.
  const at = useSharedValue(first ? 0 : 1), wide = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (on) at.value = calm ? withTiming(0, fade(160)) : withDelay(first ? 0 : late, withSpring(0, t.spring));
    else at.value = withTiming(-1, fade(late ? 80 : 160), (done) => { if (done) scheduleOnRN(gone); });
    // Only coming and going start a movement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);
  const style = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - Math.abs(at.value)), transform: [{ translateY: calm ? 0 : at.value * far }] }));
  return <Animated.View aria-hidden={!on} onLayout={(e) => { if (on) wide.current = Math.ceil(e.nativeEvent.layout.width) + 1; }} style={[!on && over, !on && { width: wide.current }, style]}>{children}</Animated.View>;
}

const NUMBER = /(\d+(?:[.,\u2019\u00a0\u202f]\d+)*)/;
/** The sentence without its numbers. Two that share it are the same sentence, only its digits have changed. */
const bones = (x: string) => x.split(NUMBER).map((y, i) => (i % 2 ? '#' : y)).join('');
const value = (x: string) => Number((x.match(NUMBER)?.[0] ?? '').replace(/\D/g, ''));

type TurnTextProps = { children: string; style?: TextStyle; color?: string; /** It holds on to the end of the line. */ right?: boolean; /** It may take more than one line. */ wrap?: boolean; /** Set in from the start, for a sign in front. */ inset?: number; /** The next words are just there, for a number that counts along. */ still?: boolean };
/**
 * Words that turn into other words in the same place. When only a number in them has changed, the
 * words stay where they are and the digits that are different roll. All of it can be turned round halfway.
 */
export function TurnText({ children, style, color, right, wrap, still, inset = 0 }: TurnTextProps) {
  const t = useTheme();
  const [list, gone] = useTurns({ key: `${inset}${bones(children)}`, text: children, color: color ?? t.text, inset }, still);
  return (
    <View style={{ flexShrink: 1, minWidth: 0, alignItems: right ? 'flex-end' : 'stretch' }}>
      {list.map((x) => (
        <Turn key={x.id} on={x.on} first={x.id === 0} far={6} late={24} over={right ? s.overRight : wrap ? s.overWide : s.over} gone={() => gone(x.id)}>
          <Words text={x.text} still={still} wrap={wrap} right={right} face={[s.text, { fontFamily: t.font }, style, { color: x.color, marginStart: x.inset }]} />
        </Turn>
      ))}
    </View>
  );
}

function Words({ text, face, wrap, right, still }: { text: string; face: any; wrap?: boolean; right?: boolean; still?: boolean }) {
  const [was, setWas] = useState({ text, up: true, moved: false, from: text });
  if (was.text !== text) setWas({ text, up: value(text) >= value(was.text), moved: !still, from: still ? text : was.text });
  const [tall, setTall] = useState(false);
  const line = (StyleSheet.flatten(face).lineHeight as number) ?? 20;
  const rolls = was.moved && !tall;
  if (!text) return null;
  // The sentence itself is always there: it gives the room and is what gets read out. The digits roll on top of it.
  return (
    <View>
      <Text numberOfLines={wrap ? undefined : 1} maxFontSizeMultiplier={1.4} onLayout={wrap ? (e) => setTall(e.nativeEvent.layout.height > line * 1.5) : undefined} style={[face, rolls && { opacity: 0 }]}>{text}</Text>
      {rolls && (
        <View aria-hidden style={[s.roll, right ? { end: 0 } : { start: StyleSheet.flatten(face).marginStart as number }]}><View {...runs(lettersOf(text), s.row)}>
          {text.split(NUMBER).map((x, i) => (i % 2 ? <Digits key={i} text={x} from={was.from.split(NUMBER)[i] ?? x} up={was.up} face={[face, s.bare]} line={line} /> : x ? <Text key={i} maxFontSizeMultiplier={1.4} style={[face, s.bare]}>{x.replace(/^ | $/g, '\u00a0')}</Text> : null))}
        </View></View>
      )}
    </View>
  );
}

/** Digits are known by their place from the right, so 1,250 becomes 12,505 without the comma moving. */
function Digits({ text, from, up, face, line }: { text: string; /** What stood there before, for the first time it moves. */ from: string; up: boolean; face: any; line: number }) {
  const [slots, set] = useState(() => [...from].reverse().map((char, at) => ({ at, char, on: true, first: true })));
  const [seen, setSeen] = useState(from), [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (ready && seen !== text) {
    setSeen(text);
    const now = [...text].reverse();
    set([...now.map((char, at) => ({ at, char, on: true, first: slots.find((x) => x.at === at)?.first ?? false })), ...slots.filter((x) => x.at >= now.length).map((x) => ({ ...x, on: false }))]);
  }
  return <>{[...slots].reverse().map((x) => <Slot key={x.at} {...x} up={up} face={face} line={line} gone={() => set((was) => was.filter((y) => y.at !== x.at || y.on))} />)}</>;
}

function Slot({ char, on, first, up, face, line, gone }: { char: string; on: boolean; first: boolean; up: boolean; face: any; line: number; gone: () => void }) {
  const t = useTheme();
  const [list, away] = useTurns({ key: char });
  const wide = useSharedValue(0), room = useSharedValue(first ? 1 : 0);
  useEffect(() => { room.value = on ? withSpring(1, { ...t.spring, overshootClamping: true }) : withTiming(0, { duration: 160 }, (done) => { if (done) scheduleOnRN(gone); }); /* Only coming and going start a movement. */ /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [on]);
  const style = useAnimatedStyle(() => (room.value >= 1 ? { width: 'auto', opacity: 1 } : { width: wide.value * room.value, opacity: room.value }) as object);
  return (
    <Animated.View style={[{ height: line + gain(t, line), alignItems: 'flex-start' }, style]}>
      {list.map((x) => (
        <Turn key={x.id} on={x.on} first={x.id === 0} far={(up ? 1 : -1) * line * 0.62} over={s.over} gone={() => away(x.id)}>
          <Text numberOfLines={1} maxFontSizeMultiplier={1.4} onLayout={(e) => { if (x.on) wide.value = e.nativeEvent.layout.width; }} style={face}>{x.key}</Text>
        </Turn>
      ))}
    </Animated.View>
  );
}

const Line = Animated.createAnimatedComponent(Path);
/** One small solid sign. The mark in it is redrawn when wrong turns into right, the sign itself stays. */
function Mark({ on, right, red }: { on: boolean; right: boolean; red: string }) {
  const t = useTheme(), calm = useReducedMotion();
  const there = useSharedValue(on ? 1 : 0), good = useSharedValue(right ? 1 : 0), beat = useSharedValue(1);
  const [last, setLast] = useState(right), [seen, setSeen] = useState(on);
  if (on && last !== right) setLast(right);
  if (on && !seen) setSeen(true);
  useEffect(() => { there.value = on ? (calm ? withTiming(1, fade(140)) : withSpring(1, t.bounce)) : withTiming(0, fade(calm ? 140 : 90), (done) => { if (done) scheduleOnRN(setSeen, false); }); }, [on, there, calm, t.bounce]);
  useEffect(() => {
    good.value = withTiming(last ? 1 : 0, fade(220));
    if (last && !calm) { beat.value = 0.86; beat.value = withSpring(1, t.bounce); }
  }, [last, good, beat, calm, t.bounce]);
  const { good: green } = t, cap = t.ends === 'sharp' ? 'square' : 'round', pen = Math.min(2.8, Math.max(2.4, penOf(t, 16)));
  // The new colour fills the sign from its middle. Red blended into green would be brown on the way.
  const fill = useAnimatedStyle(() => ({ opacity: calm ? good.value : good.value > 0 ? 1 : 0, transform: [{ scale: calm ? 1 : Math.min(1, good.value * 1.6) }] }));
  const disc = useAnimatedStyle(() => ({ opacity: Math.min(1, there.value * 1.4), transform: [{ scale: calm ? 1 : (0.5 + there.value * 0.5) * beat.value }] }));
  const call = useAnimatedProps(() => ({ strokeOpacity: Math.max(0, 1 - good.value * 2.5) }));
  const tick = useAnimatedProps(() => ({ strokeDashoffset: calm ? 0 : 13 * (1 - Math.max(0, good.value * 1.5 - 0.5)), strokeOpacity: good.value > 0.34 ? (calm ? good.value : 1) : 0 }));
  if (!seen) return null;
  return (
    <Animated.View aria-hidden style={[s.mark, { backgroundColor: red }, disc]}>
      <Animated.View style={[s.fill, { backgroundColor: green }, fill]} />
      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" style={s.ink}>
        <Line animatedProps={call} d="M12 7v5.500M12 16.600h.010" stroke={t.surface} strokeWidth={pen} strokeLinecap={cap} />
        <Line animatedProps={tick} d="M7.700 12.400l3 3 5.600-6.200" stroke={t.surface} strokeWidth={pen} strokeLinecap={cap} strokeLinejoin={cap === 'square' ? 'miter' : 'round'} strokeDasharray={[13, 13]} />
      </Svg>
    </Animated.View>
  );
}

type Props = Fit & {
  /** What is wrong and how to fix it. Empty while all is well. */
  children?: string;
  /** Shown while nothing is wrong. */
  hint?: string;
  /** Said instead of the hint once it is right. */
  good?: string;
  /** Keep this many lines free, so nothing below moves. */
  lines?: number;
  /** A sign in front of the reason. */
  sign?: boolean;
  /** Air above it, only while it says something. */
  gap?: number;
  nativeID?: string;
};

/**
 * The line under a field. Hint, reason and the word that it is right are one line that turns from
 * one into the other in its place. The reason is read out once.
 */
export function FieldError({ children, hint, good, lines = 1, sign = true, gap = 0, nativeID, testID }: Props) {
  const t = useTheme();
  const kind = children ? 'bad' : good ? 'good' : 'hint', text = children || good || hint || '';
  // The sign wears the red of the words, so the two are one. Only a red that gives up in favour of the text stays in the sign.
  const marked = sign && kind !== 'hint', { size, weight } = t.hintText, line = size + 6, red = redOf(t);
  return (
    <View testID={testID} nativeID={nativeID} accessibilityLiveRegion={children ? 'polite' : 'none'} style={s.box}>
      <Room style={{ minHeight: lines * (line + gain(t, line)), paddingTop: text ? gap : 0 }}>
        <TurnText wrap style={{ fontSize: size, lineHeight: line, fontWeight: weight }} inset={marked ? 21 : 0} color={kind === 'bad' ? red : kind === 'good' ? t.goodText : t.quiet}>{text}</TurnText>
        {sign && <View aria-hidden style={[s.sign, { top: gap, height: line + gain(t, line) }]}><Mark on={marked} right={kind === 'good'} red={red === t.text ? t.danger : red} /></View>}
      </Room>
    </View>
  );
}

/** Has the height of what is in it, and gets there smoothly when that changes. What is in it is there at once. */
export function Room({ children, style, clip, still }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; /** Shows only as much as there is room for, so words of two lines never lie on what comes below. */ clip?: boolean; /** Takes a new height without a movement, as long as nobody is at work in it. */ still?: boolean }) {
  const t = useTheme(), calm = useReducedMotion(), h = useSharedValue(-1);
  const room = useAnimatedStyle(() => (h.value < 0 ? {} : { height: h.value }));
  return (
    <Animated.View style={[clip && { overflow: 'hidden' }, room]}>
      <View onLayout={(e) => { const to = e.nativeEvent.layout.height; h.value = h.value < 0 || calm || still ? to : withSpring(to, { ...t.spring, overshootClamping: true }); }} style={style}>{children}</View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  box: { flexShrink: 1, minWidth: 0 },
  text: { fontSize: 14, lineHeight: 20, fontVariant: ['tabular-nums'] },
  roll: { position: 'absolute', top: 0 },
  row: { flexDirection: 'row' },
  bare: { marginStart: 0 },
  over: { position: 'absolute', start: 0, top: 0 },
  // Where the line stands in the middle, as below a code, it has to leave from the middle as well.
  overWide: { position: 'absolute', alignSelf: 'center', top: 0 },
  overRight: { position: 'absolute', end: 0, top: 0 },
  sign: { position: 'absolute', start: 0, justifyContent: 'center', pointerEvents: 'none' },
  fill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 7 },
  ink: { position: 'relative' },
  mark: { width: 14, height: 14, marginStart: 0.5, borderRadius: 7, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
