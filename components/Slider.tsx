import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { Fit } from './fit';
import { ground, numberOf, roomOf, roomy, tallOf, tick, useTheme, webKeys, type Look } from './theme';
import { useWay } from './way';
import { Text, Whole } from './words';

type Props = Fit & { label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number; format?: (value: number) => string; /** A small dot for every step. Only drawn while there is room for them. */ marks?: boolean; small?: boolean; disabled?: boolean; /** Its ground. Without it, the one from your theme. */ look?: Look; };

const HOP = { duration: 240, dampingRatio: 0.9 };
const KNOB = 20;
/** Where the two words fill the bar there is nothing to step aside for. Then the edge just passes under them. */
const full = (wide: number, a: number, b: number) => {
  'worklet';
  return wide < 46 + a + b + Math.max(a, b);
};

/** The whole bar is the handle. The words step over its edge, so it never cuts through one. */
export function Slider({ label, value, onChange, min = 0, max = 100, step = 1, format: own, marks = false, small = false, disabled = false, look, testID, accessibilityHint }: Props) {
  const t = useTheme(look), way = useWay(), format = own ?? ((v: number) => numberOf(t, v, { digits: [0, 4] }));
  const s = styles(t);
  // Without a ground the words stand free, and a rail below them shows the way.
  const slim = t.look === 'plain';
  // Round ends eat into the line. The words start where the curve is over.
  const pad = slim ? 0 : roomOf(t, Math.max(16, Math.min(Math.round(t.radius * 0.72), 20)));
  const span = max - min || 1; // never divide by nothing
  // A name that takes a second line makes the bar higher.
  const [width, setWidth] = useState(0), [tall, setTall] = useState(0), high = Math.max(tallOf(t, small ? 44 : 52), t.grown > 1 ? tall + 20 : 0);
  const p = useSharedValue((value - min) / span);
  const from = useSharedValue(0), begun = useSharedValue(0);
  const pull = useSharedValue(0);
  const held = useSharedValue(false);
  const grow = useSharedValue(0);
  const last = useSharedValue(value);

  useEffect(() => {
    if (held.value) return;
    last.value = value;
    p.value = withSpring((value - min) / span, t.spring);
  }, [value, min, span, p, last, held, t.spring]);

  const set = (next: number) => {
    if (disabled) return;
    const v = Math.min(max, Math.max(min, Number(next.toFixed(4))));
    if (v === value) return;
    // The end always counts. In between only where the steps are few enough to feel one by one.
    if (v === min || v === max) tick('limit');
    else if (span / step <= 24) tick('step');
    onChange(v);
  };
  const live = useRef(set);
  live.current = set;
  const say = useRef((v: number) => live.current(v)).current;

  // Made once, so a new render never swaps the gesture under a finger.
  const drag = useMemo(() => {
    const round = (at: number) => {
      'worklet';
      return Number((min + Math.round((at * span) / step) * step).toFixed(4));
    };
    // How far the value can travel. The knob keeps half of itself inside at both ends, a bar goes all the way.
    const edge = slim ? KNOB / 2 : 0, run = Math.max(1, width - edge * 2);
    const follow = (x: number) => {
      'worklet';
      if (width <= 0) return;
      const raw = from.value + (way * (x - begun.value)) / run;
      const inside = Math.min(1, Math.max(0, raw));
      const over = (raw - inside) * run;
      p.value = inside;
      pull.value = Math.sign(over) * (1 - 1 / (Math.abs(over) / 120 + 1)) * 14;
      const v = Math.min(max, round(inside));
      if (v !== last.value) {
        last.value = v;
        scheduleOnRN(say, v);
      }
    };
    // Dragging starts from where the value is, so touching the track never makes it jump. It counts from where the finger
    // came down and not from where it was sure to be a pull, so a fast one loses nothing.
    const pan = Gesture.Pan()
      .enabled(!disabled)
      .activeOffsetX([-4, 4])
      .failOffsetY([-14, 14])
      .onBegin((e) => {
        begun.value = e.absoluteX;
        from.value = p.value;
      })
      .onStart((e) => {
        held.value = true;
        grow.value = withSpring(1, HOP);
        follow(e.absoluteX);
      })
      .onUpdate((e) => follow(e.absoluteX))
      .onFinalize(() => {
        if (!held.value) return;
        held.value = false;
        grow.value = withSpring(0, HOP);
        pull.value = withSpring(0, t.bounce);
        p.value = withSpring((last.value - min) / span, t.spring);
      });
    const tap = Gesture.Tap().enabled(!disabled).onEnd((e) => {
      if (width <= 0) return;
      const v = Math.min(max, Math.max(min, round(((way > 0 ? e.x : width - e.x) - edge) / run)));
      last.value = v;
      p.value = withSpring((v - min) / span, t.spring);
      scheduleOnRN(say, v);
    });
    return Gesture.Exclusive(pan, tap);
  }, [disabled, width, way, slim, min, max, span, step, p, from, begun, held, grow, pull, last, say, t.spring, t.bounce]);

  const track = useAnimatedStyle(() => ({
    transform: [{ translateX: (way * pull.value) / 2 }, { scaleX: 1 + Math.abs(pull.value) / Math.max(1, width) }, { scaleY: 1 - Math.abs(pull.value) / 260 }],
  }));
  const fill = useAnimatedStyle(() => ({ width: slim ? p.value * (width - KNOB) + KNOB / 2 : p.value * width }));

  // The name waits outside until there is room behind the edge, then steps in. The number steps
  // back in front of the edge the same way. Both change colour exactly where they cross it.
  const word = useSharedValue(0), num = useSharedValue(0);
  const nameIn = useSharedValue(1), numIn = useSharedValue(0);
  const TAIL = 20, AHEAD = 14;
  useAnimatedReaction(
    () => {
      if (slim || !width || !word.value || !num.value) return -1;
      const edge = p.value * width, a = word.value, b = num.value;
      const free = !full(width - pad * 2, a, b);
      const slack = nameIn.value > 0.5 ? 6 : 0, back = numIn.value > 0.5 ? 6 : 0;
      return (free && edge < pad + a + TAIL - slack ? 0 : 1) + (free && edge > width - pad - b - AHEAD - back ? 2 : 0);
    },
    (now, before) => {
      if (now < 0 || now === before) return;
      const first = before === null || before < 0;
      const a = now & 1 ? 1 : 0, b = now & 2 ? 1 : 0;
      nameIn.value = first ? a : withSpring(a, HOP);
      numIn.value = first ? b : withSpring(b, HOP);
    },
    [width, slim, pad],
  );
  // Near nothing the grip stands in front of the edge, so the name keeps clear of the grip and not of the edge.
  const name = useAnimatedStyle(() => {
    const edge = p.value * width, out = Math.min(1, Math.max(0, (22 - edge) / 8));
    return { transform: [{ translateX: way * (1 - nameIn.value) * Math.max(0, edge + AHEAD + out * (edge < 3 ? 11 - edge : 8) - pad) }] };
  });
  const count = useAnimatedStyle(() => ({ transform: [{ translateX: way * numIn.value * Math.min(0, p.value * width - TAIL - width + pad) }] }));

  // A small grip at the edge says where to take hold. It grows while you do. At nothing there is no edge to hold, so it stands on the ground in front of it.
  // And where the edge passes under a word it fades, or it would read as one more letter.
  const grip = useAnimatedStyle(() => {
    const edge = p.value * width, a = word.value, b = num.value, off = (from: number, to: number) => Math.max(from - edge + 8, edge - 11 - to);
    const clear = full(width - pad * 2, a, b) ? Math.min(off(pad, pad + a), off(width - pad - b, width - pad)) - 1 : 8;
    return { opacity: Math.min(1, Math.max(0, Math.min(edge - 14, clear * 2) / 8)), transform: [{ scaleY: 1 + grow.value * 0.5 }] };
  });
  const rest = useAnimatedStyle(() => ({ opacity: (1 - Math.min(1, Math.max(0, nameIn.value))) * Math.min(1, Math.max(0, (22 - p.value * width) / 8)), transform: [{ translateX: way * Math.max(0, p.value * width - 3) }, { scaleY: 1 + grow.value * 0.5 }] }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: way * p.value * Math.max(0, width - KNOB) }, { scale: 1 + grow.value * 0.2 }] }));

  const steps = Math.round(span / step);
  const lines = marks && !slim && steps > 1 && width / steps >= 10 ? Array.from({ length: steps - 1 }, (_, i) => i + 1).filter((i) => i !== Math.round((value - min) / step)).map((i) => (i / steps) * width) : [];
  // Asleep it loses its colour, not its words.
  const paint = disabled ? `${t.text}1f` : t.accent, ink = disabled ? t.quiet : t.text, over = disabled ? t.quiet : t.onAccent;
  const text = { fontFamily: t.font, fontSize: small ? 15 : 16 };
  // The edge follows the corners of your theme, as far as it can without cutting into the grip.
  const curve = Math.min(14, t.radius / 2);
  const words = (color: string, first?: boolean) => (
    <View style={[s.words, { height: slim ? high - 20 : high, width: width || '100%', paddingHorizontal: pad }]}>
      {lines.map((x) => <View key={x} style={[s.mark, { start: x - 2, backgroundColor: color }]} />)}
      <Animated.View style={[{ flexShrink: 1 }, name]} onLayout={first ? (e) => { word.value = e.nativeEvent.layout.width; if (t.grown > 1) setTall(Math.ceil(e.nativeEvent.layout.height)); } : undefined}>
        <Whole numberOfLines={1} maxFontSizeMultiplier={1.4} style={[s.text, text, { color }]}>{label}</Whole>
      </Animated.View>
      <Animated.View style={count} onLayout={first ? (e) => { num.value = e.nativeEvent.layout.width; } : undefined}>
        <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[s.text, s.number, text, { color }]}>{format(value)}</Text>
      </Animated.View>
    </View>
  );

  return (
    <GestureDetector gesture={drag} touchAction="pan-y">
      <Animated.View
        testID={testID}
        accessibilityHint={accessibilityHint}
        accessible
        accessibilityRole="adjustable"
        role="slider"
        accessibilityLabel={label}
        accessibilityValue={{ min, max, now: value, text: format(value) }}
        aria-disabled={disabled}
        aria-valuetext={format(value)}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === 'increment' ? step : -step))}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[{ height: high, cursor: disabled ? 'auto' : 'pointer', outlineColor: t.focus, ...ground(t), borderRadius: slim ? 6 : t.radius, overflow: slim ? 'visible' : 'hidden' }, track]}
        {...webKeys({ ArrowRight: () => set(value + step), ArrowUp: () => set(value + step), ArrowLeft: () => set(value - step), ArrowDown: () => set(value - step), PageUp: () => set(value + step * 10), PageDown: () => set(value - step * 10), Home: () => set(min), End: () => set(max) }, !disabled, way)}
      >
        {words(ink, true)}
        {!slim && <Animated.View aria-hidden style={[s.grip, s.start, { marginTop: high / -6, height: high / 3, backgroundColor: t.quiet }, rest]} />}
        {slim ? (
          <View aria-hidden style={s.rail}>
            <View style={[s.line, { width: '100%', backgroundColor: t.text, opacity: 0.12 }]} />
            <Animated.View style={[s.line, { backgroundColor: disabled ? t.quiet : t.accent }, fill]} />
            <Animated.View style={[s.knob, { borderRadius: Math.min(t.radius, KNOB / 2), backgroundColor: disabled ? t.quiet : t.accent }, knob]} />
          </View>
        ) : (
          // The same words again, inside the fill, so a word turns exactly at the edge.
          <Animated.View aria-hidden style={[s.fill, { backgroundColor: paint, borderTopEndRadius: curve, borderBottomEndRadius: curve }, fill]}>
            {words(over)}
            <Animated.View style={[s.grip, { marginTop: high / -6, height: high / 3, backgroundColor: over }, grip]} />
          </Animated.View>
        )}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = roomy((r) => ({
  fill: { position: 'absolute', start: 0, top: 0, bottom: 0, overflow: 'hidden' },
  rail: { position: 'absolute', left: 0, right: 0, bottom: 0, height: KNOB, justifyContent: 'center' },
  line: { position: 'absolute', start: 0, height: 4, borderRadius: 2 },
  knob: { width: KNOB, height: KNOB },
  grip: { position: 'absolute', end: 8, top: '50%', width: 3, borderRadius: 2 },
  start: { end: 'auto', start: 8 },
  mark: { position: 'absolute', bottom: 8, width: 4, height: 4, borderRadius: 2, opacity: 0.4 },
  words: { gap: r(12), flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  text: { fontWeight: '500' },
  number: { fontVariant: ['tabular-nums'] },
}));
