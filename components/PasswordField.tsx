import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type TextInputProps } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';
import { useReducedMotion } from './calm';
import { insetOf, join, seat, useFieldTheme, type FieldProps, type FieldRef } from './field';
import { fade, TurnText } from './FieldError';
import { inline, within } from './fit';
import { TextField } from './TextField';
import { faceOf, penOf, Press, roomOf, roomy, tick, useTheme, wordOf } from './theme';
import { runs, useWay } from './way';
import { document, getComputedStyle, navigator, type HTMLElement, type HTMLInputElement } from './web';
import { Text, wordAlone } from './words';

type Props = FieldProps & {
  /** A new one, or the one people already have. Password managers need to know. */
  fresh?: boolean;
  /** A word or an eye at the end. */
  toggle?: 'word' | 'eye';
  /** What the button says. Without them, Show and Hide from the `words` of your theme. */
  /** Without it, `show` and `hide` from the `words` of your theme. */
  words?: [show: string, hide: string];
  /** What the button is called for the ear. Without it, the word and the label: Show password. */
  says?: [show: string, hide: string];
  /** Your rules for passwords that a phone makes up, in Apple's format. */
  rules?: string;
  icon?: string;
  /** For everything the input itself can do, such as the return key. */
  input?: TextInputProps;
  ref?: React.Ref<FieldRef>;
};

// The dots of many fonts are specks. On the web a line around each brings them all to one size, in the font you chose,
// and they always keep the same step, so nobody can read from the row how wide the letters are.
const SIZE = 16, BIG = 6.4, STEP = 10, OUT = 3;
const web = Platform.OS === 'web' && typeof document !== 'undefined';
// Firefox hides letters behind a larger sign, except on a Mac.
const MASK = web && /firefox/i.test(navigator.userAgent) && !/mac/i.test(navigator.userAgent) ? '\u25cf' : '\u2022';
type Dot = { /** How wide the sign stands. */ w: number; /** What it needs around it. */ line: number; /** From its left end to where the dot begins. */ lead: number };
const dots = new Map<string, Dot>();
/** The dot of a font. It is only kept once the font has arrived. */
function dotOf(font: string): Dot {
  const had = dots.get(font), c = had ? null : document.createElement('canvas').getContext('2d');
  if (had || !c) return had ?? { w: 5.6, line: 2.4, lead: -0.4 };
  // Drawn ten times larger, because a browser rounds to whole pixels.
  c.font = `400 ${SIZE * 10}px ${font}`;
  const m = c.measureText(MASK), ink = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) / 10, got = { w: m.width / 10, line: Math.max(0, BIG - ink), lead: (m.width / 10 - Math.max(BIG, ink)) / 2 };
  if (!document.fonts || document.fonts.check(c.font, MASK)) dots.set(font, got);
  return got;
}
const drawn = (d: Dot, font: string) => ({ fontFamily: font, fontSize: SIZE, WebkitTextStrokeWidth: d.line }) as object;
/** Where each letter of a text begins and how wide it is, drawn with this face. */
function places(text: string, face: { fontFamily?: string; fontSize: number }, near: HTMLElement) {
  const el = document.createElement('span');
  // The browser goes by the first letter, as in the line itself.
  el.dir = 'auto';
  Object.assign(el.style, { position: 'absolute', visibility: 'hidden', whiteSpace: 'pre', font: `400 ${face.fontSize}px ${face.fontFamily ?? getComputedStyle(near).fontFamily}` });
  el.textContent = text;
  near.appendChild(el);
  const from = el.getBoundingClientRect().left, line = document.createRange(), got: { char: string; x: number; w: number }[] = [];
  let i = 0;
  for (const char of text) {
    line.setStart(el.firstChild!, i);
    line.setEnd(el.firstChild!, (i += char.length));
    const r = line.getBoundingClientRect();
    got.push({ char, x: r.left - from, w: r.width });
  }
  el.remove();
  return got;
}

/** Shows and hides what you typed. Every dot turns into its letter, the cursor stays where it was. */
export function PasswordField({ fresh, toggle = 'word', words, says, rules, input, ref, ...p }: Props) {
  const t = useFieldTheme(p.look, p.disabled), calm = useReducedMotion(), way = useWay();
  const s = styles(t);
  const [open, setOpen] = useState(false);
  const [here, setHere] = useState(false);
  const field = useRef<any>(null);
  useImperativeHandle(ref, () => field.current, []);
  const at = useRef({ start: 0, end: 0 });
  const font = faceOf(t).fontFamily ?? 'system-ui, sans-serif', [, again] = useState(0);
  const dot = web ? dotOf(font) : { w: 0, line: 0, lead: 0 };
  useEffect(() => {
    if (!web || dots.has(font) || !document.fonts) return;
    let on = true;
    document.fonts.load(`${SIZE}px ${font}`, MASK).then(() => { if (on) again((n) => n + 1); }, () => {});
    return () => { on = false; };
  }, [font]);
  const seen = useSharedValue(0);
  const [row, setRow] = useState<ReturnType<typeof places> | null>(null);
  // From right to left the row stands at the other end, and still reads from the left.
  const last = row?.[row.length - 1], ends = last ? last.x + last.w : 0;
  const done = () => setRow(null);
  // iOS empties a hidden field on the first key after it was hidden. This remembers that it is about to.
  const shut = useRef(false);
  const flip = () => {
    tick();
    const el = web ? (field.current as HTMLInputElement | null) : null;
    const had = el && document.activeElement === el;
    if (el) at.current = { start: el.selectionStart ?? p.value.length, end: el.selectionEnd ?? p.value.length };
    if (el && p.value) {
      const all = places(p.value, { fontFamily: faceOf(t).fontFamily, fontSize: 16 }, el.parentElement!), last = all[all.length - 1];
      // A row that is longer than its field scrolls. There it simply changes.
      const fits = Math.max(last.x + last.w, all.length * STEP) < el.clientWidth;
      setRow(fits ? all : null);
      seen.value = withTiming(open ? 0 : 1, calm ? fade(160) : { duration: open ? 200 : 260, easing: Easing.linear }, (end) => { if (end) scheduleOnRN(done); });
    }
    shut.current = open && Platform.OS === 'ios';
    setOpen(!open);
    // Changing the kind of an input throws the cursor to the start. It goes back before anyone sees it.
    if (el) requestAnimationFrame(() => { if (had) el.focus(); el.setSelectionRange?.(at.current.start, at.current.end); });
  };
  const change = (x: string) => {
    const lost = shut.current && x.length === 1 && p.value.length > 1;
    shut.current = false;
    if (row) { seen.value = open ? 1 : 0; setRow(null); }
    p.onChange(lost ? p.value + x : x);
  };
  const two = words ?? [wordAlone(t, 'show'), wordAlone(t, 'hide')], label = says?.[open ? 1 : 0] ?? (words ? `${words[open ? 1 : 0]} ${inline(p.label)}` : wordOf(t, open ? 'hide' : 'show', inline(p.label)));
  // The eye stands in the round end like the cross does, and never sticks out over the edge.
  const pad = insetOf(t), pull = { marginEnd: pad > 14 ? -roomOf(t, 18) : t.sides.field !== undefined && t.look !== 'plain' ? -pad : -14 };
  return (
    <TextField
      {...p}
      ref={field}
      onChange={change}
      onEnter={() => setHere(true)}
      onLeave={() => setHere(false)}
      over={row ? (
        <View aria-hidden style={[StyleSheet.absoluteFill, seat(p, t), s.over]}>
          <View {...runs(1, [s.row, way < 0 && { alignSelf: 'flex-start', width: ends }])}>
            {/* An empty letter gives the line its height, so both texts stand on the same ground. */}
            <Text maxFontSizeMultiplier={1.4} style={[s.letter, { fontFamily: t.font }]}>{'\u200b'}</Text>
            {row.map((x, i) => <Letter key={i} {...x} i={i} from={way > 0 ? i * STEP - dot.lead : ends - (row.length - 1 - i) * STEP - dot.w + dot.lead} of={row.length} seen={seen} calm={calm} dot={dot} />)}
          </View>
        </View>
      ) : undefined}
      input={{ ...join({
        // A long row fades out instead of ending in half a dot.
        ...(web && !open && p.value ? { style: { ...drawn(dot, font), letterSpacing: STEP - dot.w, ...(way > 0 ? { marginStart: -OUT, textIndent: OUT - dot.lead } : { marginStart: dot.w - dot.lead - STEP }), textOverflow: 'clip', maskImage: `linear-gradient(to ${way > 0 ? 'left' : 'right'}, transparent, #000 14px${here && p.value.length * STEP > (field.current?.clientWidth ?? 1e4) ? ', #000 calc(100% - 18px), transparent' : ''})`, ...(row ? { color: 'transparent', caretColor: t.text } : {}) } as object } : row ? { style: { color: 'transparent', caretColor: t.text } as object } : {}),
        autoComplete: fresh ? 'new-password' : 'current-password',
        textContentType: fresh ? 'newPassword' : 'password',
        passwordRules: rules,
        autoCapitalize: 'none',
        autoCorrect: false,
        spellCheck: false,
      }, input), secureTextEntry: !open }}
      end={
        // Pressing it with a mouse must not take the cursor out of the field.
        <View {...(Platform.OS === 'web' ? ({ onMouseDown: (e: any) => e.preventDefault() } as object) : {})}>
          <Press testID={within(input?.testID ?? p.testID, 'eye')} inset veil="transparent" touch={`${t.text}12`} give={0.06} radius={Math.max(4, Math.min(t.radius - 4, 22))} accessibilityRole="button" accessibilityLabel={label} disabled={p.disabled} onPress={flip} style={[s.press, toggle === 'eye' ? [s.eye, pull] : s.words]}>
            {toggle === 'eye' ? <Eye open={open} /> : (
              <View aria-hidden>
                {/* Both words give the room, so the button keeps its width. */}
                {two.map((w) => <View key={w} style={s.hold}><Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[s.word, { fontFamily: t.font }]}>{w}</Text></View>)}
                <TurnText right style={s.word}>{two[open ? 1 : 0]}</TurnText>
              </View>
            )}
          </Press>
        </View>
      }
    />
  );
}

/** A dot goes to the place of its letter and becomes it. The letter itself never moves. */
function Letter({ char, x, w, i, from, of, seen, calm, dot }: { char: string; x: number; w: number; i: number; /** Where its dot stands. */ from: number; of: number; seen: SharedValue<number>; calm: boolean; dot: Dot }) {
  const t = useTheme();
  const s = styles(t);
  const wave = of > 1 ? Math.min(0.45, of * 0.035) : 0, late = of > 1 ? (i / (of - 1)) * wave : 0;
  const to = x + w / 2 - dot.w / 2;
  const mine = (all: number) => { 'worklet'; return Math.max(0, Math.min(1, (all - late) / (1 - wave))); };
  const spot = useAnimatedStyle(() => { const k = calm ? seen.value : mine(seen.value), e = 1 - (1 - k) ** 3; return { opacity: Math.min(1, 2 - k * 2.6), transform: [{ translateX: calm ? from : from + (to - from) * e }, { scale: calm ? 1 : 1 - e * 0.55 }] }; });
  const real = useAnimatedStyle(() => { const k = calm ? seen.value : mine(seen.value); return { opacity: Math.max(0, Math.min(1, k * 2.2 - 0.8)) }; });
  return (
    <>
      <Animated.View style={[s.spot, spot]}><Text style={[drawn(dot, faceOf(t).fontFamily ?? 'system-ui, sans-serif'), { color: t.text }]}>{MASK}</Text></Animated.View>
      <Animated.View style={[s.spot, { left: x }, real]}><Text maxFontSizeMultiplier={1.4} style={[s.letter, { color: t.text, fontFamily: t.font }]}>{char}</Text></Animated.View>
    </>
  );
}

const Line = Animated.createAnimatedComponent(Path);
/** An eye that shuts: the upper lid comes down on the lower one, and the lashes show. */
function Eye({ open }: { open: boolean }) {
  const t = useTheme(), calm = useReducedMotion();
  const k = useSharedValue(open ? 1 : 0);
  useEffect(() => { k.value = withTiming(open ? 1 : 0, calm ? fade(160) : { duration: open ? 200 : 240, easing: Easing.inOut(Easing.cubic) }); }, [open, k, calm]);
  // Without motion there are only the two ends, one over the other.
  const lid = (from: number, to: number) => { 'worklet'; const e = calm ? (k.value > 0.5 ? 1 : 0) : k.value, y = 12 - 1.5 * e, m = from + (to - from) * e; return `M${3 + e} ${y}C${3.8 + e} ${y + (m - 12) * 0.36} 6.800 ${m} 12 ${m}S${20.2 - e} ${y + (m - 12) * 0.36} ${21 - e} ${y}`; };
  const upper = useAnimatedProps(() => ({ d: lid(6, 14.7) })), lower = useAnimatedProps(() => ({ d: lid(18, 14.7) }));
  const ball = useAnimatedProps(() => { const e = calm ? (k.value > 0.5 ? 1 : 0) : k.value, r = 2.5 * Math.max(0.01, 1 - e * 1.8), y = 12 + e * 2; return { d: `M12 ${y - r}a${r} ${r} 0 1 0 0 ${2 * r} ${r} ${r} 0 1 0 0 ${-2 * r}`, strokeOpacity: e > 0.5 ? 0 : 1 }; });
  const lashes = useAnimatedProps(() => { const e = Math.max(0, (calm ? (k.value > 0.5 ? 1 : 0) : k.value) * 2 - 1); return { d: `M12 14.700v${3.3 * e}M6.800 13.200l${-1.8 * e} ${2.8 * e}M17.200 13.200l${1.8 * e} ${2.8 * e}`, strokeOpacity: e > 0.02 ? 1 : 0 }; });
  const dim = useAnimatedStyle(() => ({ opacity: calm ? Math.abs(k.value * 2 - 1) : 1 }));
  const line = { stroke: t.text, strokeWidth: penOf(t, 22), strokeLinecap: t.ends === 'sharp' ? 'butt' : 'round', strokeLinejoin: t.ends === 'sharp' ? 'miter' : 'round' } as const;
  return (
    <Animated.View style={dim}>
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Line animatedProps={upper} {...line} /><Line animatedProps={lower} {...line} /><Line animatedProps={ball} {...line} /><Line animatedProps={lashes} {...line} />
      </Svg>
    </Animated.View>
  );
}

const styles = roomy((r) => ({
  over: { justifyContent: 'center', overflow: 'hidden', marginStart: -OUT, paddingStart: OUT, pointerEvents: 'none' },
  row: { flexDirection: 'row' },
  spot: { position: 'absolute', left: 0, top: 0, bottom: 0, justifyContent: 'center' },
  letter: { fontSize: 16, fontWeight: '400', ...(Platform.OS === 'web' ? ({ whiteSpace: 'pre' } as object) : {}) },
  press: { height: 44, alignItems: 'center', justifyContent: 'center' },
  words: { minWidth: 48, paddingHorizontal: r(10), marginEnd: -r(10), alignItems: 'flex-end' },
  eye: { width: 44 },
  hold: { height: 0, overflow: 'hidden', opacity: 0 },
  word: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
}));
