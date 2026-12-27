import React, { useEffect, useRef, useState } from 'react';
import { View, type TextStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { Fit } from './fit';
import { useSeen } from './glance';
import { InkedSign, Spin, SwapText } from './parts';
import { asleep, buttonLook, buttonType, ground, light, loudVeil, missOf, Press, roomOf, roomy, toned, useTheme, useTwice, type Theme } from './theme';
import { clearTimeout } from './web';

type Props = Fit & { label: string; /** Give back a promise and it is busy by itself until that is done, also when it fails. */ onPress: () => unknown; /** Read out in place of the words, where they alone do not say enough: Extend Sewing machine by 3 days, for +3 days. */ says?: string; /** A path on a 24 grid. */ icon?: string; /** A sign after the words, for where it leads. */ end?: string; /** How loud it is. One main button a screen, `danger` for what cannot be undone. */ kind?: 'main' | 'quiet' | 'line' | 'plain' | 'danger'; /** Your colour or the one of danger for the words and the sign of a quiet, line or plain one, with a wash or a line of it. For what is red but not the main thing: Leave the group. */ tone?: 'accent' | 'danger'; /** Short for kind="quiet". */ quiet?: boolean; small?: boolean; /** What you say here counts more than the promise. */ busy?: boolean; /** What it says meanwhile, with light running through it. With an icon, the ring takes its place. Without words there is only a ring. */ busyLabel?: string; /** For what must not happen twice, like Pay: after a press it takes no other one for a second, or for as many milliseconds as you say. */ once?: boolean | number; disabled?: boolean };

const sum = (x: string) => Number(x.replace(/[^\d.]/g, '')) || 0;
/**
 * Words that change roll over, so the button you pressed says what became of it: only the letters that are new.
 * They may take two lines, then nothing rolls. A price that counts along stays plain as well.
 */
export function Words({ label, style, line, still, most }: { label: string; style: TextStyle; /** It never takes two lines. */ line?: boolean; /** This time they are just there. */ still?: boolean; most?: number }) {
  const last = useRef({ label, at: 0, still: false, down: false }), was = last.current;
  if (was.label !== label) {
    const now = Date.now(), counts = /\d/.test(label + was.label);
    last.current = { label, at: now, still: still || (counts && now - was.at < 250) || (!line && Math.max(label.length, was.label.length) >= 32), down: !!sum(label) && sum(label) < sum(was.label) };
  }
  return <SwapText glide most={most} wrap={!line} still={last.current.still} down={last.current.down} style={{ ...(line ? {} : { textWrap: 'balance' } as object), ...style }}>{label}</SwapText>;
}

/** The room on both sides of the words. */
const sideOf = (t: Theme, small?: boolean) => roomOf(t, small ? Math.max(14, Math.min(17, t.radius * 0.6)) : Math.max(20, Math.min(25, t.radius * 0.9)));
/** How far to pull a small button outwards so it stands in line with the words around it. Only in a style where buttons have no ground: there is nothing else to see. */
export const flush = (t: Theme, end = false) => (t.look === 'plain' ? -(sideOf(t, true) - (end ? 4 : 0)) : 0);

// What the app gets to say that it is busy. No finger that means it is back sooner, so a wrapper that hands down `busy={false}` all the time swallows nothing.
const MOMENT = 100;
/**
 * One press is one press. What works for a while gives back a promise or has a `busy`, and takes no second press until it is done or has said that it is busy.
 * Everything else can be pressed as fast as anybody likes: plus, plus, plus.
 */
function useWork(onPress: () => unknown, told?: boolean, once?: boolean | number) {
  const [works, setWorks] = useState(false), twice = useTwice(), shut = useRef<'' | 'work' | 'answer' | 'rest'>(''), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const free = () => { clearTimeout(timer.current); shut.current = ''; };
  const hold = (what: 'answer' | 'rest', ms: number) => { clearTimeout(timer.current); shut.current = what; timer.current = setTimeout(free, ms); };
  // The app has drawn again, so it had its chance to say that it is busy.
  useEffect(() => { if (shut.current === 'answer') free(); });
  const go = (e?: unknown) => {
    if (twice(e) || shut.current || (told ?? works)) return;
    const over = () => (once ? hold('rest', once === true ? 1000 : once) : free());
    shut.current = 'work';
    let work: any;
    try { work = onPress(); } catch (x) { over(); throw x; }
    const waits = typeof work?.then === 'function';
    if (told === undefined && waits) setWorks(true);
    // Its word counts more than the promise. It only gets a moment to say it.
    else if (told !== undefined && !once) { if (waits) timer.current = setTimeout(free, MOMENT); else hold('answer', MOMENT); }
    else if (!waits) over();
    // Not caught here: if nobody in the app waits for a failure, the app hears of it as before.
    if (waits) Promise.resolve(work).finally(() => { setWorks(false); over(); });
  };
  return [works, go] as const;
}

/** The plain one. Everything special has its own component. */
export function Button({ label, onPress, says, icon, end, quiet, kind = quiet ? 'quiet' : 'main', tone, small, busy: told, busyLabel, once, disabled, testID, accessibilityHint }: Props) {
  const t = useTheme();
  const [works, go] = useWork(onPress, told, once), busy = told ?? works;
  const calm = { ink: t.text, weight: t.buttonText.weight };
  const loud = kind === 'main' || kind === 'danger', shade = !loud && tone ? toned(t, tone, kind) : undefined;
  const awake = {
    main: () => buttonLook(t),
    quiet: () => ({ ...calm, face: ground(t) }),
    line: () => ({ ...calm, face: ground({ ...t, look: 'outline' }) }),
    plain: () => ({ ...calm, face: { backgroundColor: 'transparent' } }),
    danger: () => buttonLook({ ...t, accent: t.danger, onAccent: t.onDanger }),
  }[kind]();
  const { ink, face, weight, left } = { ...awake, left: 1, ...(disabled ? asleep(t, kind) : shade) };
  // Words that need two lines cannot roll. The ring stands in for them, and what it does is still read out.
  const meanwhile = busyLabel && Math.max(label.length, busyLabel.length) < 32 ? busyLabel : undefined;
  const at = useSharedValue(busy ? 1 : 0), [box, seen] = useSeen(!!busy), turns = busy && seen;
  useEffect(() => {
    at.value = withTiming(busy ? 1 : 0, { duration: busy ? 160 : 110 });
  }, [busy, at]);
  const some = useSharedValue(left);
  useEffect(() => {
    some.value = withTiming(left, { duration: 160 });
  }, [left, some]);
  const words = useAnimatedStyle(() => ({ opacity: (meanwhile ? 1 : 1 - at.value) * some.value }), [meanwhile]);
  const away = useAnimatedStyle(() => ({ opacity: 1 - at.value, transform: [{ scale: 1 - at.value * 0.3 }] }));
  const ring = useAnimatedStyle(() => ({ opacity: at.value, transform: [{ scale: 0.7 + at.value * 0.3 }] }));
  const size = small ? 18 : 20;
  const text = { color: ink, ...buttonType(t, small, weight) };
  // Round ends eat into the room beside the words.
  const side = sideOf(t, small), s = styles(t);
  return (
    <Press
      ref={box}
      testID={testID}
      accessibilityHint={accessibilityHint}
      soft
      give={small ? 0.04 : 0.02}
      radius={small && t.radius > 10 ? Math.min(18, t.radius * 0.78) : t.radius}
      hitSlop={missOf(t, small)}
      veil={disabled ? undefined : shade ? `${ink}12` : loud ? loudVeil(t, kind === 'danger') : undefined}
      accessibilityRole="button"
      accessibilityLabel={busy && busyLabel ? busyLabel : says ?? label}
      accessibilityState={{ disabled, busy }}
      aria-busy={busy}
      disabled={disabled}
      onPress={go}
      style={[s.box, small ? s.small : s.big, { paddingLeft: icon ? side - 4 : side, paddingRight: end ? side - 4 : side }, face]}
    >
      {/* The words keep their place while it works, so the button never changes size. */}
      <Animated.View style={[s.row, words]}>
        {icon && (
          <View>
            <Animated.View style={away}><InkedSign d={icon} size={size} color={ink} /></Animated.View>
            {turns && meanwhile && <Animated.View style={[s.over, ring]}><Spin color={ink} size={size} /></Animated.View>}
          </View>
        )}
        {meanwhile ? <SwapText busy={turns && !icon} low={light(ink) > 0.5 ? 0.82 : 0.68} down={!busy} hold={[label, meanwhile]} style={text}>{busy ? meanwhile : label}</SwapText> : <Words label={label} style={{ lineHeight: text.fontSize + 5, ...text }} />}
        {end && <Animated.View style={away}><InkedSign d={end} size={size} color={ink} /></Animated.View>}
      </Animated.View>
      {turns && !meanwhile && <Animated.View style={[s.over, ring]}><Spin color={ink} size={small ? 18 : 22} /></Animated.View>}
    </Press>
  );
}

const styles = roomy((r, h) => ({
  box: { alignItems: 'center', justifyContent: 'center' },
  big: { minHeight: h('button'), paddingVertical: Math.min(r(10), (h('button') - 24) / 2) },
  small: { minHeight: h('small'), minWidth: 44, paddingVertical: Math.max(0, Math.min(r(6), (h('small') - 24) / 2)) },
  row: { flexDirection: 'row', alignItems: 'center', gap: r(8) },
  over: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
}));
