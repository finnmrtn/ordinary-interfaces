import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { Sign, SIGNS } from './parts';
import { ground, Press, tallOf, tick, useTheme, webKeys, type Look } from './theme';

type Props = { value: number; onChange: (value: number) => void; min?: number; max?: number; /** How far one press goes. */ step?: number; small?: boolean; /** Its ground. Without it, the one from your theme. */ look?: Look; label: string };

const MINUS = 'M5.500 12h13';

export function Stepper({ value, onChange, min = 0, max = 99, step = 1, small = false, look, label }: Props) {
  const t = useTheme(look);
  const now = useRef(value);
  now.current = value;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const push = useSharedValue(0);
  const lean = useAnimatedStyle(() => ({ transform: [{ translateX: push.value }] }));

  const move = (by: number) => {
    const next = Math.min(max, Math.max(min, now.current + by * step));
    if (next === now.current) {
      stop();
      tick('limit');
      // At the limit the number leans against it instead of doing nothing.
      push.value = withSequence(withTiming(by * 5, { duration: 70 }), withSpring(0, t.bounce));
      return;
    }
    now.current = next;
    tick('step');
    onChange(next);
  };
  // Holding a button repeats, and speeds up.
  const start = (by: number) => {
    let wait = 220;
    const run = () => {
      move(by);
      wait = Math.max(60, wait * 0.88);
      timer.current = setTimeout(run, wait);
    };
    run();
  };
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);

  // As wide as a figure of your own font, so 1 and 8 stand as close as in a word.
  const size = small ? 20 : 26, line = Math.round(size * 1.5);
  const [cell, setCell] = useState(Math.round(size * 0.62));
  const face = { fontSize: size, lineHeight: line, color: t.text, fontFamily: t.font };
  const columns = String(Math.max(Math.abs(min), Math.abs(max))).length;
  const high = tallOf(t, small ? 44 : 52);
  return (
    <View style={[s.wrap, { height: high, ...ground(t), borderRadius: t.radius }]}>
      <Button by={-1} off={value <= min} name={`Fewer ${label}`} {...{ move, start, stop, high, look }} />
      <Animated.View accessible accessibilityLabel={`${value} ${label}`} accessibilityLiveRegion="polite" style={[s.digits, { minWidth: cell * (Math.max(2, columns) + (min < 0 ? 1 : 0)) + 18 }, lean]}>
        <Text aria-hidden maxFontSizeMultiplier={1} onLayout={(e) => setCell(e.nativeEvent.layout.width)} style={[s.face, face, s.ruler]}>0</Text>
        {min < 0 && <Minus on={value < 0} cell={cell} face={face} />}
        {Array.from({ length: columns }, (_, i) => columns - 1 - i).map((place) => (
          <Digit key={place} value={Math.abs(value)} {...{ place, cell, line, face }} />
        ))}
      </Animated.View>
      <Button by={1} off={value >= max} name={`More ${label}`} {...{ move, start, stop, high, look }} />
    </View>
  );
}

type ButtonProps = { by: number; off: boolean; name: string; move: (n: number) => void; start: (n: number) => void; stop: () => void; high: number; look?: Look };
function Button({ by, off, name, move, start, stop, high, look }: ButtonProps) {
  const t = useTheme(look), size = high - 8, radius = Math.max(3, t.radius - 4);
  const on = useSharedValue(off ? 0 : 1);
  useEffect(() => {
    on.value = withTiming(off ? 0 : 1, { duration: off ? 160 : 100 });
  }, [off, on]);
  // At the end the key sinks into the ground. There is nothing left to press.
  const key = useAnimatedStyle(() => ({ opacity: on.value }));
  const sign = useAnimatedStyle(() => ({ opacity: 0.4 + on.value * 0.6 }));
  return (
    <Press
      give={0.06}
      radius={radius}
      veil={off ? 'transparent' : undefined}
      hitSlop={(48 - size) / 2}
      accessibilityRole="button"
      accessibilityLabel={name}
      aria-disabled={off}
      accessibilityState={{ disabled: off }}
      {...webKeys({ ArrowUp: () => move(1), ArrowDown: () => move(-1) }, false)}
      onPress={() => move(by)}
      onLongPress={() => start(by)}
      delayLongPress={350}
      onPressOut={stop}
      style={[s.button, { width: size, height: size }]}
    >
      {t.look === 'filled' && <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: t.surface }, key]} />}
      <Animated.View style={sign}><Sign d={by > 0 ? SIGNS.plus : MINUS} size={20} /></Animated.View>
    </Press>
  );
}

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
  const style = useAnimatedStyle(() => {
    let off = (d - p.value) % 10;
    if (off > 5) off -= 10;
    if (off < -5) off += 10;
    return { opacity: Math.max(0, 1 - Math.abs(off) * 1.1), transform: [{ translateY: off * line * 0.8 }] };
  });
  return <Animated.Text maxFontSizeMultiplier={1} style={[s.face, face, { position: 'absolute', left: 0, width: cell, textAlign: 'center' }, style]}>{d}</Animated.Text>;
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 4 },
  // Nothing to press here, so the buttons may reach over it.
  digits: { flexDirection: 'row', flexGrow: 1, justifyContent: 'center', pointerEvents: 'none' },
  button: { alignItems: 'center', justifyContent: 'center' },
  face: { fontWeight: '500', fontVariant: ['tabular-nums'] },
  ruler: { position: 'absolute', opacity: 0, pointerEvents: 'none' },
});
