import React, { createContext, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { FieldError } from './FieldError';
import { tick, useTheme, type Look } from './theme';

/** Where the name of a field stands. */
export type Place = 'above' | 'inside' | 'side' | 'hidden';
export type FieldProps = {
  label: string;
  value: string;
  onChange: (text: string) => void;
  /** A line below. It makes room for the reason when something is wrong. */
  hint?: string;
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

type Entry = { focus: () => void; wrong: () => boolean; last?: boolean };
const Group = createContext<{ add: (e: Entry) => () => void; next: (e: Entry) => void; isLast: (e: Entry) => boolean } | null>(null);

type FormProps = { children: React.ReactNode; /** Called only when every check is happy. */ onSubmit: () => void; style?: StyleProp<ViewStyle>; /** Off when the form already stands in a list that scrolls. */ scrolls?: boolean };
/**
 * Holds fields together. Enter goes to the next one, the last one sends. Sending first asks every
 * check and takes people to the first one that is wrong. The keyboard never covers the field.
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
  React.useImperativeHandle(ref, () => ({ submit: api.submit }), [api]);
  const inside = <Group.Provider value={api}>{children}</Group.Provider>;
  if (!scrolls || Platform.OS === 'web') return <View style={style}>{inside}</View>;
  return <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" contentContainerStyle={style}>{inside}</ScrollView>;
}

/** Everything a field knows about itself. The shell and the input both read it. */
export function useField({ value, check, error, disabled }: Pick<FieldProps, 'value' | 'check' | 'error' | 'disabled'>) {
  const id = useId().replace(/:/g, '');
  const input = useRef<any>(null);
  const [focus, setFocus] = useState(false);
  const [asked, setAsked] = useState(false);
  const found = (check && check(value)) || undefined;
  // It appears when you leave, and goes the moment it is right. After that it waits for you to leave again.
  if (asked && !found && focus) setAsked(false);
  // What the server said holds until the text changes.
  const [heard, setHeard] = useState({ error, value });
  if (heard.error !== error) setHeard({ error, value });
  const outside = error && heard.value === value ? error : undefined;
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

type ShellProps = Pick<FieldProps, 'label' | 'hint' | 'place' | 'look' | 'small' | 'optional' | 'lines' | 'disabled'> & { f: FieldState; filled: boolean; children: React.ReactNode; start?: React.ReactNode; end?: React.ReactNode; /** On the right of the line below. */ foot?: React.ReactNode; tall?: boolean };
/** One shell for every field: name, ground, ring, and a line below that is always there. */
export function Shell({ f, filled, label, hint, place = 'above', look, small, optional, lines = 1, disabled, children, start, end, foot, tall }: ShellProps) {
  const t = useTheme(look);
  const on = useSharedValue(0);
  const up = useSharedValue(f.focus || filled ? 1 : 0);
  const lifted = f.focus || filled;
  useEffect(() => { on.value = withTiming(f.focus ? 1 : 0, { duration: 130 }); }, [f.focus, on]);
  useEffect(() => { up.value = withTiming(lifted ? 1 : 0, { duration: 170 }); }, [lifted, up]);
  const rest = f.reason ? t.danger : t.look === 'filled' ? `${t.text}00` : t.strict ? '#85858d' : 'rgba(0,0,0,0.18)';
  const hot = f.reason ? t.danger : t.text;
  const ring = useAnimatedStyle(() => ({ borderColor: interpolateColor(on.value, [0, 1], [rest, hot]) }));
  const name = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - up.value) * 12 }, { scale: 1 + (1 - up.value) * (16 / 13 - 1) }] }));
  const plain = t.look === 'plain';
  const inside = place === 'inside';
  const height = inside ? 60 : small ? 44 : 52;
  const word = optional ? (typeof optional === 'string' ? optional : 'optional') : '';
  const text = { color: t.text, fontFamily: t.font };
  const title = place !== 'inside' && place !== 'hidden' && (
    <Pressable accessible={false} tabIndex={-1} aria-hidden onPress={() => f.input.current?.focus()} style={place === 'side' ? [s.side, { minHeight: height }] : s.above}>
      <Text maxFontSizeMultiplier={1.4} style={[s.label, text]}>{label}{!!word && <Text style={{ color: t.quiet, fontWeight: '400' }}>{`  ${word}`}</Text>}</Text>
    </Pressable>
  );
  const box = (
    <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: place === 'side' ? 190 : 'auto' }}>
      <Pressable accessible={false} tabIndex={-1} onPress={() => f.input.current?.focus()} disabled={disabled} style={[s.box, tall && { alignItems: 'flex-start' }, { minHeight: height, backgroundColor: t.look === 'filled' ? t.muted : 'transparent', borderRadius: plain ? 0 : t.radius, paddingHorizontal: plain ? 0 : 14, cursor: 'auto' as any }]}>
        {start}
        <View style={[s.hold, inside && { paddingTop: 20 }, tall && !inside && { paddingTop: small ? 4 : 8 }]}>
          {inside && <Animated.View aria-hidden style={[s.in, name]}><Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[s.tag, { color: t.quiet, fontFamily: t.font }]}>{label}{word ? `, ${word}` : ''}</Text></Animated.View>}
          {children}
        </View>
        {end}
        <Animated.View aria-hidden style={[s.ring, plain ? { borderWidth: 0, borderBottomWidth: f.focus || f.reason ? 2 : 1.5 } : { borderRadius: t.radius, borderWidth: f.focus || f.reason ? 2 : 1.5 }, ring]} />
      </Pressable>
      <View style={[s.foot, !plain && { paddingHorizontal: Math.min(14, t.radius) }, { minHeight: lines ? lines * 20 + 6 : 0 }, !lines && !f.reason && !hint && !foot && { paddingTop: 0 }]}>
        <FieldError nativeID={`${f.id}-n`} lines={lines} hint={hint}>{f.reason}</FieldError>
        {foot}
      </View>
    </View>
  );
  return <View style={[{ opacity: disabled ? 0.45 : 1 }, place === 'side' ? s.row : undefined]}>{title}{box}</View>;
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 },
  above: { alignSelf: 'flex-start', paddingBottom: 8 },
  side: { flexBasis: 96, flexGrow: 0, alignSelf: 'flex-start', justifyContent: 'center' },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
  box: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  hold: { flex: 1, minWidth: 0, justifyContent: 'center' },
  in: { position: 'absolute', left: 0, right: 0, top: 9, transformOrigin: '0 50%', pointerEvents: 'none' },
  tag: { fontSize: 13, lineHeight: 18 },
  ring: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, pointerEvents: 'none' },
  foot: { flexDirection: 'row', gap: 12, paddingTop: 6 },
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
