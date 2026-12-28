import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type TextInputProps } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useReducedMotion } from './calm';
import { join, seat, useHandle, type FieldProps, type FieldRef } from './field';
import { within } from './fit';
import { Sign } from './parts';
import { TextField } from './TextField';
import { numberOf, tick, useTheme, wordOf, type Writing } from './theme';
import { MEASURED, runs, useWay } from './way';
import { clearTimeout } from './web';
import { AnimatedText, Text } from './words';

/** The signs a language uses in numbers, read out of one, because `formatToParts` is not on every phone. `plain` makes 123 of ١٢٣, and `own` the way back. */
export function marks(locale?: string) {
  const t = { locale }, between = (v: number) => /\p{Nd}(\P{Nd}+)\p{Nd}/u.exec(numberOf(t, v))?.[1], figures = Array.from({ length: 10 }, (_, d) => numberOf(t, d));
  return {
    point: between(1.5) ?? '.', group: between(1234567) ?? ',',
    plain: (x: string) => x.replace(/\p{Nd}/gu, (c) => { const d = figures.indexOf(c); return d < 0 ? c : String(d); }),
    own: (x: string) => x.replace(/\d/g, (c) => figures[Number(c)]),
  };
}
/** A number in a field. There a minus is the one on the keys. */
export const typed = (locale: string | undefined, v: number, digits?: Writing['digits']) => numberOf({ locale }, v, { digits }).replace('−', '-');
/** Reads what people really write: 1.234,50 and 1,234.50, spaces, a long minus, a unit behind it. */
export function readNumber(text: string, locale?: string): number | null {
  const m = marks(locale);
  let x = m.plain(text).split('٫').join('.').replace(/[\u2212\u2013]/g, '-').replace(/[^\d.,-]/g, '');
  const minus = x.startsWith('-');
  x = x.replace(/-/g, '');
  if (!/\d/.test(x)) return null;
  const dot = x.lastIndexOf('.'), comma = x.lastIndexOf(',');
  let point = -1;
  if (dot >= 0 && comma >= 0) point = Math.max(dot, comma);
  else if (dot >= 0 || comma >= 0) {
    const i = Math.max(dot, comma), sign = x[i];
    // One sign twice can only be groups. Alone with three digits behind it, the language decides.
    if (x.indexOf(sign) === i && (sign === (m.point === '٫' ? '.' : m.point) || x.length - i - 1 !== 3)) point = i;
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
  /** Shows a handle at the end. Pull it sideways to change the number. */
  drag?: boolean;
  /** Said when a number was moved back into its limits. Without it, `most` and `least` from the `words` of your theme. */
  limits?: (value: number) => string;
  /** For everything the input itself can do, such as the return key. */
  input?: TextInputProps;
  ref?: React.Ref<FieldRef>;
};

const GRIP = 'M3.500 12h17M7 8.500L3.500 12 7 15.500M17 8.500l3.500 3.500-3.500 3.500';

// ---- A number that you do not type rolls to its new value, every figure on its own small wheel.

// Kerning would move a figure by a hair when the wheels take over.
const PLAIN = { fontSize: 16, fontVariant: ['tabular-nums' as const], ...((Platform.OS === 'web' ? { fontKerning: 'none' } : {}) as object) };
// A browser reports whole pixels only. Measured larger and divided again, every sign is as wide as in the line.
const FINE = Platform.OS === 'web' ? 10 : 1, LINE = 22;
type Wide = Record<string, number>;
/** Measures the signs as soon as someone comes near, so the wheels stand ready before the number changes. */
function Ruler({ signs, font, onWide }: { signs: string[]; font?: string; onWide: (x: string, w: number) => void }) {
  return <View aria-hidden style={s.ruler}>{signs.map((x) => <Text key={x} maxFontSizeMultiplier={1.4} onLayout={(e) => onWide(x, e.nativeEvent.layout.width / FINE)} style={[PLAIN, s.rule, { fontFamily: font, fontSize: 16 * FINE, lineHeight: LINE * FINE }]}>{x}</Text>)}</View>;
}
type Wheels = { value: number; from: number; decimals: number; locale?: string; wide: Wide; /** The end keeps its place while someone pulls. */ keep: boolean; color: string; font?: string };
function Reel({ value, from, decimals, locale, wide, keep, color, font }: Wheels) {
  const unit = 10 ** decimals;
  const now = Math.round(Math.abs(value) * unit), was = Math.round(Math.abs(from) * unit);
  const most = useRef(0);
  most.current = Math.max(most.current, String(Math.floor(now / unit)).length, String(Math.floor(was / unit)).length);
  // The longest number it needs says where the signs between the figures stand.
  const { signs, figures } = useMemo(() => {
    const as = (n: number, d: number) => typed(locale, n, d);
    let place = most.current + decimals;
    return { figures: Array.from({ length: 10 }, (_, d) => as(d, 0)), signs: [...as(10 ** (most.current - 1), decimals)].map((x) => (/\p{Nd}/u.test(x) ? { x: '', at: --place } : { x, at: place })) };
  }, [most.current, decimals, locale]); // eslint-disable-line react-hooks/exhaustive-deps
  const there = (n: number, x: string, at: number) => (at > decimals ? n >= 10 ** at : at === decimals && !x ? true : keep || n % 10 ** (x ? decimals : at + 1) !== 0);
  const face = { ...PLAIN, lineHeight: LINE, color, fontFamily: font };
  return (
    <View {...runs(1, [s.reel, useWay() < 0 && { justifyContent: 'flex-end' }])}>
      <Text maxFontSizeMultiplier={1.4} style={face}>{'\u200b'}</Text>
      <Stand on={value < 0} was={from < 0} wide={wide['-']}><Text maxFontSizeMultiplier={1.4} style={face}>-</Text></Stand>
      {signs.map(({ x, at }) => (
        <Stand key={`${x}${at}`} on={there(now, x, at)} was={there(was, x, at)} wide={wide[x || '0'] ?? wide['0']}>
          {x ? <Text maxFontSizeMultiplier={1.4} style={face}>{x}</Text> : <Wheel to={Math.floor(now / 10 ** at)} from={Math.floor(was / 10 ** at)} figures={figures} face={face} wide={wide['0']} />}
        </Stand>
      ))}
    </View>
  );
}
/** Makes room for a figure or a sign, and closes it again. */
function Stand({ on, was, wide, children }: { on: boolean; was: boolean; wide: number; children: React.ReactNode }) {
  const t = useTheme(), v = useSharedValue(was ? 1 : 0);
  useEffect(() => { v.value = withSpring(on ? 1 : 0, t.spring); }, [on, v, t.spring]);
  const look = useAnimatedStyle(() => ({ width: Math.max(0, v.value * wide), opacity: Math.min(1, v.value * v.value) }));
  return <Animated.View style={[{ height: LINE * t.grown }, look]}>{children}</Animated.View>;
}
type Face = { fontSize: number; lineHeight: number; color: string; fontFamily?: string };
function Wheel({ to, from, figures, face, wide }: { to: number; from: number; figures: string[]; face: Face; wide: number }) {
  const t = useTheme(), p = useSharedValue(from);
  useEffect(() => { p.value = withSpring(to, t.spring); }, [to, p, t.spring]);
  return <>{figures.map((x, d) => <Figure key={d} {...{ d, p, face, wide }}>{x}</Figure>)}</>;
}
function Figure({ d, p, face, wide, children }: { d: number; p: SharedValue<number>; face: Face; wide: number; children: string }) {
  const line = LINE * useTheme().grown;
  const look = useAnimatedStyle(() => {
    let off = (d - p.value) % 10;
    if (off > 5) off -= 10;
    if (off < -5) off += 10;
    return { opacity: Math.max(0, 1 - Math.abs(off) * 1.1), transform: [{ translateY: off * line * 0.7 }] };
  });
  return <AnimatedText maxFontSizeMultiplier={1.4} style={[face, { position: 'absolute', left: 0, top: 0, width: wide + 1 }, look]}>{children}</AnimatedText>;
}

/** A number to type or to drag. The limits wait until you leave, so you can write 12 even if 1 is too little. */
export function NumberField({ value, onChange, min = -Infinity, max = Infinity, step = 1, decimals = `${step}`.split('.')[1]?.length ?? 0, locale: said, drag = true, limits, hint, input, ref, ...p }: Props) {
  const t = useTheme(p.look, said), { locale } = t, way = useWay(), edge = limits ?? ((v: number) => wordOf(t, v === max ? 'most' : 'least', '', v));
  const show = (n: number | null) => (n === null ? '' : typed(locale, n, [0, decimals]));
  // While someone writes, the text is theirs. Outside of that it follows the value.
  const [draft, setDraft] = useState<string | null>(null);
  const [note, setNote] = useState(''), [spot, setSpot] = useState({ x: 0, width: 0 }), field = useRef<any>(null);
  const round = (n: number) => Number(n.toFixed(decimals));
  const fit = (n: number) => Math.min(max, Math.max(min, round(n)));
  const now = useRef({ value, move: (_n: number, _from?: number) => {}, from: 0, zero: 0, edge: null as number | null });
  now.current.value = value;
  // What it rolls from, for as long as it rolls. What you type is simply there.
  const calm = useReducedMotion(), [roll, setRoll] = useState<number | null>(null), [pulled, setPulled] = useState(false), rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  const signs = useMemo(() => { const m = marks(locale); return ['0', '-', m.group, m.point]; }, [locale]), [wide, setWide] = useState<Wide>({}), [met, setMet] = useState(false);
  const still = () => { clearTimeout(rest.current); rest.current = setTimeout(() => setRoll(null), 520); };
  useEffect(() => () => clearTimeout(rest.current), []);
  now.current.move = (n: number, from = now.current.value ?? undefined) => {
    const next = fit(n);
    setDraft(null);
    setNote(next !== round(n) ? edge(next) : '');
    if (!calm && signs.every((x) => wide[x]) && from !== undefined && next !== from) { setRoll((o) => o ?? from); still(); }
    if (next !== now.current.value) { tick(); now.current.value = next; onChange(next); }
  };
  useHandle(ref, field, () => { setDraft(null); setNote(''); setRoll(null); onChange(null); });
  const start = (min > 0 ? min : 0);
  const by = (k: number) => now.current.move((now.current.value ?? start) + k * step);

  // The arrows darken under a mouse and reach out while they are pulled. At a limit they give a little, like something that is held.
  const near = useSharedValue(0), held = useSharedValue(0), give = useSharedValue(0);
  const arrows = useAnimatedStyle(() => ({ opacity: 0.62 + 0.38 * Math.max(near.value, held.value), transform: [{ translateX: way * give.value }, { scaleX: 1 + held.value * 0.16 + Math.abs(give.value) * 0.02 }] }));
  const grab = () => { now.current.from = now.current.value ?? start; now.current.zero = 0; now.current.edge = null; setPulled(true); setMet(true); };
  const letGo = () => { setPulled(false); still(); };
  const pull = (all: number) => {
    const x = all - now.current.zero, far = Math.abs(x);
    // One step for 8 points. The further away, the bigger the steps, and the way back is the same.
    const n = now.current.from + Math.sign(x) * Math.round(far / 8 + Math.max(0, (far - 80) / 16) ** 2 / 2) * step, next = fit(n);
    if (next !== now.current.value || next !== round(n)) now.current.move(n);
    if (next === round(n)) { if (now.current.edge !== null) { now.current.edge = null; give.value = withSpring(0, t.bounce); } return; }
    // It stands at the limit. Turning round answers at once, however far the finger went past it.
    now.current.from = next;
    now.current.zero = all - Math.sign(x) * 4;
    now.current.edge ??= all;
    give.value = Math.sign(x) * 6 * (1 - Math.exp(-Math.abs(all - now.current.edge) / 40));
  };
  const over = (on: number) => { near.value = withTiming(on, { duration: 120 }); };
  const pan = useMemo(() => Gesture.Pan().enabled(!p.disabled).minDistance(3)
    .onBegin(() => { held.value = withTiming(1, { duration: 100 }); scheduleOnRN(grab); })
    .onUpdate((e) => scheduleOnRN(pull, way * e.translationX))
    .onFinalize(() => { held.value = withTiming(0, { duration: 180 }); give.value = withSpring(0, t.bounce); scheduleOnRN(letGo); }),
    // The handlers read the latest numbers from a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [p.disabled, step, min, max, held, way, t.bounce]);

  return (
    <TextField
      {...p}
      ref={field}
      kind={decimals ? 'amount' : 'number'}
      value={draft ?? show(value)}
      hint={note || hint}
      over={met ? (
        <>
          <Ruler signs={signs} font={t.font} onWide={(x, w) => setWide((o) => (o[x] === w ? o : { ...o, [x]: w }))} />
          {roll !== null && value !== null && draft === null && <View aria-hidden style={[StyleSheet.absoluteFill, MEASURED, { pointerEvents: 'none' }]}><View style={[StyleSheet.absoluteFill, seat(p, t), way > 0 ? { left: spot.x } : { left: spot.x, right: 'auto', width: spot.width }]}><Reel value={value} from={roll} decimals={decimals} locale={locale} wide={wide} keep={pulled} color={t.text} font={t.font} /></View></View>}
        </>
      ) : undefined}
      onEnter={() => setMet(true)}
      onChange={(x) => {
        setDraft(x);
        setNote('');
        setRoll(null);
        const n = readNumber(x, locale);
        if (n === null) onChange(null);
        else if (n >= min && n <= max) onChange(round(n));
      }}
      input={join({
        ...(min < 0 && Platform.OS === 'ios' ? { inputMode: 'text' as const } : {}),
        style: [PLAIN, roll !== null && draft === null && ({ color: 'transparent', caretColor: t.text } as object)],
        onLayout: (e: any) => { const { x, width } = e.nativeEvent.layout; setSpot((o) => (o.x === x && o.width === width ? o : { x, width })); },
        onKeyPress: (e: any) => {
          const k = e.nativeEvent.key, up = k === 'ArrowUp' ? 1 : k === 'ArrowDown' ? -1 : 0;
          if (!up || p.disabled) return;
          e.preventDefault?.();
          by(up * (e.nativeEvent.shiftKey ? 10 : 1));
        },
      }, input)}
      onLeave={() => {
        if (draft === null) return;
        const n = readNumber(draft, locale);
        setDraft(null);
        if (n !== null) now.current.move(n, round(n));
      }}
      end={drag ? (
        <GestureDetector gesture={pan}>
          <View testID={within(input?.testID ?? p.testID, 'handle')} collapsable={false} aria-hidden style={s.grip} {...(Platform.OS === 'web' ? { onPointerEnter: () => { over(1); setMet(true); }, onPointerLeave: () => over(0) } : {})}>
            <Animated.View style={arrows}><Sign d={GRIP} size={20} color={t.text} /></Animated.View>
          </View>
        </GestureDetector>
      ) : undefined}
    />
  );
}

const s = StyleSheet.create({
  reel: { flex: 1, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  ruler: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
  rule: { position: 'absolute', left: 0, top: 0 },
  grip: { width: 44, height: 44, marginEnd: -13, alignItems: 'center', justifyContent: 'center', ...(Platform.OS === 'web' ? ({ cursor: 'ew-resize', touchAction: 'pan-y', userSelect: 'none' } as object) : {}) },
});
