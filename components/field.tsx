import React, { createContext, useContext, useEffect, useId, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useReducedMotion } from './calm';
import { fade, FieldError } from './FieldError';
import { within, type Fit } from './fit';
import { useNeighbour } from './reach';
import { gain, lineColor, mix, roomOf, tallOf, ThemeProvider, tick, useTheme, wordOf, type Look, type Theme } from './theme';
import { useWay } from './way';
import { clearTimeout, document, getComputedStyle, window, type Element, type HTMLElement, type HTMLInputElement } from './web';
import { Text, Whole } from './words';

/** Where the name of a field stands. */
export type Place = 'above' | 'inside' | 'side' | 'hidden';
export type FieldProps = Fit & {
  label: string;
  value: string;
  onChange: (text: string) => void;
  /** A line below. It makes room for the reason when something is wrong. */
  hint?: string;
  /** Said in the same line once someone has put right what was wrong. It leaves with them. */
  good?: string;
  /** A reason from outside, for instance from your server. Empty it while you ask again, so the same words can come back. `true` marks the field as wrong and says nothing, for when the words stand somewhere else. */
  error?: string | boolean;
  /** For a form that checks on every key: `error` stays for as long as you hand it in. Without it the reason goes with the first key, because what a server said is old by then. */
  held?: boolean;
  /** Say what is wrong, or nothing. Asked when someone leaves the field, and then on every key until it is right. */
  check?: (text: string) => string | undefined | false;
  /** Quiet words in the empty line. Select and Combobox say `pick` from the `words` of your theme without it. */
  placeholder?: string;
  place?: Place;
  /** Its ground. Without it, the one from your theme. */
  look?: Look;
  small?: boolean;
  /** Adds the word "optional" to the name. Better than a star on all the others. */
  optional?: boolean | string;
  /** Room is kept below for a hint or a reason, one line of it, so nothing jumps. 0 gives it back until there is something to say. */
  lines?: number;
  disabled?: boolean;
};

/** What a ref on a field can do. */
export type FieldRef = { focus: () => void; blur: () => void; clear: () => void };

/** How far the words stand from the edge. Round ends eat into the line, so they start where the curve is over. An app that knows better says it in `sides`. */
export const insetOf = (t: Theme) => (t.look === 'plain' ? 0 : t.sides.field !== undefined ? roomOf(t, t.sides.field) : Math.max(Math.min(12, t.radius), roomOf(t, Math.max(14, Math.min(Math.round(t.radius * 0.72), 20)))));
/** Where the name above and the line below start: under the words when the box is round, at its edge when it is not. */
export const edgeOf = (t: Theme) => (t.radius < 8 || t.labelText.edge ? 0 : insetOf(t));
/** A line you write in takes the whole height, so a finger always lands on it. With the name inside, the words sit lower. */
export const seat = (p: { place?: Place; small?: boolean }, t: Theme, /** Words that may take a second line once they are large. */ grows?: boolean) => {
  const tall = highOf(t, p), more = airOf(t);
  const high = grows && t.grown > 1 ? { minHeight: tall - 2, paddingVertical: 8 } : { height: tall - 2 };
  return p.place === 'inside' ? { ...high, paddingTop: 20 + more + gain(t, NAME.lineHeight), paddingBottom: Math.max(0, 4 + more) } : high;
};
/** With the name inside: what your theme gives above the name and below the words, more or less than usual. Large words get their two lines on top of that. */
const airOf = (t: Theme) => (Math.max(54, tallOf({ ...t, grown: 1 }, 60)) - 60) / 2;
/** How high a field stands: roomy or tight, as your theme says, and never too low for a finger. */
export const highOf = (t: Theme, p: { place?: Place; small?: boolean }) => (p.place === 'inside' ? 60 + airOf(t) * 2 + gain(t, NAME.lineHeight + 20) : tallOf(t, p.small ? 44 : 'field'));
/** A thin line under a mouse, one step stronger. */
export const lineNear = (t: Theme) => (t.line ? (/^#\w{6}$/.test(t.line) ? mix(t.text, t.line, 0.3) : t.line) : t.strict ? '#5f5f66' : `${t.text}57`);
/** The ground when something is wrong: a breath of red that also shows at night. */
export const sore = (t: Theme) => `${t.danger}${night(t) ? '2e' : '17'}`;
export const night = (t: Theme) => parseInt(t.surface.slice(1, 3), 16) < 128;
/** For a field that is one button: a finger that rests on it lights up the whole field, as if somebody was in it already, and not only the words. A scroll that starts there does not. */
export function useRest() {
  const [rests, set] = useState(false), id = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(id.current), []);
  return { rests, wires: { onPressIn: () => { clearTimeout(id.current); id.current = setTimeout(() => set(true), 100); }, onPressOut: () => { clearTimeout(id.current); set(false); } } };
}
/** Signs in a field have air around them. This takes it off, so what you see lines up with the words. */
export const AIR = 3;
/** The name of a field has one size, wherever it stands. */
export const NAME = { fontSize: 14, lineHeight: 18 } as const;
/** The word behind the name of a field that can stay empty: yours, or the one of the theme. */
export const restOf = (t: Theme, optional?: boolean | string) => (optional ? (typeof optional === 'string' ? optional : wordOf(t, 'optional')) : '');
/**
 * Something that comes and goes at the end of a line, such as the cross that empties it. Its place is
 * always kept, so the text beside it never moves. Caught halfway, it turns round.
 */
export function Come({ on, style, children }: { on: boolean; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const t = useTheme(), calm = useReducedMotion();
  const [there, setThere] = useState(on);
  if (on && !there) setThere(true);
  const k = useSharedValue(on ? 1 : 0);
  useEffect(() => { k.value = on ? (calm ? withTiming(1, fade(140)) : withSpring(1, t.bounce)) : withTiming(0, fade(110), (done) => { if (done) scheduleOnRN(setThere, false); }); }, [on, k, calm, t.bounce]);
  const look = useAnimatedStyle(() => ({ opacity: Math.min(1, k.value * 1.5), transform: [{ scale: calm ? 1 : 0.6 + 0.4 * k.value }] }));
  return <Animated.View aria-hidden={!on} style={[style, { pointerEvents: on ? 'auto' : 'none' }, look]}>{there ? children : null}</Animated.View>;
}
/** Your theme for one field. Asleep, everything on it is one grey: nothing gets lighter than can be read. */
export function useFieldTheme(look?: Look, off?: boolean): Theme {
  const t = useTheme(look);
  return off ? { ...t, quiet: t.text } : t;
}

type Entry = { focus: () => void; wrong: () => boolean; last?: boolean };
const Group = createContext<{ add: (e: Entry) => () => void; next: (e: Entry) => void; isLast: (e: Entry) => boolean } | null>(null);

/**
 * On the web the keyboard lies over the page. This moves the page just so far that the end of the form,
 * where the button stands that sends it, can still be pressed, and the line you write in stays in view.
 */
function useReach(form: React.RefObject<any>) {
  const calm = useReducedMotion();
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const seen = window.visualViewport;
    let most = { w: window.innerWidth, h: window.innerHeight }, wait: ReturnType<typeof setTimeout> | undefined;
    const move = () => {
      const box = form.current as HTMLElement | null, on = document.activeElement as HTMLElement | null;
      if (!box || !on || !box.contains(on) || !on.matches('input, textarea')) return;
      const top = seen?.offsetTop ?? 0, high = seen?.height ?? window.innerHeight, line = on.getBoundingClientRect();
      // Only a keyboard takes this much. A form that is longer than a window is no reason to move the page.
      if (high > most.h - 120) return;
      const lid = document.elementsFromPoint(line.left + 1, top + 1).find((e: Element) => /fixed|sticky/.test(getComputedStyle(e).position))?.getBoundingClientRect().bottom ?? top;
      // The field begins at its name, if that stands above the line. With the name inside there is more room to move.
      let first = line.top;
      for (let e = on.parentElement; e && e !== box; e = e.parentElement) { const y = e.getBoundingClientRect().top; if (line.top - y > 48) break; first = Math.min(first, y); }
      const need = box.getBoundingClientRect().bottom + 12 - top - high, room = first - 8 - lid;
      if (need <= 0 || room <= 0) return;
      let page: Element | null = box.parentElement;
      while (page && !(/auto|scroll/.test(getComputedStyle(page).overflowY) && page.scrollHeight > page.clientHeight + 1)) page = page.parentElement;
      (page ?? document.scrollingElement)?.scrollBy({ top: Math.min(need, room), behavior: calm ? 'auto' : 'smooth' });
    };
    const look = () => {
      if (window.innerWidth !== most.w) most = { w: window.innerWidth, h: window.innerHeight };
      most.h = Math.max(most.h, window.innerHeight);
      clearTimeout(wait);
      // The keyboard needs a moment, and the browser first brings the line into view by itself.
      wait = setTimeout(move, 120);
    };
    const at = seen ?? window;
    at.addEventListener('resize', look);
    document.addEventListener('focusin', look);
    return () => { clearTimeout(wait); at.removeEventListener('resize', look); document.removeEventListener('focusin', look); };
  }, [form, calm]);
}

type FormProps = { children: React.ReactNode; /** Called only when every check is happy. */ onSubmit: () => void; style?: StyleProp<ViewStyle>; /** Off when the form already stands in a list that scrolls. */ scrolls?: boolean };
/**
 * Holds fields together. Enter goes to the next one, the last one sends. Sending first asks every
 * check and takes people to the first one that is wrong. The keyboard never covers the field, nor the button at the end.
 */
export function Form({ children, onSubmit, style, scrolls = true, ref }: FormProps & { ref?: React.Ref<{ submit: () => void }> }) {
  const all = useRef<Entry[]>([]);
  const send = useRef(onSubmit);
  send.current = onSubmit;
  const api = useMemo(() => {
    const submit = () => {
      const wrong = all.current.filter((e) => e.wrong());
      if (wrong.length) {
        tick('error');
        wrong[0].focus();
      } else send.current();
    };
    return {
      submit,
      add: (e: Entry) => {
        all.current.push(e);
        return () => { all.current = all.current.filter((x) => x !== e); };
      },
      isLast: (e: Entry) => all.current[all.current.length - 1] === e,
      // On the web Enter sends a form from any line. On a phone it goes on to the next field.
      next: (e: Entry) => {
        const to = all.current[all.current.indexOf(e) + 1];
        if (to && Platform.OS !== 'web') to.focus();
        else submit();
      },
    };
  }, []);
  const box = useRef<any>(null);
  useReach(box);
  useImperativeHandle(ref, () => ({ submit: api.submit }), [api]);
  const inside = <Group.Provider value={api}>{children}</Group.Provider>;
  if (!scrolls || Platform.OS === 'web') return <View ref={box} style={style}>{inside}</View>;
  return <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" contentContainerStyle={style}>{inside}</ScrollView>;
}

/**
 * Out of reach, and still there to be read and copied. React Native for the web turns `aria-disabled` into the real `disabled`, and
 * then neither a key nor a mouse gets into the line. So it is written here, for the ear, and `editable` holds the typing back. A phone needs no more than that.
 */
export function useAsleep(input: React.RefObject<any>, off?: boolean) {
  useEffect(() => {
    const el = Platform.OS === 'web' ? input.current : null;
    if (off) el?.setAttribute?.('aria-disabled', 'true');
    else el?.removeAttribute?.('aria-disabled');
  });
}

/** Everything a field knows about itself. The shell and the input both read it. */
export function useField({ value, check, error, held, disabled, testID, accessibilityHint }: Pick<FieldProps, 'value' | 'check' | 'error' | 'held' | 'disabled' | keyof Fit>) {
  const id = useId().replace(/:/g, '');
  const input = useRef<any>(null), box = useRef<any>(null);
  const [focus, setFocus] = useState(false);
  const [asked, setAsked] = useState(false);
  const [fixed, setFixed] = useState(false);
  const found = (check && check(value)) || undefined;
  // It appears when you leave, and goes the moment it is right. After that it waits for you to leave again.
  if (asked && !found && focus) { setAsked(false); setFixed(true); }
  if (fixed && (found || !focus)) setFixed(false);
  // What the server said holds until the text changes. What your own form says holds until it is gone.
  const [heard, setHeard] = useState<{ error?: string | boolean; value: string | null }>({ error, value });
  if (heard.error !== error) { setHeard({ error, value }); if (held && focus && !error) setFixed(true); }
  const outside = error && (held || heard.value === value) ? error : undefined;
  // Someone corrects it, but it is not right yet: your check goes on where the server stopped.
  if (error && heard.error === error && heard.value !== value && heard.value !== null) { setHeard({ error, value: null }); if (found) setAsked(true); }
  const wrong = (asked ? found : undefined) || outside, reason = typeof wrong === 'string' ? wrong : undefined;
  useAsleep(input, disabled);

  const now = useRef({ found, disabled });
  now.current = { found, disabled };
  const group = useContext(Group);
  const me = useMemo<Entry>(() => ({ focus: () => input.current?.focus(), wrong: () => { if (now.current.disabled) return false; setAsked(true); return !!now.current.found; } }), []);
  useEffect(() => group?.add(me), [group, me]);
  // Which field is last is only known once all of them are there.
  const [last, setLast] = useState(true);
  useEffect(() => { if (group) setLast(group.isLast(me)); }, [group, me, focus]);

  return {
    id, input, focus, reason,
    /** Something is wrong, with words for it or without. */
    wrong: !!wrong,
    /** It was wrong and is right now. */
    fixed,
    /** The frame, for things that open from it. */
    box,
    /** For the input itself. */
    wires: {
      onFocus: () => setFocus(true),
      // Out of reach it can be read, so it can be entered and left, but nobody is asked anything there and Enter sends nothing.
      onBlur: () => { setFocus(false); if (value && !disabled) setAsked(true); },
      onSubmitEditing: () => { if (disabled) return; if (group) group.next(me); else setAsked(true); },
      submitBehavior: (group && !last ? 'submit' : 'blurAndSubmit') as 'submit' | 'blurAndSubmit',
      returnKeyType: (group && !last ? 'next' : 'done') as 'next' | 'done',
      editable: !disabled,
      testID,
      accessibilityHint: reason ?? accessibilityHint,
      ...(Platform.OS === 'web' ? ({ 'aria-invalid': !!wrong, 'aria-describedby': `${id}-n` } as object) : null),
    },
  };
}
export type FieldState = ReturnType<typeof useField>;

/** What a field gives its input, and what your `input` adds. Both hear of an event, a style comes on top, in everything else yours counts. */
export function join(ours: TextInputProps, yours: TextInputProps = {}): TextInputProps {
  const all: any = { ...ours };
  for (const [k, mine] of Object.entries(yours)) {
    const was = all[k];
    if (mine === undefined) continue;
    // The return key is all yours. A form around it would be sent while you go to the next line.
    all[k] = k === 'style' ? [was, mine] : was && typeof mine === 'function' && k !== 'onSubmitEditing' ? (...x: unknown[]) => { was(...x); mine(...x); } : mine;
  }
  // The older word for the same thing. Ours would win over it.
  if (yours.blurOnSubmit !== undefined && !yours.submitBehavior) delete all.submitBehavior;
  return all;
}

/** Hands out the input itself. Only `clear` is ours: its own one empties the line and leaves your text as it was. */
export function useHandle(ref: React.Ref<FieldRef> | undefined, input: React.RefObject<any>, empty: () => void) {
  const now = useRef(empty);
  now.current = empty;
  // React Native puts its own `clear` back on every key, so this one can not be written over.
  useImperativeHandle(ref, () => input.current && Object.defineProperty(input.current, 'clear', { configurable: true, get: () => () => now.current(), set: () => {} }), [input]);
}

type ShellProps = Pick<FieldProps, 'label' | 'hint' | 'good' | 'place' | 'look' | 'small' | 'optional' | 'lines' | 'disabled' | 'testID'> & { f: FieldState; filled: boolean; children: React.ReactNode; start?: React.ReactNode; end?: React.ReactNode; /** At the end of the line below. */ foot?: React.ReactNode; tall?: boolean };
/** One shell for every field: name, ground, ring, and a line below that is always there. */
export function Shell({ f, filled, label, hint, good, place = 'above', look, small, optional, lines = 1, disabled, testID, children, start, end, foot, tall }: ShellProps) {
  const t = useFieldTheme(look, disabled), way = useWay();
  const on = useSharedValue(0), over = useSharedValue(0), bad = useSharedValue(f.wrong ? 1 : 0);
  const up = useSharedValue(f.focus || filled ? 1 : 0);
  const lifted = f.focus || filled;
  // What stands next to a field leaves it its half of the gap.
  useNeighbour(f.box);
  useEffect(() => { on.value = withTiming(f.focus ? 1 : 0, fade(130)); }, [f.focus, on]);
  useEffect(() => { up.value = withTiming(lifted ? 1 : 0, { duration: 170 }); }, [lifted, up]);
  useEffect(() => { bad.value = withTiming(f.wrong ? 1 : 0, fade(200)); }, [f.wrong, bad]);
  // A field has a ground or a line, never both. Someone writes: the ground turns light and gets one fine line.
  // Something is wrong: the ground takes a breath of red, and the reason below says the rest.
  const filledIn = t.look === 'filled', plain = t.look === 'plain', pen = t.lineWidth;
  const { text: ink, danger: red, surface, muted } = t;
  const rest = filledIn ? `${ink}00` : lineColor(t, '2e'), near = filledIn ? rest : lineNear(t), own = t.ring ?? ink, redRest = filledIn ? `${red}00` : red;
  const ring = useAnimatedStyle(() => {
    const calm = interpolateColor(bad.value, [0, 1], [interpolateColor(over.value, [0, 1], [rest, near]), redRest]);
    return { borderColor: interpolateColor(on.value, [0, 1], [calm, interpolateColor(bad.value, [0, 1], [own, red])]) };
  });
  // A line that is red already can not say by its colour that someone is in there. So it gets a point thicker, to the inside, where nothing hangs on it.
  const thick = useAnimatedStyle(() => { const wide = pen + on.value * bad.value; return plain ? { borderBottomWidth: wide } : { borderWidth: wide }; });
  // How far the name inside comes down while the field is empty.
  const sink = 12 + gain(t, 10);
  const name = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - up.value) * sink }, { scale: 1 + (1 - up.value) * (16 / NAME.fontSize - 1) }] }));
  const pad = insetOf(t), edge = edgeOf(t);
  const low = filledIn ? muted : (!plain && t.paper) || `${surface}00`, pink = filledIn ? sore(t) : low, high = filledIn && !disabled ? surface : low;
  const floor = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(on.value, [0, 1], [interpolateColor(bad.value, [0, 1], [low, pink]), high]) }));
  const wash = useAnimatedStyle(() => ({ opacity: over.value * (1 - on.value) }));
  const inside = place === 'inside';
  const height = highOf(t, { place, small }), more = inside ? airOf(t) : 0;
  const word = restOf(t, optional);
  const text = { color: ink, fontFamily: t.font };
  // The line below has its place from the start, or it takes one when there is something to say.
  const kept = !!lines || !!hint || !!foot;
  const title = place !== 'inside' && place !== 'hidden' && (
    <Pressable accessible={false} tabIndex={-1} aria-hidden disabled={disabled} onPress={() => f.input.current?.focus()} style={place === 'side' ? [s.side, { minHeight: height, paddingStart: edge, flexBasis: 88 + edge }] : [s.above, { paddingStart: edge, paddingBottom: roomOf(t, 8) }]}>
      <Text maxFontSizeMultiplier={1.4} style={[s.label, { fontSize: t.labelText.size, lineHeight: t.labelText.line ?? Math.round(t.labelText.size * 1.28), fontWeight: t.labelText.weight }, text]}>{label}{!!word && <Text style={{ color: t.quiet, fontWeight: '400' }}>{`  ${word}`}</Text>}</Text>
    </Pressable>
  );
  const box = (
    <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: place === 'side' ? 170 : 'auto' }}>
      <Pressable ref={f.box} accessible={false} tabIndex={-1} onPress={() => f.input.current?.focus()} onHoverIn={() => { over.value = withTiming(1, { duration: 120 }); }} onHoverOut={() => { over.value = withTiming(0, { duration: 180 }); }} disabled={disabled} style={[s.box, { gap: roomOf(t, 10) }, tall && { alignItems: 'flex-start' }, { minHeight: height, borderRadius: plain ? 0 : t.radius, paddingHorizontal: pad, cursor: 'auto' as any }]}>
        <Animated.View aria-hidden style={[s.floor, { borderRadius: plain ? 0 : t.radius }, floor]} />
        {filledIn && !disabled && <Animated.View aria-hidden style={[s.floor, { borderRadius: t.radius, backgroundColor: `${ink}08` }, wash]} />}
        {!!start && <View style={{ marginStart: -AIR }}>{start}</View>}
        <View style={[s.hold, tall && (inside ? { paddingTop: 20 + more + gain(t, NAME.lineHeight), paddingBottom: 6 + more } : { paddingVertical: (height - (small ? 34 : 34)) / 2 })]}>
          {inside && <Animated.View aria-hidden style={[s.in, { top: 9 + more, transformOrigin: way > 0 ? '0 50%' : '100% 50%' }, name]}><Whole line numberOfLines={1} maxFontSizeMultiplier={1.2} style={[s.tag, { color: t.quiet, fontFamily: t.font }]}>{`${label}${word ? `, ${word}` : ''}`}</Whole></Animated.View>}
          {children}
        </View>
        {!!end && <View style={s.end}>{end}</View>}
        <Animated.View aria-hidden style={[s.ring, plain ? { borderWidth: 0, borderBottomWidth: t.lineWidth } : { borderRadius: t.radius, borderWidth: t.lineWidth }, ring, thick]} />
      </Pressable>
      <View style={[s.foot, t.grown > 1 && { flexWrap: 'wrap', rowGap: 4 }, { paddingHorizontal: edge, paddingTop: kept ? roomOf(t, 6) : 0 }]}>
        <View style={[s.say, t.grown > 1 && { flexBasis: 'auto' }]}><FieldError testID={f.reason ? within(testID, 'error') : undefined} nativeID={`${f.id}-n`} lines={lines} gap={kept ? 0 : 6} hint={hint} good={f.fixed ? good : undefined}>{f.reason}</FieldError></View>
        {foot}
      </View>
    </View>
  );
  // Whatever stands in the field wears its look and its sleep too.
  return <ThemeProvider theme={t}><View style={[{ opacity: disabled ? 0.66 : 1 }, place === 'side' ? s.row : undefined]}>{title}{box}</View></ThemeProvider>;
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 },
  above: { alignSelf: 'flex-start' },
  side: { flexGrow: 0, alignSelf: 'flex-start', justifyContent: 'center' },
  label: { ...NAME },
  box: { flexDirection: 'row', alignItems: 'center' },
  hold: { flex: 1, minWidth: 0, justifyContent: 'center' },
  end: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  in: { position: 'absolute', start: 0, maxWidth: '81%', pointerEvents: 'none' },
  tag: { ...NAME },
  floor: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, pointerEvents: 'none' },
  ring: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, pointerEvents: 'none' },
  foot: { flexDirection: 'row', gap: 12 },
  say: { flex: 1, minWidth: 0 },
});

/**
 * Keeps the cursor where it was while the text is put into groups. Ask `where()` first, then say
 * with `put()` where it belongs in the new text.
 */
export function useCaret(input: React.RefObject<any>) {
  const at = useRef({ start: 0, end: 0 });
  const [sel, setSel] = useState<{ start: number; end: number } | undefined>(undefined);
  const next = useRef<number | null>(null);
  React.useLayoutEffect(() => {
    if (next.current === null || Platform.OS !== 'web') return;
    const el = input.current as HTMLInputElement | null;
    if (el && document.activeElement === el && el.selectionStart !== null) el.setSelectionRange(next.current, next.current);
    next.current = null;
  });
  return {
    /** Where the cursor stands in the text that was just typed. */
    where: (now: string, before: string) => (Platform.OS === 'web' ? input.current?.selectionStart ?? now.length : Math.max(0, at.current.start + now.length - (before.length - (at.current.end - at.current.start)))),
    put: (i: number) => {
      next.current = i;
      if (Platform.OS !== 'web') setSel({ start: i, end: i });
    },
    wires: { selection: sel, onSelectionChange: (e: any) => { at.current = e.nativeEvent.selection; if (sel) setSel(undefined); } },
  };
}
/** The place in `text` that has `n` signs of this kind before it. */
export function after(text: string, n: number, kind: RegExp) {
  let i = 0;
  for (; i < text.length && n > 0; i++) if (kind.test(text[i])) n--;
  return i;
}
export const howMany = (text: string, kind: RegExp) => [...text].filter((x) => kind.test(x)).length;
