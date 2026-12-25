import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { ground, Press, tick, useTheme, webKeys, type Look } from './theme';

type Props = { value: number; onChange: (value: number) => void; min?: number; max?: number; /** How far one press goes. */ step?: number; small?: boolean; /** Its ground. Without it, the one from your theme. */ look?: Look; label: string };

const LINE = 44;
const DIGIT = 23;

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

  const columns = String(Math.max(Math.abs(min), Math.abs(max))).length;
  return (
    <View style={[s.wrap, small && { height: 48, minWidth: 164 }, { ...ground(t), borderRadius: t.radius }]}>
      <Button by={-1} off={value <= min} name={`Fewer ${label}`} {...{ move, start, stop, small, look }} />
      <Animated.View accessible accessibilityLabel={`${value} ${label}`} accessibilityLiveRegion="polite" style={[s.digits, lean]}>
        {min < 0 && <Minus on={value < 0} />}
        {Array.from({ length: columns }, (_, i) => columns - 1 - i).map((place) => (
          <Digit key={place} value={Math.abs(value)} place={place} />
        ))}
      </Animated.View>
      <Button by={1} off={value >= max} name={`More ${label}`} {...{ move, start, stop, small, look }} />
    </View>
  );
}

type ButtonProps = { by: number; off: boolean; name: string; move: (n: number) => void; start: (n: number) => void; stop: () => void; small: boolean; look?: Look };
function Button({ by, off, name, move, start, stop, small, look }: ButtonProps) {
  const t = useTheme(look);
  return (
    <Press
      give={0.05}
      radius={Math.max(4, t.radius - 4)}
      veil={off ? 'transparent' : undefined}
      accessibilityRole="button"
      accessibilityLabel={name}
      aria-disabled={off}
      accessibilityState={{ disabled: off }}
      {...webKeys({ ArrowUp: () => move(1), ArrowDown: () => move(-1) }, false)}
      onPress={() => move(by)}
      onLongPress={() => start(by)}
      delayLongPress={350}
      onPressOut={stop}
      style={[s.button, small && { width: 40, height: 40 }, { backgroundColor: t.look === 'filled' ? t.surface : 'transparent', opacity: off ? 0.45 : 1 }]}
    >
      <View style={[s.bar, { height: t.stroke + 0.25, backgroundColor: t.text }]} />
      {by > 0 && <View style={[s.bar, { height: t.stroke + 0.25, backgroundColor: t.text, transform: [{ rotate: '90deg' }] }]} />}
    </Press>
  );
}

function Minus({ on }: { on: boolean }) {
  const t = useTheme();
  const w = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    w.value = withSpring(on ? 1 : 0, t.spring);
  }, [on, w, t.spring]);
  const style = useAnimatedStyle(() => ({ width: Math.max(0, w.value * 20), opacity: w.value }));
  return (
    <Animated.View style={[{ height: LINE, justifyContent: 'center' }, style]}>
      <View style={{ width: 14, height: 2.5, borderRadius: 2, backgroundColor: t.text }} />
    </Animated.View>
  );
}

// Each place is a small wheel. It turns the short way round, so 9 rolls into 0.
function Digit({ value, place }: { value: number; place: number }) {
  const t = useTheme();
  const target = Math.floor(value / 10 ** place);
  const shown = place === 0 || target > 0 ? 1 : 0;
  const p = useSharedValue(target);
  const w = useSharedValue(shown);
  useEffect(() => {
    p.value = withSpring(target, t.bounce);
    w.value = withSpring(shown, t.spring);
  }, [target, shown, p, w, t.spring, t.bounce]);
  const style = useAnimatedStyle(() => ({ width: Math.max(0, w.value * DIGIT), opacity: w.value }));
  return (
    <Animated.View style={[{ height: LINE, overflow: 'hidden' }, style]}>
      {Array.from({ length: 10 }, (_, d) => (
        <Face key={d} d={d} p={p} />
      ))}
    </Animated.View>
  );
}
function Face({ d, p }: { d: number; p: SharedValue<number> }) {
  const t = useTheme();
  const style = useAnimatedStyle(() => {
    let off = (d - p.value) % 10;
    if (off > 5) off -= 10;
    if (off < -5) off += 10;
    return { opacity: Math.max(0, 1 - Math.abs(off) * 1.1), transform: [{ translateY: off * LINE * 0.8 }] };
  });
  return <Animated.Text maxFontSizeMultiplier={1} style={[s.face, { color: t.text, fontFamily: t.font }, style]}>{d}</Animated.Text>;
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 4, height: 56, minWidth: 196 },
  digits: { flexDirection: 'row', minWidth: 60, justifyContent: 'center' },
  button: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  bar: { position: 'absolute', width: 15, height: 2, borderRadius: 1 },
  face: { position: 'absolute', left: 0, width: DIGIT, textAlign: 'center', fontSize: 32, lineHeight: LINE, fontWeight: '500', fontVariant: ['tabular-nums'] },
});
