import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { within, type Fit } from './fit';
import { Sign, SIGNS } from './parts';
import { ground, inline, light, numberOf, Press, tallOf, tick, useTheme, webKeys, wordOf, type Look, type Theme } from './theme';
import { clearTimeout } from './web';
import { lettersOf, runs, useWay } from './way';
import { AnimatedText, Text } from './words';

type Props = Fit & { value: number; onChange: (value: number) => void; min?: number; max?: number; /** How far one press goes. */ step?: number; small?: boolean; /** How large the number is. Without it 26, or 20 on a small one. */ size?: number; /** Its ground. Without it, the one from your theme. */ look?: Look; label: string; /** What its two buttons are called. Without it they are Fewer and More of the label. */ names?: [less: string, more: string]; /** What the number says for the ear. Without it the label comes first: Reminder, 2 days. */ says?: string; /** What is counted, behind the number and read out with it: one word, one and many, or your own. */ unit?: string | [one: string, many: string] | ((value: number) => string); /** Someone wants to go on where it ends, so you can say why it does. */ onLimit?: (end: 'min' | 'max') => void };

const MINUS = 'M5.500 12h13', /** Between the number and its unit. */ GAP = 6;

export function Stepper({ value, onChange, min = 0, max = 99, step = 1, small = false, size: own, look, label, names, says, unit, onLimit, testID, accessibilityHint }: Props) {
  const t = useTheme(look), way = useWay();
  const now = useRef(value);
  now.current = value;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const push = useSharedValue(0);
  const lean = useAnimatedStyle(() => ({ transform: [{ translateX: way * push.value }] }));

  const move = (by: number) => {
    const next = Math.min(max, Math.max(min, now.current + by * step));
    if (next === now.current) {
      stop();
      tick('limit');
      // At the limit the number leans against it instead of doing nothing.
      push.value = withSequence(withTiming(by * 5, { duration: 70 }), withSpring(0, t.bounce));
      onLimit?.(by < 0 ? 'min' : 'max');
      return false;
    }
    now.current = next;
    tick('step');
    onChange(next);
    return true;
  };
  // Holding a button repeats, and speeds up.
  const start = (by: number) => {
    let wait = 220;
    const run = () => {
      if (!move(by)) return;
      wait = Math.max(60, wait * 0.88);
      timer.current = setTimeout(run, wait);
    };
    run();
  };
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);

  // As wide as a figure of your own font, so 1 and 8 stand as close as in a word.
  const size = (own ?? (small ? 20 : 26)) * t.grown, line = Math.round(size * 1.5);
  const [cell, setCell] = useState(Math.round(size * 0.62));
  const face = { fontSize: size, lineHeight: line, color: t.text, fontFamily: t.font };
  const columns = String(Math.max(Math.abs(min), Math.abs(max))).length;
  const high = tallOf(t, small ? 44 : 'field');
  // The unit has room for its longest word, so the number stays where it is between 1 day and 2 days.
  const unitOf = (n: number) => (typeof unit === 'function' ? unit(n) : typeof unit === 'string' ? unit : unit?.[Math.abs(n) === 1 ? 0 : 1]) ?? '';
  const word = unitOf(value), some = Array.from({ length: Math.min(25, Math.floor((max - min) / step) + 1) }, (_, i) => min + i * step);
  const forms = unit ? [...new Set([...some, max, value].map(unitOf))] : [];
  // One sentence: "Reminder, 2 days". A label that says the unit itself goes on from there: "2 days before". With no unit the label is one: "3 guests".
  const has = forms.find((x) => x && (label.toLowerCase() + ' ').startsWith(x.toLowerCase() + ' '));
  const many = numberOf(t, value), spoken = says ?? (!word ? `${many} ${inline(t, label)}` : has ? `${many} ${word}${label.slice(has.length)}` : `${label}, ${many} ${word}`);
  const type = (small ? 15 : 16) * t.grown, [wide, setWide] = useState(Math.max(0, ...forms.map((x) => x.length)) * type * 0.55);
  // Figures keep their order. Where the word behind them runs from right to left, only the word changes its side.
  const reads = lettersOf(forms.join('')), count = (
    <>
      {min < 0 && <Minus on={value < 0} cell={cell} face={face} />}
      {Array.from({ length: columns }, (_, i) => columns - 1 - i).map((place) => (
        <Digit key={place} value={Math.abs(value)} {...{ place, cell, line, face }} />
      ))}
    </>
  );
  // With large words the unit goes under a long number, once the two have no room next to each other.
  const [room, setRoom] = useState(0), figures = cell * (Math.max(2, columns) + (min < 0 ? 1 : 0)) + 18, down = t.grown > 1 && !!unit && !!room && figures + wide + GAP + 2 * keyOf(t, high) + 8 > room + 1;
  return (
    <View onLayout={t.grown > 1 ? (e) => setRoom(e.nativeEvent.layout.width) : undefined} style={[s.wrap, { minHeight: high, ...ground(t), borderRadius: t.radius }, t.grown > 1 && { maxWidth: '100%' }]}>
      <Button testID={within(testID, 'minus')} by={-1} off={value <= min} name={names?.[0] ?? wordOf(t, 'minus', inline(t, label))} {...{ move, start, stop, high, look }} />
      <Animated.View testID={testID} accessibilityHint={accessibilityHint} accessible accessibilityLabel={spoken} accessibilityLiveRegion="polite" {...runs(reads, [s.digits, { minWidth: figures + (unit && !down ? wide + GAP : 0) }, down && { flexDirection: 'column', alignItems: 'center' }, lean])}>
        <Text aria-hidden maxFontSizeMultiplier={1} onLayout={(e) => setCell(e.nativeEvent.layout.width)} style={[s.face, face, s.ruler]}>{numberOf(t, 0)}</Text>
        {reads > 0 && !down ? count : <View {...runs(1, { flexDirection: 'row' })}>{count}</View>}
        {!!unit && (
          // The two sizes stand on the same line.
          <View onLayout={(e) => setWide(e.nativeEvent.layout.width)} style={down ? { marginTop: type - line / 2 } : { marginStart: GAP, top: (size - type) * 0.35 }}>
            {forms.map((x) => <View key={x} aria-hidden style={s.room}><Unit type={type} line={line}>{x}</Unit></View>)}
            <Unit type={type} line={line}>{word}</Unit>
          </View>
        )}
      </Animated.View>
      <Button testID={within(testID, 'plus')} by={1} off={value >= max} name={names?.[1] ?? wordOf(t, 'plus', inline(t, label))} {...{ move, start, stop, high, look }} />
    </View>
  );
}

/** How wide a button is in a row that high. It grows by half with the words, or the number would have no room. */
const keyOf = (t: Theme, high: number) => Math.round(high / (1 + (t.grown - 1) / 2)) - 8;
type ButtonProps = { testID?: string; by: number; off: boolean; name: string; move: (n: number) => boolean; start: (n: number) => void; stop: () => void; high: number; look?: Look };
function Button({ testID, by, off, name, move, start, stop, high, look }: ButtonProps) {
  const t = useTheme(look), size = high - 8, wide = keyOf(t, high), radius = Math.max(3, t.radius - 4);
  const on = useSharedValue(off ? 0 : 1);
  useEffect(() => {
    on.value = withTiming(off ? 0 : 1, { duration: off ? 160 : 100 });
  }, [off, on]);
  // The keys are the nearest thing, so they are the lightest. At night the surface is darker than the ground.
  const face = light(t.surface) < light(t.muted) ? `${t.text}2b` : t.surface;
  // At the end the key sinks into the ground. There is nothing left to press.
  const key = useAnimatedStyle(() => ({ opacity: on.value }));
  const sign = useAnimatedStyle(() => ({ opacity: 0.4 + on.value * 0.6 }));
  return (
    <Press
      testID={testID}
      give={0.06}
      radius={radius}
      veil={off ? 'transparent' : undefined}
      reach
      accessibilityRole="button"
      accessibilityLabel={name}
      aria-disabled={off}
      accessibilityState={{ disabled: off }}
      {...webKeys({ ArrowUp: () => move(1), ArrowDown: () => move(-1) }, false)}
      onPress={() => move(by)}
      onLongPress={() => start(by)}
      delayLongPress={350}
      onPressOut={stop}
      style={[s.button, { width: wide, height: size }]}
    >
      {t.look === 'filled' && <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: face }, key]} />}
      <Animated.View style={sign}><Sign d={by > 0 ? SIGNS.plus : MINUS} size={20} /></Animated.View>
    </Press>
  );
}

const Unit = ({ type, line, children }: { type: number; line: number; children: string }) => { const t = useTheme(); return <Text numberOfLines={1} maxFontSizeMultiplier={1} style={{ fontSize: type, lineHeight: line, color: t.quiet, fontFamily: t.font }}>{children}</Text>; };

type Face = { fontSize: number; lineHeight: number; color: string; fontFamily?: string };
function Minus({ on, cell, face }: { on: boolean; cell: number; face: Face }) {
  const t = useTheme();
  const w = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    w.value = withSpring(on ? 1 : 0, t.spring);
  }, [on, w, t.spring]);
  const style = useAnimatedStyle(() => ({ width: Math.max(0, w.value * cell), opacity: w.value }));
  return (
    <Animated.View aria-hidden style={style}>
      <Text maxFontSizeMultiplier={1} style={[s.face, face, { textAlign: 'center' }]}>{'\u2212'}</Text>
    </Animated.View>
  );
}

// Each place is a small wheel. It turns the short way round, so 9 rolls into 0.
type Place = { place: number; cell: number; line: number; face: Face };
function Digit({ value, place, cell, line, face }: Place & { value: number }) {
  const t = useTheme();
  const target = Math.floor(value / 10 ** place);
  const shown = place === 0 || target > 0 ? 1 : 0;
  const p = useSharedValue(target);
  const w = useSharedValue(shown);
  useEffect(() => {
    p.value = withSpring(target, t.bounce);
    w.value = withSpring(shown, t.spring);
  }, [target, shown, p, w, t.spring, t.bounce]);
  const style = useAnimatedStyle(() => ({ width: Math.max(0, w.value * cell), opacity: w.value }));
  return (
    <Animated.View style={[{ height: line, overflow: 'hidden' }, style]}>
      {Array.from({ length: 10 }, (_, d) => (
        <Wheel key={d} {...{ d, p, cell, line, face }} />
      ))}
    </Animated.View>
  );
}
function Wheel({ d, p, cell, line, face }: { d: number; p: SharedValue<number>; cell: number; line: number; face: Face }) {
  const t = useTheme(), style = useAnimatedStyle(() => {
    let off = (d - p.value) % 10;
    if (off > 5) off -= 10;
    if (off < -5) off += 10;
    return { opacity: Math.max(0, 1 - Math.abs(off) * 1.1), transform: [{ translateY: off * line * 0.8 }] };
  });
  return <AnimatedText maxFontSizeMultiplier={1} style={[s.face, face, { position: 'absolute', left: 0, width: cell, textAlign: 'center' }, style]}>{numberOf(t, d)}</AnimatedText>;
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 4 },
  // Nothing to press here, so the buttons may reach over it.
  digits: { flexDirection: 'row', flexGrow: 1, justifyContent: 'center', pointerEvents: 'none' },
  button: { alignItems: 'center', justifyContent: 'center' },
  face: { fontWeight: '500', fontVariant: ['tabular-nums'] },
  room: { height: 0, overflow: 'hidden', opacity: 0 },
  ruler: { position: 'absolute', opacity: 0, pointerEvents: 'none' },
});
