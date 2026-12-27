import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { View, type TextStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { Fit } from './fit';
import { useSeen } from './glance';
import { InkedSign, Spin, SwapText } from './parts';
import { asleep, buttonLook, buttonType, ground, light, loudVeil, missOf, Press, roomy, sideOf, toned, useTheme, useTwice, type Theme } from './theme';
import { clearTimeout } from './web';
import { grownBy, leastOf, pieces, useLongest } from './words';

type Props = Fit & { label: string; /** Give back a promise and it is busy by itself until that is done, also when it fails. */ onPress: () => unknown; /** Read out in place of the words, where they alone do not say enough: Extend Sewing machine by 3 days, for +3 days. */ says?: string; /** A path on a 24 grid. */ icon?: string; /** A sign after the words, for where it leads. */ end?: string; /** How loud it is. One main button a screen, `danger` for what cannot be undone. */ kind?: 'main' | 'quiet' | 'line' | 'plain' | 'danger'; /** Your colour or the one of danger for the words and the sign of a quiet, line or plain one, with a wash or a line of it. For what is red but not the main thing: Leave the group. */ tone?: 'accent' | 'danger'; /** With kind="line" and a tone: the line in the full colour too, for the main button of an app that draws it so. */ strong?: boolean; /** Short for kind="quiet". */ quiet?: boolean; /** With kind="plain": its words stand at the edge of what is around, on this side or on both. The ground for the finger reaches out over that edge, never further than 16. */ flush?: 'start' | 'end' | true; small?: boolean; /** What you say here counts more than the promise. */ busy?: boolean; /** What it says meanwhile, with light running through it. With an icon, the ring takes its place. Without words there is only a ring. */ busyLabel?: string; /** For what must not happen twice, like Pay: after a press it takes no other one for a second, or for as many milliseconds as you say. */ once?: boolean | number; disabled?: boolean };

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
export function Button({ label, onPress, says, icon, end, quiet, kind = quiet ? 'quiet' : 'main', tone, strong, flush: edge, small, busy: told, busyLabel, once, disabled, testID, accessibilityHint }: Props) {
  const t = useTheme();
  const [works, go] = useWork(onPress, told, once), busy = told ?? works;
  const calm = { ink: t.text, weight: t.buttonText.weight };
  const loud = kind === 'main' || kind === 'danger', shade = !loud && tone ? toned(t, tone, kind, strong) : undefined;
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
  const type = buttonType(t, small, weight), side = sideOf(t, small), s = styles(t), signs = (icon ? size + s.row.gap : 0) + (end ? size + s.row.gap : 0);
  // At the edge there are only the words to see. Their ground lies over it, but not past the edge of a small screen.
  const out = kind === 'plain' ? edge : undefined, before = out && out !== 'end', behind = out && out !== 'start';
  const padL = Math.min(icon ? side - 4 : side, before ? OUT : Infinity), padR = Math.min(end ? side - 4 : side, behind ? OUT : Infinity);
  // A long word in a narrow button, or in large text: first the room at the sides gives way, then the size of the words, last come dots.
  const [wide, setWide] = useState(0), about = useRef(0), now = useRef(0), [long, probes] = useLongest(meanwhile ? [label, meanwhile] : pieces(label), { ...type, fontFamily: t.font }, 1.4, (w) => { about.current = w + padL + padR + signs; return !!wide && about.current > wide; });
  useLayoutEffect(() => { if (now.current !== wide && about.current > now.current) setWide(now.current); });
  // Both widths are rounded, so there is a little to spare. Else a button as wide as its words would get smaller and smaller.
  const room = wide - signs + 1.5, less = long ? Math.max(0, Math.ceil((long + padL + padR - room) / 2)) : 0, left1 = less ? Math.max(Math.min(AIR, padL), padL - less) : padL, right1 = less ? Math.max(Math.min(AIR, padR), padR - less) : padR, free = room - left1 - right1;
  const fine = long && long > free ? Math.max(leastOf(grownBy(t, 1.4)), Math.floor((free / long) * type.fontSize * 4) / 4) : type.fontSize, dots = !!long && (long * fine) / type.fontSize > free;
  const text = { color: ink, ...type, fontSize: fine };
  const button = (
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
      onLayout={(e) => { now.current = e.nativeEvent.layout.width; if (about.current > now.current || wide) setWide(now.current); }}
      style={[s.box, small ? s.small : s.big, { paddingStart: left1, paddingEnd: right1 }, out && out !== true && { alignItems: out === 'start' ? 'flex-start' : 'flex-end' }, face]}
    >
      {/* The words keep their place while it works, so the button never changes size. */}
      <Animated.View style={[s.row, dots && { maxWidth: '100%' }, words]}>
        {icon && (
          <View>
            <Animated.View style={away}><InkedSign d={icon} size={size} color={ink} /></Animated.View>
            {turns && meanwhile && <Animated.View style={[s.over, ring]}><Spin color={ink} size={size} /></Animated.View>}
          </View>
        )}
        {meanwhile ? <SwapText busy={turns && !icon} low={light(ink) > 0.5 ? 0.82 : 0.68} down={!busy} hold={[label, meanwhile]} style={text}>{busy ? meanwhile : label}</SwapText> : <Words label={label} line={dots} style={{ lineHeight: text.fontSize + 5, ...text }} />}
        {end && <Animated.View style={away}><InkedSign d={end} size={size} color={ink} /></Animated.View>}
      </Animated.View>
      {turns && !meanwhile && <Animated.View style={[s.over, ring]}><Spin color={ink} size={small ? 18 : 22} /></Animated.View>}
      {probes}
    </Press>
  );
  return out ? <View style={{ marginStart: before ? -left1 : 0, marginEnd: behind ? -right1 : 0 }}>{button}</View> : button;
}
/** So far a flush button reaches over the edge. That much room has every screen at its sides. */
const OUT = 16;
/** This much always stays beside the words. */
const AIR = 6;

const styles = roomy((r, h) => ({
  box: { alignItems: 'center', justifyContent: 'center' },
  big: { minHeight: h('button'), paddingVertical: Math.min(r(10), (h('button') - 24) / 2) },
  small: { minHeight: h('small'), minWidth: 44, paddingVertical: Math.max(0, Math.min(r(6), (h('small') - 24) / 2)) },
  row: { flexDirection: 'row', alignItems: 'center', gap: r(8) },
  over: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
}));
