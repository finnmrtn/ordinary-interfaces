import React, { createContext, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { fade, FieldError } from './FieldError';
import { roomOf, tallOf, ThemeProvider, tick, useTheme, type Look, type Theme } from './theme';

/** Where the name of a field stands. */
export type Place = 'above' | 'inside' | 'side' | 'hidden';
export type FieldProps = {
  label: string;
  value: string;
  onChange: (text: string) => void;
  /** A line below. It makes room for the reason when something is wrong. */
  hint?: string;
  /** Said in the same line once someone has put right what was wrong. It leaves with them. */
  good?: string;
  /** A reason from outside, for instance from your server. */
  error?: string;
  /** Say what is wrong, or nothing. Asked when someone leaves the field, and then on every key until it is right. */
  check?: (text: string) => string | undefined | false;
  placeholder?: string;
  place?: Place;
  /** Its ground. Without it, the one from your theme. */
  look?: Look;
  small?: boolean;
  /** Adds the word "optional" to the name. Better than a star on all the others. */
  optional?: boolean | string;
  /** Lines kept free below. 0 takes the line away until there is something to say. */
  lines?: number;
  disabled?: boolean;
};

/** How far the words stand from the edge. Round ends eat into the line, so they start where the curve is over. */
export const insetOf = (t: Theme) => (t.look === 'plain' ? 0 : Math.max(Math.min(12, t.radius), roomOf(t, Math.max(14, Math.min(Math.round(t.radius * 0.72), 20)))));
/** Where the name above and the line below start: under the words when the box is round, at its edge when it is not. */
export const edgeOf = (t: Theme) => (t.radius < 8 ? 0 : insetOf(t));
/** A line you write in takes the whole height, so a finger always lands on it. With the name inside, the words sit lower. */
export const seat = (p: { place?: Place; small?: boolean }, t: Theme) => {
  const tall = highOf(t, p), more = (tall - 60) / 2;
  return p.place === 'inside' ? { height: tall - 2, paddingTop: 20 + more, paddingBottom: Math.max(0, 4 + more) } : { height: tall - 2 };
};
/** How high a field stands: roomy or tight, as your theme says, and never too low for a finger. */
export const highOf = (t: Theme, p: { place?: Place; small?: boolean }) => (p.place === 'inside' ? Math.max(54, tallOf(t, 60)) : tallOf(t, p.small ? 44 : 52));
/** The ground when something is wrong: a breath of red that also shows at night. */
export const sore = (t: Theme) => `${t.danger}${night(t) ? '2e' : '17'}`;
export const night = (t: Theme) => parseInt(t.surface.slice(1, 3), 16) < 128;
/** Signs in a field have air around them. This takes it off, so what you see lines up with the words. */
export const AIR = 3;
/** The name of a field has one size, wherever it stands. */
export const NAME = { fontSize: 14, lineHeight: 18 } as const;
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
    let most = { w: innerWidth, h: innerHeight }, wait: ReturnType<typeof setTimeout> | undefined;
    const move = () => {
      const box = form.current as HTMLElement | null, on = document.activeElement as HTMLElement | null;
      if (!box || !on || !box.contains(on) || !on.matches('input, textarea')) return;
      const top = seen?.offsetTop ?? 0, high = seen?.height ?? innerHeight, line = on.getBoundingClientRect();
      // Only a keyboard takes this much. A form that is longer than a window is no reason to move the page.
      if (high > most.h - 120) return;
      const lid = document.elementsFromPoint(line.left + 1, top + 1).find((e) => /fixed|sticky/.test(getComputedStyle(e).position))?.getBoundingClientRect().bottom ?? top;
      const need = box.getBoundingClientRect().bottom + 12 - top - high, room = line.top - 32 - lid;
      if (need <= 0 || room <= 0) return;
      let page: Element | null = box.parentElement;
      while (page && !(/auto|scroll/.test(getComputedStyle(page).overflowY) && page.scrollHeight > page.clientHeight + 1)) page = page.parentElement;
      (page ?? document.scrollingElement)?.scrollBy({ top: Math.min(need, room), behavior: calm ? 'auto' : 'smooth' });
    };
    const look = () => {
      if (innerWidth !== most.w) most = { w: innerWidth, h: innerHeight };
      most.h = Math.max(most.h, innerHeight);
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
  React.useImperativeHandle(ref, () => ({ submit: api.submit }), [api]);
  const inside = <Group.Provider value={api}>{children}</Group.Provider>;
  if (!scrolls || Platform.OS === 'web') return <View ref={box} style={style}>{inside}</View>;
  return <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" contentContainerStyle={style}>{inside}</ScrollView>;
}

/** Everything a field knows about itself. The shell and the input both read it. */
export function useField({ value, check, error, disabled }: Pick<FieldProps, 'value' | 'check' | 'error' | 'disabled'>) {
  const id = useId().replace(/:/g, '');
  const input = useRef<any>(null), box = useRef<any>(null);
  const [focus, setFocus] = useState(false);
  const [asked, setAsked] = useState(false);
  const [fixed, setFixed] = useState(false);
  const found = (check && check(value)) || undefined;
  // It appears when you leave, and goes the moment it is right. After that it waits for you to leave again.
  if (asked && !found && focus) { setAsked(false); setFixed(true); }
  if (fixed && (found || !focus)) setFixed(false);
  // What the server said holds until the text changes.
  const [heard, setHeard] = useState<{ error?: string; value: string | null }>({ error, value });
  if (heard.error !== error) setHeard({ error, value });
  const outside = error && heard.value === value ? error : undefined;
  // Someone corrects it, but it is not right yet: your check goes on where the server stopped.
  if (error && heard.error === error && heard.value !== value && heard.value !== null) { setHeard({ error, value: null }); if (found) setAsked(true); }
  const reason = (asked ? found : undefined) || outside;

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
    /** It was wrong and is right now. */
    fixed,
    /** The frame, for things that open from it. */
    box,
    /** For the input itself. */
    wires: {
      onFocus: () => setFocus(true),
      onBlur: () => { setFocus(false); if (value) setAsked(true); },
      onSubmitEditing: () => (group ? group.next(me) : setAsked(true)),
      submitBehavior: (group && !last ? 'submit' : 'blurAndSubmit') as 'submit' | 'blurAndSubmit',
      returnKeyType: (group && !last ? 'next' : 'done') as 'next' | 'done',
      editable: !disabled,
      ...(Platform.OS === 'web' ? ({ 'aria-invalid': !!reason, 'aria-describedby': `${id}-n`, 'aria-disabled': disabled } as object) : { accessibilityHint: reason }),
    },
  };
}
export type FieldState = ReturnType<typeof useField>;

type ShellProps = Pick<FieldProps, 'label' | 'hint' | 'good' | 'place' | 'look' | 'small' | 'optional' | 'lines' | 'disabled'> & { f: FieldState; filled: boolean; children: React.ReactNode; start?: React.ReactNode; end?: React.ReactNode; /** On the right of the line below. */ foot?: React.ReactNode; tall?: boolean };
/** One shell for every field: name, ground, ring, and a line below that is always there. */
export function Shell({ f, filled, label, hint, good, place = 'above', look, small, optional, lines = 1, disabled, children, start, end, foot, tall }: ShellProps) {
  const t = useFieldTheme(look, disabled);
  const on = useSharedValue(0), over = useSharedValue(0), bad = useSharedValue(f.reason ? 1 : 0);
  const up = useSharedValue(f.focus || filled ? 1 : 0);
  const lifted = f.focus || filled;
  useEffect(() => { on.value = withTiming(f.focus ? 1 : 0, fade(130)); }, [f.focus, on]);
  useEffect(() => { up.value = withTiming(lifted ? 1 : 0, { duration: 170 }); }, [lifted, up]);
  useEffect(() => { bad.value = withTiming(f.reason ? 1 : 0, fade(200)); }, [f.reason, bad]);
  // A field has a ground or a line, never both. Someone writes: the ground turns light and gets one fine line.
  // Something is wrong: the ground takes a breath of red, and the reason below says the rest.
  const filledIn = t.look === 'filled';
  const { text: ink, danger: red, surface, muted } = t;
  const rest = filledIn ? `${ink}00` : t.strict ? '#85858d' : `${ink}2e`, near = filledIn ? rest : t.strict ? '#5f5f66' : `${ink}57`, redRest = filledIn ? `${red}00` : red;
  const ring = useAnimatedStyle(() => {
    const calm = interpolateColor(bad.value, [0, 1], [interpolateColor(over.value, [0, 1], [rest, near]), redRest]);
    return { borderColor: interpolateColor(on.value, [0, 1], [calm, interpolateColor(bad.value, [0, 1], [ink, red])]) };
  });
  const name = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - up.value) * 12 }, { scale: 1 + (1 - up.value) * (16 / NAME.fontSize - 1) }] }));
  const plain = t.look === 'plain', pad = insetOf(t), edge = edgeOf(t);
  const low = filledIn ? muted : `${surface}00`, pink = filledIn ? sore(t) : low, high = filledIn ? surface : low;
  const floor = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(on.value, [0, 1], [interpolateColor(bad.value, [0, 1], [low, pink]), high]) }));
  const wash = useAnimatedStyle(() => ({ opacity: over.value * (1 - on.value) }));
  const inside = place === 'inside';
  const height = highOf(t, { place, small }), more = inside ? (height - 60) / 2 : 0;
  const word = optional ? (typeof optional === 'string' ? optional : 'optional') : '';
  const text = { color: ink, fontFamily: t.font };
  // The line below has its place from the start, or it takes one when there is something to say.
  const kept = !!lines || !!hint || !!foot;
  const title = place !== 'inside' && place !== 'hidden' && (
    <Pressable accessible={false} tabIndex={-1} aria-hidden disabled={disabled} onPress={() => f.input.current?.focus()} style={place === 'side' ? [s.side, { minHeight: height, paddingLeft: edge, flexBasis: 88 + edge }] : [s.above, { paddingLeft: edge, paddingBottom: roomOf(t, 8) }]}>
      <Text maxFontSizeMultiplier={1.4} style={[s.label, text]}>{label}{!!word && <Text style={{ color: t.quiet, fontWeight: '400' }}>{`  ${word}`}</Text>}</Text>
    </Pressable>
  );
  const box = (
    <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: place === 'side' ? 170 : 'auto' }}>
      <Pressable ref={f.box} accessible={false} tabIndex={-1} onPress={() => f.input.current?.focus()} onHoverIn={() => { over.value = withTiming(1, { duration: 120 }); }} onHoverOut={() => { over.value = withTiming(0, { duration: 180 }); }} disabled={disabled} style={[s.box, { gap: roomOf(t, 10) }, tall && { alignItems: 'flex-start' }, { minHeight: height, borderRadius: plain ? 0 : t.radius, paddingHorizontal: pad, cursor: 'auto' as any }]}>
        <Animated.View aria-hidden style={[s.floor, { borderRadius: plain ? 0 : t.radius }, floor]} />
        {filledIn && !disabled && <Animated.View aria-hidden style={[s.floor, { borderRadius: t.radius, backgroundColor: `${ink}08` }, wash]} />}
        {!!start && <View style={{ marginLeft: -AIR }}>{start}</View>}
        <View style={[s.hold, tall && (inside ? { paddingTop: 20 + more, paddingBottom: 6 + more } : { paddingVertical: (height - (small ? 34 : 34)) / 2 })]}>
          {inside && <Animated.View aria-hidden style={[s.in, { top: 9 + more }, name]}><Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[s.tag, { color: t.quiet, fontFamily: t.font }]}>{label}{word ? `, ${word}` : ''}</Text></Animated.View>}
          {children}
        </View>
        {!!end && <View style={s.end}>{end}</View>}
        <Animated.View aria-hidden style={[s.ring, plain ? { borderWidth: 0, borderBottomWidth: 1.5 } : { borderRadius: t.radius, borderWidth: 1.5 }, ring]} />
      </Pressable>
      <View style={[s.foot, { paddingHorizontal: edge, paddingTop: kept ? roomOf(t, 6) : 0 }]}>
        <View style={s.say}><FieldError nativeID={`${f.id}-n`} lines={lines} gap={kept ? 0 : 6} hint={hint} good={f.fixed ? good : undefined}>{f.reason}</FieldError></View>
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
  label: { ...NAME, fontWeight: '500' },
  box: { flexDirection: 'row', alignItems: 'center' },
  hold: { flex: 1, minWidth: 0, justifyContent: 'center' },
  end: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  in: { position: 'absolute', left: 0, maxWidth: '81%', transformOrigin: '0 50%', pointerEvents: 'none' },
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
    if (el && document.activeElement === el) el.setSelectionRange(next.current, next.current);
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
