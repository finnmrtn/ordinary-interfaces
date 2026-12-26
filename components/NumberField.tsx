import React, { useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { type FieldProps } from './field';
import { Sign } from './parts';
import { TextField } from './TextField';
import { tick, useTheme } from './theme';

/** The signs a language uses in numbers. */
export function marks(locale?: string) {
  const p = new Intl.NumberFormat(locale).formatToParts(-12345.6);
  const get = (t: string, or: string) => p.find((x) => x.type === t)?.value ?? or;
  return { point: get('decimal', '.'), group: get('group', ',') };
}
/** Reads what people really write: 1.234,50 and 1,234.50, spaces, a long minus, a unit behind it. */
export function readNumber(text: string, locale?: string): number | null {
  const m = marks(locale);
  let x = text.replace(/[\u2212\u2013]/g, '-').replace(/[^\d.,-]/g, '');
  const minus = x.startsWith('-');
  x = x.replace(/-/g, '');
  if (!/\d/.test(x)) return null;
  const dot = x.lastIndexOf('.'), comma = x.lastIndexOf(',');
  let point = -1;
  if (dot >= 0 && comma >= 0) point = Math.max(dot, comma);
  else if (dot >= 0 || comma >= 0) {
    const i = Math.max(dot, comma), sign = x[i];
    // One sign twice can only be groups. Alone with three digits behind it, the language decides.
    if (x.indexOf(sign) === i && (sign === m.point || x.length - i - 1 !== 3)) point = i;
  }
  const n = Number(point < 0 ? x.replace(/[.,]/g, '') : `${x.slice(0, point).replace(/[.,]/g, '')}.${x.slice(point + 1)}`);
  return Number.isFinite(n) ? (minus ? -n : n) : null;
}

type Props = Omit<FieldProps, 'value' | 'onChange' | 'check'> & {
  value: number | null;
  onChange: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Digits behind the point. */
  decimals?: number;
  before?: string;
  after?: string;
  locale?: string;
  /** Shows a handle on the right. Pull it sideways to change the number. */
  drag?: boolean;
  /** Said when a number was moved back into its limits. */
  limits?: (value: number) => string;
};

const GRIP = 'M3.500 12h17M7 8.500L3.500 12 7 15.500M17 8.500l3.500 3.500-3.500 3.500';
/** A number to type or to drag. The limits wait until you leave, so you can write 12 even if 1 is too little. */
export function NumberField({ value, onChange, min = -Infinity, max = Infinity, step = 1, decimals = 0, locale, drag = true, limits = (v) => (v === max ? `${v} is the most` : `${v} is the least`), hint, ...p }: Props) {
  const t = useTheme(p.look);
  const show = (n: number | null) => (n === null ? '' : new Intl.NumberFormat(locale, { maximumFractionDigits: decimals }).format(n));
  // While someone writes, the text is theirs. Outside of that it follows the value.
  const [draft, setDraft] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const round = (n: number) => Number(n.toFixed(decimals));
  const fit = (n: number) => Math.min(max, Math.max(min, round(n)));
  const now = useRef({ value, move: (_: number) => {}, from: 0 });
  now.current.value = value;
  now.current.move = (n: number) => {
    const next = fit(n);
    setDraft(null);
    setNote(next !== round(n) ? limits(next) : '');
    if (next !== now.current.value) { tick(); now.current.value = next; onChange(next); }
  };
  const start = (min > 0 ? min : 0);
  const by = (k: number) => now.current.move((now.current.value ?? start) + k * step);

  const grab = () => { now.current.from = now.current.value ?? start; };
  const pull = (x: number) => { const n = now.current.from + Math.round(x / 8) * step; if (fit(n) !== now.current.value) now.current.move(n); };
  // The arrows darken under a mouse and reach out while they are pulled.
  const near = useSharedValue(0), held = useSharedValue(0);
  const arrows = useAnimatedStyle(() => ({ opacity: 0.62 + 0.38 * Math.max(near.value, held.value), transform: [{ scaleX: 1 + held.value * 0.16 }] }));
  const over = (on: number) => { near.value = withTiming(on, { duration: 120 }); };
  const pan = useMemo(() => Gesture.Pan().enabled(!p.disabled).minDistance(3)
    .onBegin(() => { held.value = withTiming(1, { duration: 100 }); scheduleOnRN(grab); })
    .onUpdate((e) => scheduleOnRN(pull, e.translationX))
    .onFinalize(() => { held.value = withTiming(0, { duration: 180 }); }),
    // The handlers read the latest numbers from a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [p.disabled, step, min, max, held]);

  return (
    <TextField
      {...p}
      kind={decimals ? 'amount' : 'number'}
      value={draft ?? show(value)}
      hint={note || hint}
      onChange={(x) => {
        setDraft(x);
        setNote('');
        const n = readNumber(x, locale);
        if (n === null) onChange(null);
        else if (n >= min && n <= max) onChange(round(n));
      }}
      input={{
        ...(min < 0 && Platform.OS === 'ios' ? { inputMode: 'text' as const } : {}),
        onKeyPress: (e: any) => {
          const k = e.nativeEvent.key, way = k === 'ArrowUp' ? 1 : k === 'ArrowDown' ? -1 : 0;
          if (!way) return;
          e.preventDefault?.();
          by(way * (e.nativeEvent.shiftKey ? 10 : 1));
        },
      }}
      onLeave={() => {
        if (draft === null) return;
        const n = readNumber(draft, locale);
        setDraft(null);
        if (n !== null) now.current.move(n);
      }}
      end={drag ? (
        <GestureDetector gesture={pan}>
          <View collapsable={false} aria-hidden style={s.grip} {...(Platform.OS === 'web' ? { onPointerEnter: () => over(1), onPointerLeave: () => over(0) } : {})}>
            <Animated.View style={arrows}><Sign d={GRIP} size={20} color={t.text} /></Animated.View>
          </View>
        </GestureDetector>
      ) : undefined}
    />
  );
}

const s = StyleSheet.create({
  grip: { width: 44, height: 44, marginRight: -13, alignItems: 'center', justifyContent: 'center', ...(Platform.OS === 'web' ? ({ cursor: 'ew-resize', touchAction: 'pan-y', userSelect: 'none' } as object) : {}) },
});
