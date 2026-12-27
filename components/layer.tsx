import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BackHandler, Keyboard, Platform, StyleSheet, TextInput, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { interpolateColor, ReduceMotion, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useReducedMotion } from './calm';
import { unnamed } from './fit';
import { Window } from './over';
import { Scroll } from './parts';
import { floats, homes, lost, spend, useEscape } from './popup';
import { useTheme } from './theme';
import { runs, useWay } from './way';
import { NO_FRAME, document, getComputedStyle, window, type DOMRect, type Element, type Event, type HTMLElement, type KeyboardEvent, type MouseEvent, type Node, type PointerEvent, type WheelEvent } from './web';

const web = Platform.OS === 'web';

/**
 * Who has the focus, and the way to give it back later. Some browsers give a button none when a mouse presses it, then it
 * is the button that was pressed. A line in a menu goes with its menu, then it is the button that opened the menu.
 */
export function holder() {
  const now = document.activeElement as HTMLElement | null, on = now && now !== document.body ? now : pressed()?.el, lists = [...homes].reverse();
  const to = () => [on, ...lists].find((x) => x?.isConnected);
  return {
    lost: () => lost(to()),
    give: () => to()?.focus({ preventScroll: true }),
    /**
     * Takes it. A menu something was chosen in keeps the focus until it has left, then hands it to its button, and a
     * Modal gives it to the first or the last thing in it. So until somebody presses something, it is taken back from
     * wherever it goes, unless something else opened over it. Gives back how to end that.
     */
    take: (el?: HTMLElement | null) => {
      const go = () => el?.focus({ preventScroll: true });
      const late = (e: Event) => { const on = e.target as HTMLElement, modal = on.closest?.('[aria-modal="true"]'); if (el && !el.contains(on) && (!modal || modal.contains(el))) go(); };
      const end = () => { clearTimeout(id); document.removeEventListener('focus', late, true); document.removeEventListener('keydown', end, true); document.removeEventListener('pointerdown', end, true); }, id = setTimeout(end, lists.length ? 1000 : 0);
      go();
      if (lists.length) { document.addEventListener('focus', late, true); document.addEventListener('keydown', end, true); document.addEventListener('pointerdown', end, true); }
      return end;
    },
  };
}

/**
 * Keeps the focus inside a layer while it is open, and brings it back afterwards. In a browser only. `stage` is the layer
 * with the room around it: a mouse that presses there takes the focus with it, and it goes back from there as well.
 */
export function useTrap(box: React.RefObject<any>, on: boolean, stage: React.RefObject<any> = box) {
  useEffect(() => {
    if (!on || Platform.OS !== 'web') return;
    const el = box.current as HTMLElement | null, all = stage.current as HTMLElement | null;
    const before = holder(), end = before.take(el);
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !el) return;
      // What opened over it, like a question before it closes, has the keys for itself.
      const over = document.activeElement?.closest('[aria-modal="true"]');
      if (over && !over.contains(el) && !el.contains(over)) return;
      const all = (Array.from(el.querySelectorAll('a[href],button,input,select,textarea,[tabindex="0"]')) as HTMLElement[]).filter((x) => x.offsetParent && !x.closest('[inert]'));
      const now = document.activeElement, edge = e.shiftKey ? all[0] : all[all.length - 1];
      if (!all.length || now === edge || !el.contains(now) || (e.shiftKey && now === el)) {
        e.preventDefault();
        (e.shiftKey ? all[all.length - 1] : all[0])?.focus();
      }
    };
    document.addEventListener('keydown', trap);
    return () => {
      document.removeEventListener('keydown', trap);
      end();
      if (all?.contains(document.activeElement) || document.activeElement === document.body) before.give();
    };
  }, [on, box, stage]);
}

/** Android's back closes the layer, not the screen behind it. Of several the newest closes first. */
export function useBack(on: boolean, close: () => void) {
  const now = useRef(close);
  now.current = close;
  useEffect(() => {
    if (!on || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { now.current(); return true; });
    return () => sub.remove();
  }, [on]);
}

/** The innermost layer around a field where Escape was pressed. */
let inner: { key: unknown; box: unknown } | null = null;
/**
 * Escape closes the layer it is pressed in, and none behind it. The keys of what opens over a layer are heard in the
 * layer as well, though in a browser it stands somewhere else, so those are not for it. Pressed anywhere else it is
 * `useEscape` that hears it. A key that is held down is one press, it closes one layer and not the next one too.
 */
export const escapes = (box: React.RefObject<any>, close: (e?: unknown) => void) => (web ? ({
  onKeyDown: (e: any) => {
    if (e.key !== 'Escape' || !box.current?.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    spend();
    close(e);
  },
  // A field of React Native Web keeps its keys to itself, so nobody around it hears them. This hears them on their way
  // in, and a moment later it closes the layer, unless the field had a use for Escape itself, as a search with a list has.
  onKeyDownCapture: (e: any) => {
    const key = e.nativeEvent;
    if (e.key !== 'Escape' || key.isComposing || key.repeat || !e.target.matches?.('input,textarea') || !box.current?.contains(e.target)) return;
    if (inner?.key !== key) spend();
    inner = { key, box };
    setTimeout(() => { if (inner?.key === key && inner?.box === box && !key.defaultPrevented) { inner = null; close(e); } });
  },
} as object) : {});

/** Tells the app once that a layer is really gone: when it has left, or when the app took it away while it was there. */
export function useClosed(there: boolean, tell?: () => void) {
  const now = useRef(tell), on = useRef(false);
  now.current = tell;
  useEffect(() => {
    if (!there) return;
    on.current = true;
    // A moment later, because a development build takes everything away once and puts it back at once.
    return () => { on.current = false; void Promise.resolve().then(() => { if (!on.current) now.current?.(); }); };
  }, [there]);
}

/** What leaves is only looked at, so its ids are free for what comes. If it turns round half way, it has them again. In a browser only. */
export function useNameless(box: React.RefObject<any>, out: boolean) {
  useLayoutEffect(() => {
    if (!web || !out || !box.current) return;
    const all = (Array.from((box.current as HTMLElement).querySelectorAll('[data-testid]')) as HTMLElement[]).map((x) => [x, x.getAttribute('data-testid')!] as const);
    unnamed(box.current);
    return () => all.forEach(([x, id]) => { if (!x.hasAttribute('data-testid')) x.setAttribute('data-testid', id); });
  }, [out, box]);
}

let holding = 0, was = { overflow: '', paddingRight: '' };
/** The page behind stays where it is, and does not get wider when its scroll bar goes. Several layers can hold it, the last one lets go. */
export function useHeldPage(on: boolean) {
  useEffect(() => {
    if (!on || !web) return;
    const { style, clientWidth } = document.documentElement;
    if (!holding++) {
      was = { overflow: style.overflow, paddingRight: style.paddingRight };
      style.paddingRight = `${window.innerWidth - clientWidth}px`;
      style.overflow = 'hidden';
    }
    return () => { if (!--holding) Object.assign(style, was); };
  }, [on]);
}

/** On its way out a layer is in nobody's way: the page behind can be pressed at once, also the button it came from. */
export function useAside(stage: React.RefObject<any>, there: boolean, open: boolean) {
  useLayoutEffect(() => {
    if (!web || !there) return;
    for (let e = stage.current as HTMLElement | null; e && e !== document.body; e = e.parentElement) e.style.pointerEvents = open ? '' : 'none';
  }, [stage, there, open]);
}

/**
 * How much of the bottom of a layer the keyboard covers. A browser moves the page by itself, so there it is 0. A test
 * there can play the keyboard of a phone: `window.keyboard = 336`, then the event `resize`.
 */
export function useLift(box: React.RefObject<any>, on: boolean) {
  const { height } = useWindowDimensions();
  const [lift, setLift] = useState(0);
  useEffect(() => {
    if (!on) return;
    if (web) {
      const play = () => { const keys = Number((globalThis as any).keyboard) || 0, r = keys ? (box.current as HTMLElement | null)?.getBoundingClientRect() : null; setLift(r ? Math.max(0, r.bottom - (window.innerHeight - keys)) : 0); };
      play();
      window.addEventListener('resize', play);
      return () => { window.removeEventListener('resize', play); setLift(0); };
    }
    const ios = Platform.OS === 'ios';
    // On Android the height leaves out the bar with the three buttons. A window that goes on behind that bar is covered by that much more, and only the upper edge of the keyboard says so.
    const a = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', ({ endCoordinates: k }) => box.current?.measureInWindow((_x: number, y: number, _w: number, h: number) => setLift(Math.max(0, y + h - (height - k.height), ios ? 0 : y + h - k.screenY))));
    const b = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setLift(0));
    return () => { a.remove(); b.remove(); setLift(0); };
  }, [on, box, height]);
  return lift;
}

/** So much stays free under the field somebody types in: the edge of its box, and a line below it. */
const UNDER = 40;
/**
 * A Scroll that keeps the field somebody types in in sight: when it gets the focus, also from the return key of the one
 * before, and when the keyboard comes and there is less room. It never moves for a field that can be seen anyway.
 */
export function Typing({ onScroll, onLayout, onContentSizeChange, children, ...p }: React.ComponentProps<typeof Scroll>) {
  const still = useReducedMotion(), scroll = useRef<any>(null), hold = useRef<any>(null), now = useRef({ at: 0, tall: 0, in: false });
  const show = () => {
    const o = now.current;
    if (!o.in || !o.tall || !hold.current) return;
    const field = (web ? document.activeElement : TextInput.State?.currentlyFocusedInput?.()) as any;
    field?.measureLayout?.(hold.current, (_x: number, y: number, _w: number, h: number) => {
      // A browser scrolls to a field as well, but only just so far, and says so later.
      if (web) o.at = scroll.current?.getScrollableNode?.()?.scrollTop ?? o.at;
      const low = y + h + UNDER - o.tall, high = Math.max(0, y - UNDER);
      // One that is taller than the room shows its end, where people type.
      const to = o.at < low ? Math.max(0, h + UNDER * 2 > o.tall ? low : Math.min(low, high)) : o.at > high && h + UNDER * 2 <= o.tall ? high : o.at;
      if (Math.abs(to - o.at) > 1) scroll.current?.scrollTo({ y: to, animated: !still });
    }, () => {});
  };
  // Only a field one types in counts, a button that is tapped can be seen. And only one that is in here: what opens over a sheet is heard in it as well.
  const typed = (e: any) => { now.current.in = !web || (!!e.target?.matches?.('input,textarea') && !!hold.current?.contains(e.target)); show(); };
  return (
    <Scroll
      {...p}
      ref={scroll}
      onScroll={(e) => { now.current.at = e.nativeEvent.contentOffset.y; onScroll?.(e); }}
      onLayout={(e) => { now.current.tall = e.nativeEvent.layout.height; show(); onLayout?.(e); }}
      onContentSizeChange={(w, h) => { show(); onContentSizeChange?.(w, h); }}
    >
      <View ref={hold} collapsable={false} {...({ onFocus: typed, onBlur: () => { now.current.in = false; } } as object)}>{children}</View>
    </Scroll>
  );
}

/* ---------- a window of its own ---------- */

/**
 * Whether something that comes and goes is there, and whether it is up. It has to stand there closed first, so it has
 * somewhere to come from, and it stays until it has left. With `born` it is up from the start.
 */
export function useThere(open: boolean, born = false) {
  const [there, setThere] = useState(born), [up, setUp] = useState(born);
  if (open && !there) setThere(true);
  useEffect(() => {
    if (open) { const id = requestAnimationFrame(() => setUp(true)); return () => cancelAnimationFrame(id); }
    setUp(false);
    const id = setTimeout(() => setThere(false), 300);
    return () => clearTimeout(id);
  }, [open]);
  return { there, up: open && up };
}

type OverProps = { open: boolean; /** Android's back. */ onBack: () => void; /** Once, when the window is gone. */ onClosed?: () => void; /** Gets whether the layer in it is open, and what it calls when it has left. */ children: (up: boolean, gone: () => void) => React.ReactNode };
/**
 * The window a layer stands in, over everything. It is only there while it is needed: the window comes first and the
 * layer opens one step later, so it moves as always. When the layer has left, the window goes, and then the app hears of it.
 */
export function Over({ open, onBack, onClosed, children }: OverProps) {
  const [there, setThere] = useState(false), [up, setUp] = useState(false);
  if (open && !there) setThere(true);
  useEffect(() => {
    // Two pictures: in the first the window gets its size, and the layer needs to know it.
    if (open) { let id = requestAnimationFrame(() => { id = requestAnimationFrame(() => setUp(true)); }); return () => cancelAnimationFrame(id); }
    // Taken back before the layer came up there is nothing that could leave.
    if (!up) return setThere(false);
    setUp(false);
    // A layer with nothing in it never came up either. Its window must not stay over the app.
    const id = setTimeout(() => setThere(false), 1500);
    return () => clearTimeout(id);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useHeldPage(open);
  // The layer in it hears Escape as soon as it is up. Until then its window does.
  useEscape(open, onBack);
  useClosed(there, onClosed);
  const gone = useCallback(() => setThere(false), []);
  if (!there) return null;
  return <Window away={!open} onBack={() => { if (open) onBack(); }}>{children(open && up, gone)}</Window>;
}

/* ---------- what was pressed becomes the layer ---------- */

export type Box = { x: number; y: number; w: number; h: number };
type Face = { back: string; ring?: string; round: number };
const NOWHERE: Box = { x: 0, y: 0, w: 0, h: 0 };
/** Things leave faster than they come, and never swing on their way out. */
export const LEAVE = { duration: 175, dampingRatio: 1, energyThreshold: 5e-4 }; // the last pixel is not waited for
/** Without movement there is still a change to see: one picture fades into the other. */
export const FADE = { duration: 150, reduceMotion: ReduceMotion.Never };

type Lit = { n: number; lamp: number; at: string; node: React.ReactNode };
/**
 * One thing after the other in the same place, in light only, for places where nothing should move while somebody
 * looks. `at` says what it is: while that stays the same, it is the same thing with other words. Turned round half
 * way, each one goes on from the light it has.
 */
export function useLights(at: string, node: React.ReactNode, wait = 0) {
  // One that comes and at most two that leave.
  const a = useSharedValue(1), b = useSharedValue(0), c = useSharedValue(0), lamps = [a, b, c], before = useRef(node);
  const [x, set] = useState({ at, n: 0, lamp: 0, turns: 0, again: false, old: [] as Lit[] });
  if (x.at !== at) {
    const was = x.old.find((o) => o.at === at), old = [...x.old.filter((o) => o !== was).slice(-1), { n: x.n, lamp: x.lamp, at: x.at, node: before.current }];
    set({ at, n: was?.n ?? x.turns + 1, lamp: was?.lamp ?? [0, 1, 2].find((i) => old.every((o) => o.lamp !== i))!, turns: x.turns + 1, again: !!was, old });
  }
  useEffect(() => { before.current = node; });
  useLayoutEffect(() => {
    if (!x.turns) return;
    const v = lamps[x.lamp];
    if (!x.again) v.value = 0;
    v.value = withDelay(x.again ? 0 : wait, withTiming(1, { ...FADE, duration: 160 }), ReduceMotion.Never);
    x.old.forEach((o) => { lamps[o.lamp].value = withTiming(0, { ...FADE, duration: 110 }); });
    const id = setTimeout(() => set((o) => ({ ...o, old: [] })), 140);
    return () => clearTimeout(id);
  }, [x.turns]); // eslint-disable-line react-hooks/exhaustive-deps
  return { now: { n: x.n, v: lamps[x.lamp] }, old: x.old.filter((o) => !!o.node).map((o) => ({ n: o.n, v: lamps[o.lamp], node: o.node })) };
}

type LightProps = { v: SharedValue<number>; /** It is on its way out, and lies over what comes. */ out?: boolean; style?: StyleProp<ViewStyle>; children: React.ReactNode };
/** What one of them is drawn on. It leaves as wide as it was, and one more: a browser rounds that number down, and the last letter would turn into dots. */
export function Light({ v, out, style, children }: LightProps) {
  const look = useAnimatedStyle(() => ({ opacity: v.value })), wide = useRef<number | undefined>(undefined), box = useRef<any>(null);
  useNameless(box, !!out);
  return <Animated.View ref={box} aria-hidden={out || undefined} accessibilityElementsHidden={out} importantForAccessibility={out ? 'no-hide-descendants' : 'auto'} {...(web ? ({ inert: out || undefined } as object) : {})} onLayout={(e) => { if (!out) wide.current = Math.ceil(e.nativeEvent.layout.width) + 1; }} style={[style, out && { position: 'absolute', width: wide.current, pointerEvents: 'none' }, look]}>{children}</Animated.View>;
}

// The last button that was pressed, by a finger or a key. A browser can be asked for it, so nobody has to hand it in.
// `when` is when we heard of it, `at` when the finger came down. On a slow phone that is not the same.
type Push = { el: HTMLElement | null; x: number; y: number; when: number; at: number; mouse: boolean; /** The address of the page. */ page: string; /** How much else had been done until then. */ acts: number };
let last: Push | null = null, before: Push | null = null;
/** Everything else somebody does. With another number than the press before, a press is no second half of it. */
let acts = 0;
/** Something else stands somewhere since `when`, and from `shown` on it can be seen. `has` knows whether a press lands on it. A layer that went had come at `came`. */
type News = { when: number; shown: number; has: (e: MouseEvent) => boolean; came?: number };
let news: News[] = [];
/** A double press is over after that. Where the system counts them itself, its own time holds. */
const DOUBLE = 300;
const tell = (has: News['has'], seen = false, came?: number) => {
  if (!web) return;
  const now = Date.now(), one: News = { when: now, shown: seen ? 0 : Infinity, has, came };
  news = [...news.filter((x) => now - x.when < 2000), one];
  // Two pictures later it can be seen.
  if (!seen) requestAnimationFrame(() => requestAnimationFrame((at) => { one.shown = at; }));
};
/** On the same spot, as far as a hand can hit one twice. */
const near = (x: number, y: number, to: Push) => Math.abs(x - to.x) <= 24 && Math.abs(y - to.y) <= 24;
if (web && typeof document !== 'undefined') {
  const note = (e: Event) => {
    // Another key ends a double press. One that was held down all along does not come in between.
    if (e.type === 'keydown' && !/^(Enter| )$/.test((e as KeyboardEvent).key)) { if (!(e as KeyboardEvent).repeat) acts++; return; }
    const el = ((e.target as Element | null)?.closest?.('button,a,[role=button],[role=link]') ?? null) as HTMLElement | null, r = el?.getBoundingClientRect();
    before = last;
    last = { el, x: (e as PointerEvent).clientX ?? (r ? r.x + r.width / 2 : 0), y: (e as PointerEvent).clientY ?? (r ? r.y + r.height / 2 : 0), when: Date.now(), at: e.timeStamp, mouse: (e as PointerEvent).pointerType === 'mouse', page: window.location.href, acts };
  };
  document.addEventListener('pointerdown', note, true);
  document.addEventListener('keydown', note, true);
  // So does a finger that pulled in place of pressing, and one the browser took to scroll with.
  document.addEventListener('pointerup', (e: PointerEvent) => { if (last && !near(e.clientX, e.clientY, last)) acts++; }, true);
  document.addEventListener('pointercancel', () => { acts++; }, true);
  // A wheel tells of one turn many times, and goes on when nobody touches it any more. Only its start is something somebody did.
  let rolled = -Infinity;
  document.addEventListener('wheel', (e: WheelEvent) => { if (e.timeStamp - rolled > 200) acts++; rolled = e.timeStamp; }, { capture: true, passive: true });
  // And so does a page that went and is back again. One that only went may be what the press was for. A link to where it already leads says it was there again, too.
  const turned = (e: Event) => { if (last?.page === window.location.href && (e.type === 'hashchange' || last?.el?.tagName !== 'A')) acts++; };
  window.addEventListener('hashchange', turned);
  window.addEventListener('popstate', turned);
  /**
   * A double press is one wish. When its first half opens a sheet, turns a step or closes something, the second half was
   * meant for what stood there before, so it must not press what stands there now. The two lines below stop such a press
   * before anybody hears of it. They listen to the whole page, because a layer may stand anywhere, but they stop a
   * press only when all of this is true:
   * - the press before it came first, then something changed, then came this one,
   * - it lands in the layer that opened or turned, or on the page exactly where a layer has just gone,
   * - it is the second half of a double press, on the same spot, or the finger came down before the new thing could be seen.
   * Whoever does something else in between, like Escape, has seen what the first press did, so the next one is a new
   * wish. And a layer that came after the first press and is gone again has changed nothing: what stands there now is
   * what that press was meant for as well. Every other press on the page goes its way, however fast it comes.
   */
  const stray = (e: MouseEvent) => {
    const a = before, b = last;
    if (!a || !b || !news.length) return false;
    // The presses of a mouse are counted by the system. When it says that they are two and the page is another one by now, they are two.
    const second = near(b.x, b.y, a) && a.acts === b.acts && (e.detail > 1 || (b.at - a.at <= DOUBLE && !(b.mouse && a.page !== b.page)));
    return news.some((n) => a.when <= n.when && b.when >= n.when && !(n.came! >= a.when) && (second || b.at < n.shown) && n.has(e));
  };
  document.addEventListener('click', (e: MouseEvent) => { if (stray(e)) { e.stopPropagation(); e.preventDefault(); } }, true);
  // Nor does it take the focus out of the field that just got it.
  document.addEventListener('mousedown', (e: MouseEvent) => { if (stray(e)) e.preventDefault(); }, true);
}
/** For everything that opens over a page. `box` is all of it, with the room around it. */
export function useOpened(open: boolean, box: React.RefObject<any>) {
  useLayoutEffect(() => {
    if (!open || !web) return;
    const came = Date.now();
    tell((e) => !!box.current?.contains(e.target as Node));
    return () => {
      // What it covered can be pressed again, from this moment on.
      const el = box.current as HTMLElement | null, r = el?.getBoundingClientRect();
      if (el && r) tell((e) => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom && !el.contains(e.target as Node), true, came);
    };
  }, [open, box]);
}
/** The press that just happened. One from a while ago has nothing to do with what opens now. */
export const pressed = () => (last && Date.now() - last.when < 1200 ? last : null);

/** Can it be seen, and is it small enough to become something bigger? */
export function sight(el: HTMLElement, room: DOMRect) {
  const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
  const inside = (b: { left: number; top: number; right: number; bottom: number }) => x > b.left && x < b.right && y > b.top && y < b.bottom;
  if (!el.isConnected || !r.width || !r.height || r.height > 200 || !inside(room) || !inside({ left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight })) return null;
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowY !== 'visible' && !inside(p.getBoundingClientRect())) return null;
  return r;
}

/** How a button looks right now: its colour, the line around it, its corner. And a copy of its words, only to be looked at. */
export function faceOf(el: HTMLElement, surface: string, into: HTMLElement | null): Face {
  const css = getComputedStyle(el), r = el.getBoundingClientRect(), clear = /, 0\)$|^transparent$/.test(css.backgroundColor);
  const copy = el.cloneNode(true) as HTMLElement;
  [copy, ...Array.from(copy.querySelectorAll('[id]'))].forEach((n) => n.removeAttribute('id'));
  copy.removeAttribute('data-testid');
  unnamed(copy);
  Object.assign(copy.style, { position: 'absolute', left: '0', top: '0', width: `${r.width}px`, height: `${r.height}px`, margin: '0', opacity: '1', outline: 'none', boxShadow: 'none', backgroundColor: 'transparent' });
  into?.replaceChildren(copy);
  return { back: clear ? `${surface}00` : css.backgroundColor, ring: css.boxShadow === 'none' ? undefined : css.boxShadow, round: Math.min(parseFloat(css.borderTopLeftRadius) || 0, r.height / 2, r.width / 2) };
}

/**
 * Where a layer comes from. `take` finds the button that was pressed and puts it aside, `again` looks where it
 * is now, `drop` gives it back. On a phone hand in a ref to it. `way` is 1 while the layer is that button, and 2
 * when its main button lies exactly where that one was: then the button stays and the layer grows around it.
 */
export function useOrigin(stage: React.RefObject<any>, from?: React.RefObject<any>) {
  const t = useTheme();
  const at = useSharedValue<Box>(NOWHERE), way = useSharedValue(0);
  const [face, setFace] = useState<Face>({ back: t.surface, round: 0 });
  const el = useRef<any>(null), ghost = useRef<any>(null), aside = useRef<HTMLElement | null>(null);
  const drop = useCallback(() => { if (aside.current) aside.current.style.opacity = ''; aside.current = null; }, []);
  useEffect(() => drop, [drop]);
  // Once the layer covers it, the button itself is not there a second time.
  const hide = useCallback(() => { if (web && el.current && way.value) { aside.current = el.current; el.current.style.opacity = '0'; } }, [way]);

  const look = useCallback((then: (box: Box | null) => void) => {
    const x = el.current;
    if (!x || !stage.current) return then(null);
    if (!web) return x.measureInWindow((ax: number, ay: number, w: number, h: number) => stage.current?.measureInWindow((sx: number, sy: number, _w: number, sh: number) => {
      const seen = w > 0 && h > 0 && h <= 200 && ay + h / 2 > sy && ay + h / 2 < sy + sh;
      setFace({ back: t.look === 'filled' ? t.muted : t.surface, round: Math.min(t.radius, h / 2) });
      then(seen ? { x: ax - sx, y: ay - sy, w, h } : null);
    }));
    const room = (stage.current as HTMLElement).getBoundingClientRect(), r = sight(x, room);
    if (!r) return then(null);
    setFace(faceOf(x, t.surface, ghost.current));
    then({ x: r.x - room.x, y: r.y - room.y, w: r.width, h: r.height });
  }, [stage, t.look, t.muted, t.surface, t.radius]);

  const find = useCallback(() => {
    const own = from?.current as any;
    el.current = own ? (web ? (own.matches('button,[role=button]') ? own : own.querySelector('button,[role=button]') ?? own) : own) : web ? pressed()?.el ?? null : null;
  }, [from]);
  const take = useCallback((then: (found: boolean) => void, left: number, line: number, foot?: React.RefObject<any>) => {
    find();
    look((box) => {
      let same = false;
      // The buttons of a layer stand on its lower edge, so that is where to count from: it has no height yet.
      const under = web && box ? (foot?.current as HTMLElement | null) : null, main = under ? (Array.from(under.querySelectorAll('button,[role=button]')) as HTMLElement[]).pop() : null;
      if (main && under && box) {
        let x = left, y = line - under.offsetHeight;
        for (let n: HTMLElement | null = main; n && n !== under; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; }
        same = Math.abs(x - box.x) < 4 && Math.abs(y - box.y) < 4 && Math.abs(main.offsetWidth - box.w) < 6 && Math.abs(main.offsetHeight - box.h) < 6;
      }
      at.value = box ?? NOWHERE;
      way.value = same ? 2 : box ? 1 : 0;
      then(!!box);
    });
  }, [find, look, at, way]);
  // It may have moved meanwhile, or say something else, or be gone.
  // One that was open from the start has never been in its button. It finds it now, if it was told which one it is.
  const again = useCallback((then: (found: boolean) => void) => {
    const never = !way.value && !el.current && !!from?.current;
    if (never) find(); else if (!way.value) return then(false);
    look((box) => { if (box) { at.value = box; if (never) { way.value = 1; hide(); } } else { way.value = 0; drop(); } then(!!box); });
  }, [from, find, look, at, way, drop, hide]);
  return { at, way, face, ghost, take, again, hide, drop };
}
export type Origin = ReturnType<typeof useOrigin>;

type ShellProps = {
  origin: Origin;
  /** 0 it is the button, 1 it is the layer. */
  p: SharedValue<number>;
  /** Where it rests, inside its stage. */
  rest: SharedValue<Box>;
  /** Its corner at the top, and at the bottom when that is another one. */
  round: number;
  low?: number;
  /** Where it comes from when there is no button. */
  calm?: { x: number; y: number };
  /** It moves in one piece and can be seen all the way, like a sheet. */
  whole?: boolean;
  /** Reduced motion: it only fades. */
  still?: boolean;
  children: React.ReactNode;
} & React.ComponentProps<typeof View>;

/** The panel of a layer. It is the button first, then on its way, then itself, and the same way back. It is placed by what was measured, so its stage wears `MEASURED`, and only what it holds runs the way of the app. */
export const Shell = React.forwardRef<any, ShellProps>(function Shell({ origin, p, rest, round, low = round, calm = { x: 0, y: 0 }, whole, still, children, style, ...own }, ref) {
  const t = useTheme(), run = useWay();
  const { at, way, face, ghost } = origin;
  const now = useDerivedValue(() => {
    const k = way.value ? p.value : 1, a = at.value, b = rest.value, mix = (x: number, y: number) => x + (y - x) * k;
    const w = Math.max(0, mix(a.w, b.w)), h = Math.max(0, mix(a.h, b.h));
    return { x: mix(a.x + a.w / 2, b.x + b.w / 2) - w / 2, y: mix(a.y + a.h / 2, b.y + b.h / 2) - h / 2, w, h, k: Math.max(0, Math.min(1, k)) };
  });
  const box = useAnimatedStyle(() => {
    const n = now.value, q = way.value || still ? 0 : 1 - p.value;
    const seen = way.value ? 1 : whole && !still ? +(p.value > 0.001) : Math.max(0, Math.min(1, p.value * (still ? 1 : 1.6)));
    return { width: n.w, height: n.h, opacity: seen, transform: [{ translateX: n.x + calm.x * q }, { translateY: n.y + calm.y * q }, { scale: whole ? 1 : 1 - q * 0.05 }] };
  });
  const corners = useAnimatedStyle(() => {
    const k = now.value.k, top = face.round + (round - face.round) * k, bottom = face.round + (low - face.round) * k;
    return { borderTopLeftRadius: top, borderTopRightRadius: top, borderBottomLeftRadius: bottom, borderBottomRightRadius: bottom };
  });
  const lift = useAnimatedStyle(() => ({ opacity: now.value.k }));
  const fill = useAnimatedStyle(() => ({ backgroundColor: way.value === 1 ? interpolateColor(now.value.k, [0, 0.5], [face.back, t.surface]) : t.surface }));
  const rim = useAnimatedStyle(() => ({ opacity: way.value === 1 ? Math.max(0, 1 - now.value.k * 5) : 0 }));
  // What it holds is laid out once, at its full size, and shown as large as there is room. So no word breaks anew on the way.
  const inner = useAnimatedStyle(() => {
    const n = now.value, b = rest.value, k = way.value === 2 ? 1 : b.w ? n.w / b.w : 1;
    return {
      width: b.w,
      height: b.h,
      opacity: way.value ? Math.max(0, Math.min(1, (n.k - 0.28) / 0.4)) : 1,
      transform: way.value === 2 ? [{ translateX: b.x - n.x }, { translateY: b.y - n.y }, { scale: 1 }] : [{ translateX: (n.w - b.w) / 2 }, { translateY: (n.h - b.h) / 2 }, { scale: k }],
    };
  });
  const words = useAnimatedStyle(() => {
    const n = now.value, a = at.value;
    return { width: a.w, height: a.h, opacity: way.value ? Math.max(0, 1 - n.k * 3.4) : 0, transform: way.value === 2 ? [{ translateX: a.x - n.x }, { translateY: a.y - n.y }] : [{ translateX: (n.w - a.w) / 2 }, { translateY: (n.h - a.h) / 2 }] };
  });
  // The ground of the button that stays, until the one in the layer lies over it.
  const pad = useAnimatedStyle(() => {
    const n = now.value, a = at.value;
    return { width: a.w, height: a.h, opacity: way.value === 2 && n.k < 0.7 ? 1 : 0, transform: [{ translateX: a.x - n.x }, { translateY: a.y - n.y }] };
  });
  const { backgroundColor: _, ...ring } = floats(t);
  return (
    <Animated.View ref={ref} {...own} style={[s.shell, style, box]}>
      <Animated.View aria-hidden style={[StyleSheet.absoluteFill, ring, corners, lift]} />
      <Animated.View style={[StyleSheet.absoluteFill, { overflow: web ? ('clip' as 'hidden') : 'hidden' }, corners, fill]}>
        <Animated.View aria-hidden style={[s.layer, { pointerEvents: 'none', backgroundColor: face.back, borderRadius: face.round, boxShadow: face.ring } as object, pad]} />
        <Animated.View {...runs(run, [s.layer, inner])}>{children}</Animated.View>
        <Animated.View ref={ghost} aria-hidden {...(web ? ({ inert: true } as object) : {})} style={[s.layer, { pointerEvents: 'none' }, words]} />
      </Animated.View>
      {!!face.ring && <Animated.View aria-hidden style={[StyleSheet.absoluteFill, { boxShadow: face.ring, pointerEvents: 'none' } as object, corners, rim]} />}
    </Animated.View>
  );
});

/* ---------- one step after another ---------- */

type Kept = { n: number; key: React.Key | null; node: React.ReactNode };
/**
 * What is there now and, for a moment, what was there before. Another key is another step. A key that was
 * there already is the way back, so it comes from the other side. Back before the old one has left, that one
 * turns round where it is. While nobody sees it (`shut`) it is simply the next one. `box` is the layer whose steps they are.
 */
export function useTurn(node: React.ReactNode, key: React.Key | null, box: React.RefObject<any>, shut = false) {
  const before = useRef(node);
  const [at, set] = useState<{ n: number; turns: number; key: React.Key | null; path: (React.Key | null)[]; back: boolean; old: Kept[] }>({ n: 0, turns: 0, key, path: [key], back: false, old: [] });
  if (at.key !== key) {
    const i = at.path.indexOf(key), back = i >= 0, was = at.old.find((x) => x.key === key), turns = at.turns + 1;
    set({ n: was?.n ?? turns, turns, key, back, path: back ? at.path.slice(0, i + 1) : [...at.path, key], old: shut ? [] : [...at.old.filter((x) => x !== was).slice(-1), { n: at.n, key: at.key, node: before.current }] });
  }
  useEffect(() => { before.current = node; });
  useEffect(() => {
    if (!at.turns) return;
    tell((e) => !!box.current?.contains(e.target as Node));
    const id = setTimeout(() => set((x) => ({ ...x, old: [] })), 180);
    return () => clearTimeout(id);
  }, [at.turns]); // eslint-disable-line react-hooks/exhaustive-deps
  return { n: at.n, turns: at.turns, back: at.back, all: [...at.old.map((x) => ({ n: x.n, node: x.node, out: true, first: false })), { n: at.n, node, out: false, first: !at.old.length }] };
}

/** One of them. The old one cannot be pressed any more while it leaves. `first` stood there before anybody looked. */
export function Turn({ out, first, back, style, children }: { out: boolean; first: boolean; back: boolean; style?: object; children: React.ReactNode }) {
  const t = useTheme(), still = useReducedMotion(), side = useWay() * (still ? 0 : back ? -1 : 1);
  const seen = useSharedValue(first ? 1 : 0), x = useSharedValue(first ? 0 : side * 22), met = useRef(false), box = useRef<any>(null);
  useNameless(box, out);
  useEffect(() => {
    // With less movement the layer takes its new height at once, so the old one is gone at once as well.
    if (out) { seen.value = still ? 0 : withTiming(0, { ...FADE, duration: 90 }); if (!still) x.value = withTiming(side * -16, { duration: 150 }); }
    else if (!first) { seen.value = withDelay(still || met.current ? 0 : 60, withTiming(1, { ...FADE, duration: 150 }), ReduceMotion.Never); if (!still) x.value = withSpring(0, t.spring); }
    met.current = true;
  }, [out]); // eslint-disable-line react-hooks/exhaustive-deps
  const look = useAnimatedStyle(() => ({ opacity: seen.value, transform: [{ translateX: x.value }] }));
  return <Animated.View ref={box} aria-hidden={out || undefined} importantForAccessibility={out ? 'no-hide-descendants' : 'auto'} {...(web ? ({ inert: out || undefined } as object) : {})} style={[style, { pointerEvents: out ? 'none' : undefined }, look]}>{children}</Animated.View>;
}

const s = StyleSheet.create({
  shell: { position: 'absolute', left: 0, top: 0, ...NO_FRAME },
  layer: { position: 'absolute', left: 0, top: 0 },
});
