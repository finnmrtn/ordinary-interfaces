import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { Fit } from './fit';
import { Drawn, SIGNS, Spin } from './parts';
import { apart, hem, light, markColor, onColor, Press, roomy, rowType, tick, useTheme, webKeys, type Look } from './theme';
import { useWay } from './way';
import { Text } from './words';

type Props = Fit & { value: boolean; onValueChange: (value: boolean) => void; label: string; /** What is read out, when that is not the words that are drawn. It stands for the note as well. */ says?: string; /** Writes the label in front of it. The whole line is the target then. */ row?: boolean; /** A second line under the label, in a row. */ note?: string; /** While your server thinks about it. It has moved already, and a ring turns in the knob. */ busy?: boolean; /** A tick in the knob while it is on, for those who cannot tell by the colour. */ mark?: boolean; /** Filled, only an outline until it is on, or a thin rail. Without it, the one from your theme. */ look?: Look; disabled?: boolean };

const WIDTH = 46;
const KNOB = 22;
const WAY = WIDTH - 6 - KNOB;
// Three to one on white. For the thin parts, and for everything under `strict`.
const GREY = '#85858d';
// As far as white and a colour have to stand apart for a knob in it to be seen. A strong yellow is above it, a pastel below.
const PALE = 1.7;

/** On or off, at once. Tap it anywhere, or slide the knob. */
export function Switch({ value, onValueChange, label, says, row, note, busy, mark, look, disabled, testID, accessibilityHint }: Props) {
  const t = useTheme(look), way = useWay();
  const s = styles(t);
  const slim = t.look === 'plain', open = t.look === 'outline';
  // A large grey shape weighs more than a thin line, so off is lighter than the ring of a checkbox. Strict holds it at three to one.
  // Out of reach it keeps a little of its colour, or nobody could tell on from off. A knob nobody would see
  // in white on your accent takes the colour of the words on it, and one of its own if those can not be seen there either.
  const lit = `${t.accent}${disabled ? '80' : ''}`, bright = apart('#ffffff', t.accent) < PALE, white = !bright ? '#ffffff' : apart(t.onAccent, t.accent) < PALE ? onColor(t.accent) : t.onAccent;
  // With only an outline, off is a pale track in a line and a white knob in the same line. Empty with a dark dot in it, it was a frame and no switch.
  const paper = [open ? `${t.text}1f` : slim ? `${t.text}33` : t.strict ? GREY : `${t.text}4d`, slim ? `${t.accent}73` : lit];
  const edge = [t.line ? markColor(t) : t.strict ? GREY : `${t.text}80`, lit], face = [slim ? GREY : '#ffffff', slim ? t.accent : white];
  const on = useSharedValue(value ? 1 : 0);
  const from = useSharedValue(0);
  const press = useSharedValue(0);

  useEffect(() => {
    on.value = withSpring(value ? 1 : 0, t.bounce);
  }, [value, on, t.bounce]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.value, [0, 1], paper),
    borderColor: interpolateColor(on.value, [0, 1], edge),
  }));
  // While held, the knob stretches toward the side it is about to go to.
  const knob = useAnimatedStyle(() => {
    const width = KNOB + press.value * 6;
    return { width, backgroundColor: interpolateColor(on.value, [0, 1], face), transform: [{ translateX: way * Math.min(1.04, Math.max(-0.04, on.value)) * (WIDTH - 6 - width) }] };
  });

  // On your colour the knob needs no line, and at night white shows by itself.
  const dark = light(t.surface) < 0.2;
  const brim = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, Math.max(0, on.value * 2)) }));

  // A slide ends on top of the switch. That must not count as pressing it.
  const slid = useRef(false);
  const slide = () => {
    slid.current = true;
  };
  // The press arrives in the same moment as the end of the slide. After that the switch listens again.
  const rest = () => {
    if (slid.current) setTimeout(() => (slid.current = false), 80);
  };
  const say = (next: boolean) => {
    if (disabled || busy || next === value) return;
    tick('snap');
    onValueChange(next);
  };
  const toggle = () => {
    if (!slid.current) say(!value);
  };
  const pan = Gesture.Pan()
    .enabled(!disabled && !busy)
    .activeOffsetX([-5, 5])
    .failOffsetY([-12, 12])
    .onStart(() => {
      from.value = on.value;
      press.value = withSpring(1, t.spring);
      scheduleOnRN(slide);
    })
    .onUpdate((e) => {
      on.value = Math.min(1, Math.max(0, from.value + (way * e.translationX) / WAY));
    })
    .onEnd(() => {
      const next = on.value > 0.5;
      on.value = withSpring(next ? 1 : 0, t.bounce);
      scheduleOnRN(say, next);
    })
    .onFinalize(() => {
      press.value = withSpring(0, t.bounce);
      scheduleOnRN(rest);
    });

  const body = (
    <GestureDetector gesture={pan}>
      <View collapsable={false} style={[s.track, disabled && { opacity: 0.7 }]}>
        <Animated.View style={[s.ground, slim ? s.rail : undefined, open && { borderWidth: t.lineWidth }, track]} />
        <Animated.View style={[s.knob, t.look === 'filled' && !disabled && s.lifted, knob]}>{open && !dark && <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 11, ...hem(edge[0], t.lineWidth) }, brim]} />}{busy ? <Spin color={value ? (slim || bright ? (slim ? t.onAccent : t.accent) : '#232322') : slim ? '#ffffff' : '#232322'} size={14} /> : mark ? <Drawn d={SIGNS.check} on={value} size={16} color={slim ? t.onAccent : bright ? t.accent : '#232322'} /> : null}</Animated.View>
      </View>
    </GestureDetector>
  );
  return (
    <Press
      testID={testID}
      accessibilityHint={accessibilityHint}
      radius={row ? Math.min(12, t.radius) : 14}
      accessibilityRole="switch"
      accessibilityLabel={says ?? (row && note ? `${label}. ${note}` : label)}
      accessibilityState={{ checked: value, disabled, busy }}
      aria-busy={busy}
      aria-checked={value}
      disabled={disabled}
      hitSlop={row ? undefined : 9}
      veil={row ? undefined : 'rgba(0,0,0,0.05)'}
      onPressIn={() => {
        press.value = withSpring(1, t.spring);
      }}
      onPressOut={() => {
        press.value = withSpring(0, t.bounce);
      }}
      onPress={toggle}
      {...webKeys({ ' ': () => say(!value) }, false)}
      style={row ? s.row : { width: WIDTH }}
    >
      {row && (
        <View style={{ flex: 1, opacity: disabled ? 0.78 : 1 }}>
          <Text maxFontSizeMultiplier={1.4} style={[rowType(t, 22), { color: disabled ? t.quiet : t.text, fontFamily: t.font }]}>{label}</Text>
          {!!note && <Text maxFontSizeMultiplier={1.4} style={[s.note, { color: t.quiet, fontFamily: t.font }]}>{note}</Text>}
        </View>
      )}
      {body}
    </Press>
  );
}
const styles = roomy((r, h) => ({
  row: { minHeight: h(48), paddingVertical: r(10), paddingHorizontal: r(8), marginHorizontal: -r(8), flexDirection: 'row', alignItems: 'center', gap: r(16) },
  note: { fontSize: 14, lineHeight: 20 },
  track: { width: WIDTH, height: KNOB + 6, padding: 3 },
  ground: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 14 },
  rail: { left: 4, right: 4, top: KNOB / 2 + 1, bottom: KNOB / 2 + 1, borderRadius: 2 },
  knob: { alignItems: 'center', justifyContent: 'center', height: KNOB, borderRadius: 11 },
  lifted: { boxShadow: '0 1px 3px rgba(0,0,0,0.2)' },
}));
