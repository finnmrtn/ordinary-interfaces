import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import Animated, { Easing, interpolateColor, ReduceMotion, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useReducedMotion } from './calm';
import { unnamed, within, type Fit } from './fit';
import { Pulls } from './over';
import { Drawn, pointing, Scroll, SIDE, Sign, SIGNS, SwapText } from './parts';
import { buttonType, ground, halo, kindOf, light, Press, roomOf, roomy, sideOf, tick, useTheme, wordOf, type Theme, type Weight } from './theme';
import { keyOf, lettersOf, runs, useWay } from './way';
import { NO_FRAME, document, getComputedStyle, matchMedia, window, type HTMLElement, type KeyboardEvent, type Node, type PointerEvent, type TouchEvent } from './web';
import { AnimatedText, Text, Whole } from './words';

const web = Platform.OS === 'web';
/** What floats stands out by a thin ring and hardly any shadow. In the dark the ring is light. */
export const floats = (t: Theme) => ({ backgroundColor: t.surface, ...(light(t.surface) < 0.2 ? halo('rgba(255,255,255,0.12)', 1, '0 8px 24px rgba(0,0,0,0.3)') : halo('rgba(0,0,0,0.07)', 1, '0 6px 20px rgba(0,0,0,0.07)')) });

/** The corner of a panel around things that have the corners of your theme: theirs, and the gap between them. */
export const corner = (t: Theme, gap: number) => Math.min(t.radius, 24) + Math.min(gap, t.radius);
/** Shortcuts are only worth their room where there is a keyboard. */
export const keyed = () => web && typeof matchMedia !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches;
/** Room at the sides of a row. Very round corners need a little more. */
export const rimOf = (t: Theme) => roomOf(t, Math.max(12, Math.min(20, Math.round(t.radius * 0.72)) - 6));
/** What a marked row stands on. Red words do not go on the grey, so theirs is a breath of their own colour. */
export const marked = (t: Theme, danger?: boolean) => (danger ? `${t.danger}12` : t.muted);

/** The buttons whose lists stand there right now, also while a list is on its way out. */
export const homes: HTMLElement[] = [];
/**
 * Whether nobody has the focus, so it can go back to `to`. When that stands in a Modal, the Modal has caught the focus on
 * the way and put it on the first thing in it. Nobody went there, so that is nobody too.
 */
export const lost = (to?: HTMLElement | null) => { const on = document.activeElement; return !on || on === document.body || (!!to && on !== to && !!on.closest('[aria-modal="true"]')?.contains(to)); };

/** The key that comes up again is kept from the window around a layer, which would take it for a second Escape. */
export const spend = () => {
  if (!web) return;
  const up = (x: KeyboardEvent) => { if (x.key !== 'Escape') return; window.removeEventListener('keyup', up, true); x.stopPropagation(); };
  window.addEventListener('keyup', up, true);
};
/** A layer that is open. `from` had the focus when it opened, `left` says that somebody pressed something else since then. */
type Opened = { box?: React.RefObject<any>; close: React.RefObject<(e?: unknown) => void>; from: unknown; left: boolean };
/** All of them, the newest last. */
const opened: Opened[] = [];
/** The newest one that can be seen. One on a screen behind this one waits there. */
const newest = () => [...opened].reverse().find(({ box }) => {
  const el = box?.current as HTMLElement | null | undefined;
  return !el || (el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[inert]'));
});
/** Is the person somewhere else by now, in something that lies over the layer, or beside it on the same page? */
function elsewhere({ box, from, left }: Opened, on: HTMLElement) {
  const el = box?.current as HTMLElement | null | undefined;
  if (!el) return false;
  const a = el.getBoundingClientRect(), after = (x: HTMLElement) => !!(el.compareDocumentPosition(x) & 4) && !el.contains(x);
  const meets = (x: HTMLElement) => { const b = x.getBoundingClientRect(); return b.width > 0 && b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top; };
  const mine = (x: HTMLElement) => opened.some((o) => { const its = o.box?.current as HTMLElement | null | undefined; return !!its && (its.contains(x) || x.contains(its)); });
  // A window of the app that opened over it may not have the focus yet either. One on its way out cannot be pressed any more.
  if (left || (Array.from(document.querySelectorAll('[aria-modal="true"],dialog[open]')) as HTMLElement[]).some((x) => after(x) && !mine(x) && meets(x) && getComputedStyle(x).pointerEvents !== 'none')) return true;
  return on !== document.body && on !== from && (after(on) || !meets(on));
}
if (web && typeof document !== 'undefined') {
  // In the first moments the focus is not in the layer yet, and it can get lost later. Then nothing in the layer hears the
  // key, so it is heard here, before anything behind the layer does. Pressed inside, it is for whatever has the focus there.
  document.addEventListener('keydown', (e: KeyboardEvent) => {
    const top = e.key === 'Escape' && !e.isComposing && !e.repeat && !e.defaultPrevented ? newest() : undefined, on = e.target as HTMLElement;
    if (!top || top.box?.current?.contains(on) || elsewhere(top, on)) return;
    e.preventDefault();
    e.stopPropagation();
    spend();
    top.close.current?.(e);
  }, true);
  document.addEventListener('pointerdown', (e: PointerEvent) => {
    const top = newest(), el = top?.box?.current as HTMLElement | null | undefined;
    if (top && el) top.left = !(el.closest('[aria-modal="true"]') ?? el).contains(e.target as Node);
  }, true);
}
/**
 * The newest open layer hears Escape from its first picture on, wherever the focus is. In a browser only. `box` is the
 * layer with the room around it, and what is pressed in there is its own affair. Without a box there is nothing in it yet.
 */
export function useEscape(open: boolean, close: (e?: unknown) => void, box?: React.RefObject<any>) {
  const now = useRef(close);
  now.current = close;
  useLayoutEffect(() => {
    if (!web || !open) return;
    const one: Opened = { box, close: now, from: document.activeElement, left: false };
    opened.push(one);
    return () => { opened.splice(opened.indexOf(one), 1); };
  }, [open, box]);
}
/** How long a panel takes to go back into its button. */
const HOME = 200;
/** Keeps a layer until it has left. It can be called back halfway. With `home` it has somewhere to go back to, so it takes a moment longer. */
export function useLeave(open: boolean, ready = true, home = false) {
  const t = useTheme(), still = useReducedMotion();
  const [there, setThere] = useState(open);
  const was = useRef<any>(web && open ? document.activeElement : null);
  // Only the first time: this can run again while the panel already holds the focus.
  if (open && !there) { if (web) was.current ??= document.activeElement; setThere(true); }
  const p = useSharedValue(0);
  // Whoever had the focus gets it back, unless it already went somewhere else.
  useEffect(() => {
    if (!web || !there) return;
    const mine = was.current as HTMLElement | null;
    if (mine) homes.push(mine);
    return () => {
      const to = was.current;
      was.current = null;
      if (mine) homes.splice(homes.indexOf(mine), 1);
      if (lost(to)) to?.focus?.({ preventScroll: true });
    };
  }, [there]);
  useEffect(() => {
    // Without movement a panel still fades, so nobody has to look for what changed.
    const fade = home && still ? { reduceMotion: ReduceMotion.Never } : undefined;
    if (open) { if (ready) p.value = fade ? withTiming(1, { duration: 130, ...fade }) : withSpring(1, t.spring); return; }
    const ms = home && !still ? HOME : 120;
    p.value = withTiming(0, { duration: ms, ...(home && { easing: Easing.out(Easing.cubic) }), ...fade });
    // Two frames more, for the button to come back under the panel before that goes.
    const id = setTimeout(() => setThere(false), ms + (home ? 34 : 10));
    return () => clearTimeout(id);
  }, [open, ready, p, t.spring, home, still]);
  return { there, p };
}

/** Everything around a layer. In a browser it is no stop for the Tab key. */
export function Around({ onPress, testID }: { onPress?: (e?: unknown) => void; testID?: string }) {
  const t = useTheme();
  return web
    ? <View testID={testID} aria-hidden style={StyleSheet.absoluteFill} {...({ onClick: onPress } as object)} />
    : <Pressable testID={testID} style={StyleSheet.absoluteFill} accessible={!!onPress} accessibilityRole="button" accessibilityLabel={wordOf(t, 'close')} onPress={onPress} />;
}

type Spot = { x: number; y: number; w: number; h: number };
/** The button as it stands there: where, how round, and on what. */
type Seed = Spot & { r: number; tint?: string };
/** Where the words of the button stand in the list, from the upper corner at the start of the content to the middle of their line. */
export type Land = { x: number; y: number; /** The room before the words on the button, when a picture stands there. */ air?: number };
type PopupProps = {
  open: boolean;
  /** It gets the press beside the panel, when that is what closes it. So whoever knows what stands there can go on to it. */
  onClose: (press?: unknown) => void;
  /** The panel has gone, and the focus is back. From here on another one can open: a phone shows one window at a time. */
  onClosed?: () => void;
  /** What it belongs to. */
  anchor: React.RefObject<any>;
  label: string;
  children: React.ReactNode;
  role?: 'dialog' | 'none';
  side?: 'bottom' | 'top';
  align?: 'start' | 'center' | 'end';
  width?: number;
  /** At least as wide as what it belongs to. */
  match?: boolean;
  /** Lies over what it belongs to, with this point of the content on its middle. */
  over?: number;
  pad?: number;
  /** Stays open and in place when the page behind it moves. */
  still?: boolean;
  /** Something that changes whenever what it belongs to moves on by itself, such as a word in a sentence. Then that pushes the panel out of its way, and does nothing else to it: nobody wants rows to move under the finger. */
  follow?: string;
  /** Between the page and the panel, such as the thing it belongs to. It gets how far the panel is open. */
  behind?: (p: SharedValue<number>) => React.ReactNode;
  /** In front of the panel. It comes out from under it. */
  front?: (p: SharedValue<number>) => React.ReactNode;
  /** The button once more, as it looks. The panel starts as this and ends as this. Next to its button, it comes out from under it. */
  from?: React.ReactNode;
  /** It takes the place of the button. The button hides itself with `hides`. */
  cover?: boolean;
  hides?: SharedValue<number>;
  /** The line of the list that says the same as the button. It comes out of the button and goes back into it. */
  land?: Land;
  /** There at once, for places where people type. */
  quick?: boolean;
  /** The id of what it belongs to. The panel is `panel` behind it, the room around it `close`. */
  testID?: string;
};
const EDGE = 12, GAP = 6;
const upTo = (v: number, end: number) => { 'worklet'; return Math.max(0, Math.min(1, v / end)); };
/** The corner of a button of this height. The same sum as in `Button`. */
export const roundOf = (t: Theme, small: boolean) => (small && t.radius > 10 ? Math.min(18, t.radius * 0.78) : t.radius);
function shapeOf(ref: React.RefObject<any>, t: Theme, h: number) {
  const el = web && (ref.current as HTMLElement | null)?.querySelector?.('[role=button],button');
  if (!el) return { r: Math.min(h / 2, roundOf(t, h < 44)), tint: t.look === 'filled' ? t.muted : undefined };
  const c = getComputedStyle(el);
  return { r: Math.min(h / 2, parseFloat(c.borderTopLeftRadius) || 0), tint: /, 0\)$|transparent/.test(c.backgroundColor) ? undefined : c.backgroundColor };
}

/**
 * One floating panel for everything that opens next to something. It starts as the thing it belongs to,
 * in its place, its size and its corners, and goes back into it. It goes where there is room, follows
 * when the page scrolls, closes on Escape and outside, and gives the focus back. When its content
 * changes size it grows, and stays where it is attached.
 * All places to the side in here are counted from the start of the window: from its right edge where things run from right to left.
 */
export function Popup({ open, onClose, onClosed, anchor, label, children, role = 'dialog', side = 'bottom', align = 'start', width, match, over, pad = 6, still, follow, behind, front, from, cover, hides, land, quick, testID }: PopupProps) {
  const t = useTheme(), calm = useReducedMotion(), way = useWay();
  const s = styles(t);
  const win = useWindowDimensions();
  const [at, setAt] = useState<Spot | null>(null);
  const [seed, setSeed] = useState<Seed | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [flat, setFlat] = useState(0);
  const [live, setLive] = useState(!cover);
  const ready = !!at && !!seed && !!size && !!flat;
  // Out of a pointer there is nothing to grow from.
  const plain = !!quick || (!!at && !at.w && !at.h), grows = !plain && !calm;
  const { there, p } = useLeave(open, ready, !plain);
  const h = useSharedValue(0), wd = useSharedValue(0), lx = useSharedValue(0);
  const scroll = useRef<any>(null), panel = useRef<any>(null);
  const shut = useRef(onClose);
  shut.current = onClose;
  useEscape(open, onClose, panel);
  const closed = useRef(onClosed);
  closed.current = onClosed;
  useEffect(() => (there ? () => closed.current?.() : undefined), [there]);

  // Where the panel stands, and how far what it belongs to has moved away from there since it opened.
  const stands = useRef<{ at: Spot; top: number; bottom: number; up: boolean } | null>(null), drift = useRef({ x: 0, y: 0 });
  const look = useCallback((home?: boolean, moved?: boolean) => anchor.current?.measureInWindow?.((left: number, y: number, w: number, hh: number) => {
    const x = way > 0 ? left : win.width - left - w, p = stands.current;
    if (home !== true && (y + hh < 0 || y > win.height)) return shut.current();
    if (moved && p) {
      const pushed = y + hh + GAP > p.top && y - GAP < p.bottom;
      drift.current = { x: p.at.x - x, y: pushed ? 0 : p.up ? p.at.y - y : p.at.y + p.at.h - y - hh };
    }
    const d = drift.current;
    setSeed((o) => (o && o.x === x && o.y === y && o.w === w && o.h === hh ? o : { x, y, w, h: hh, ...shapeOf(anchor, t, hh) }));
    if (home !== true) setAt((o) => (o && o.x === x + d.x && o.y === y + d.y && o.w === w && o.h === hh ? o : { x: x + d.x, y: y + d.y, w, h: hh }));
  }), [anchor, win.height, win.width, way, t]);
  const see = useRef(look);
  see.current = look;
  useLayoutEffect(() => {
    // What was picked may have changed the button, so it goes back into the button as it is now.
    if (!open) return see.current(true);
    drift.current = { x: 0, y: 0 };
    see.current();
    if (!web || still) return;
    const go = () => see.current();
    window.addEventListener('scroll', go, true);
    return () => window.removeEventListener('scroll', go, true);
  }, [open, win.width, win.height, still]);
  useEffect(() => {
    if (follow === undefined || !stands.current) return;
    const until = Date.now() + 500;
    let id = requestAnimationFrame(function step() { see.current(false, true); if (Date.now() < until) id = requestAnimationFrame(step); });
    return () => cancelAnimationFrame(id);
  }, [follow]);
  useEffect(() => { if (!there) { setSize(null); setAt(null); setSeed(null); setFlat(0); h.value = 0; wd.value = 0; if (hides) hides.value = 0; } }, [there, h, wd, hides]);

  // Where there is room.
  const a = at ?? { x: 0, y: 0, w: 0, h: 0 }, full = size?.h ?? 0, lies = over !== undefined;
  // Taking the place of its button it has that much more room.
  const reach = cover ? a.h : -GAP, fixed = !!cover || lies;
  const below = win.height - a.y - a.h + reach - EDGE, above = a.y + reach - EDGE;
  const fits = side === 'top' ? above >= full || above > below : full > below && above > below;
  // Once it is open it stays on its side, also when its content gets longer or shorter.
  const kept = useRef<boolean | null>(null);
  if (!open || !ready) kept.current = null;
  else if (kept.current === null) kept.current = fits;
  const up = !lies && (kept.current ?? fits);
  const most = lies ? Math.min(420, win.height - 2 * EDGE) : Math.max(96, up ? above : below);
  // One that is as wide as its field is that from the first moment, also before its words were measured.
  const w = Math.max(flat || width || 0, match ? a.w : 0);
  const tall = Math.min(full, most), mid = a.y + a.h / 2;
  const top = lies ? Math.max(EDGE, Math.min(mid - over, win.height - EDGE - tall)) : a.y + a.h - reach;
  const air = land?.air ?? sideOf(t, (seed?.h ?? a.h) < 44);
  const wish = land && lies && align === 'start' ? a.x + air - land.x : align === 'start' ? a.x : align === 'end' ? a.x + a.w - w : a.x + a.w / 2 - w / 2;
  // On its way back it no longer looks for a place.
  const place = useRef({ left: 0, top: 0, bottom: 0, tall: 0, up: false, skip: 0 });
  if (open || !place.current.tall) place.current = { left: Math.max(EDGE, Math.min(wish, win.width - EDGE - w)), top, bottom: a.y + reach, tall, up, skip: lies ? Math.max(0, Math.min(top + over - mid, full - tall)) : 0 };
  if (!there) place.current.tall = 0;
  const R = place.current;
  stands.current = open && at && ready ? { at, top: R.up ? R.bottom - R.tall : R.top, bottom: R.up ? R.bottom : R.top + R.tall, up: R.up } : null;
  // A step that leaves needs its room for a moment longer than the panel does.
  const [room, setRoom] = useState(0);
  useEffect(() => { const id = setTimeout(() => setRoom(R.tall), R.tall < room ? 180 : 0); return () => clearTimeout(id); }, [R.tall]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!at || !R.tall || !w) return;
    const soft = !!h.value && !!wd.value, wider = Math.abs(wd.value - w) > 0.5;
    h.value = soft ? withSpring(R.tall, t.spring) : R.tall;
    lx.value = soft && wider ? withSpring(R.left, t.spring) : R.left;
    if (wider) wd.value = soft ? withSpring(w, t.spring) : w;
  }, [!at, R.tall, R.left, w, h, wd, lx, t.spring]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready && R.skip) scroll.current?.scrollTo({ y: R.skip, animated: false }); /* once, when it opens */ }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  // The button is only gone while the panel stands in for it. A second press in the first moment is meant for the button, so it closes again.
  useEffect(() => {
    if (!ready) return;
    const swaps = !!hides && fixed && grows;
    if (open) {
      const a1 = setTimeout(() => { if (swaps) hides.value = 1; }, 20), a2 = setTimeout(() => setLive(true), cover ? 170 : 0);
      return () => { clearTimeout(a1); clearTimeout(a2); };
    }
    setLive(!cover);
    const id = setTimeout(() => { if (swaps) hides.value = 0; }, HOME + 4);
    return () => clearTimeout(id);
  }, [open, ready, cover, fixed, hides, grows]);
  // Next to it, the button is only drawn twice while something moves, and never at the same time.
  const apart = !!hides && !fixed && grows;
  useAnimatedReaction(() => (apart && p.value > 0 && p.value < 0.996 ? 1 : 0), (on, was) => { if (apart && on !== was) hides.value = on; }, [apart, p, hides]);
  // On its way out nothing of it is in the way of the page any more.
  useEffect(() => {
    if (!web || !there) return;
    let el = panel.current as HTMLElement | null;
    while (el?.parentElement && el.parentElement !== document.body) el = el.parentElement;
    if (!el) return;
    if (open) { el.style.pointerEvents = ''; return; }
    // Not at once: fast presses on the button are one wish, and it ends closed.
    const root = el, id = setTimeout(() => { root.style.pointerEvents = 'none'; }, 60);
    return () => clearTimeout(id);
  }, [open, there]);

  // What was in it goes back with it, also when nobody needs it any more.
  const last = useRef(children);
  if (children) last.current = children;
  // What it starts as: the button, a small card behind the edge of what is held, or, when nobody can draw the button once more, a strip at its edge, so no word ever lies on another.
  const S: Seed = !seed ? { x: 0, y: 0, w: 0, h: 0, r: 0 } : front ? { x: seed.x + 14, y: R.up ? seed.y + 8 : seed.y + seed.h - 52, w: Math.max(60, Math.min(seed.w, w) - 28), h: 44, r: t.radius } : from || lies ? seed : { x: seed.x, y: R.up ? R.bottom - 36 : R.top, w: seed.w, h: 36, r: Math.min(18, t.radius) };
  const lands = !!land && !!from, dx = lands ? S.x + air - R.left - land.x : 0, dy = lands ? S.y + S.h / 2 - R.top - land.y + R.skip : 0;
  // The words on a small button are a little smaller than in a list.
  const type = S.h < 44 ? (t.buttonText.small ?? 15) / 16 : 1, wx = land?.x ?? 0, wy = (land?.y ?? 0) - R.skip;
  const ghostly = !!from, under = !!front, seen = ready ? 1 : 0, up1 = R.up, top1 = R.top, bottom1 = R.bottom, tall1 = R.tall;
  const { x: sx, y: sy, w: sw, h: sh, r: sr } = S, round = t.radius, tinted = !!S.tint && ghostly;
  const middle = Math.round(Math.max(0, Math.min(w, a.x + a.w / 2 - R.left))), origin = `${way > 0 ? middle : w - middle}px ${lies ? `${Math.round(over - R.skip)}px` : R.up ? '100%' : '0%'}`;
  const spot = (q: number, H: number, W: number, L: number) => {
    'worklet';
    const T = up1 ? bottom1 - H : top1;
    return { x: sx + (L - sx) * q, y: sy + (T - sy) * q, w: Math.max(0, sw + (W - sw) * q), h: Math.max(0, sh + (H - sh) * q), T };
  };
  const box = useAnimatedStyle(() => {
    if (!seen) return { opacity: 0 };
    const q = grows ? p.value : 1, b = spot(q, h.value, wd.value, lx.value);
    return { [SIDE.start]: b.x, top: b.y, width: b.w, height: b.h, opacity: grows ? (ghostly ? 1 : upTo(p.value, under || lies ? 0.12 : 0.24)) : Math.min(1, p.value * 1.5), transform: [{ scale: plain && !calm ? 0.94 + p.value * 0.06 : 1 }] } as object;
  });
  const base = useAnimatedStyle(() => ({ opacity: ghostly && grows ? upTo(p.value, 0.16) : 1, borderRadius: grows ? sr + (round - sr) * Math.min(1, p.value) : round }));
  const clip = useAnimatedStyle(() => ({ borderRadius: grows ? sr + (round - sr) * Math.min(1, p.value) : round }));
  const tint = useAnimatedStyle(() => ({ opacity: 1 - upTo(p.value, 0.5) }));
  const inner = useAnimatedStyle(() => {
    if (!grows) return { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] };
    const q = p.value, b = spot(q, h.value, wd.value, lx.value);
    // A list that lies over its button stays where it is and only comes into sight, or its words travel at their own size.
    if (lies || lands) {
      const far = lands ? 1 - upTo(Math.max(0, q - 0.14), 0.86) : 0, k = 1 + (type - 1) * far;
      return { opacity: lands ? upTo(q, 0.14) : 1, transform: [{ translateX: way * (lx.value - b.x + dx * far + wx * (1 - k)) }, { translateY: b.T - b.y + dy * far + wy * (1 - k) }, { scale: k }] };
    }
    // Everything else grows with the panel, so no word is ever cut on the way.
    const k = Math.min(1, b.w / (wd.value || 1));
    return { opacity: ghostly ? upTo(q - (fixed ? 0.18 : 0.08), fixed ? 0.36 : 0.3) : 1, transform: [{ translateX: b.w > wd.value ? way * (lx.value - b.x) : 0 }, { translateY: up1 ? b.h - tall1 * k : 0 }, { scale: k }] };
  });
  const ghost = useAnimatedStyle(() => {
    const q = p.value, b = spot(q, h.value, wd.value, lx.value);
    return { opacity: 1 - upTo(q, lands ? 0.14 : 0.26), transform: [{ translateX: way * (sx - b.x) }, { translateY: sy - b.y }] };
  });
  const atop = useAnimatedStyle(() => ({ opacity: p.value > 0 && p.value < 0.996 ? 1 : 0 }));
  if (!there) return null;
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}><Pulls>
      {behind?.(p)}
      <Around testID={within(testID, 'close')} onPress={onClose} />
      <Animated.View
        ref={panel}
        testID={within(testID, 'panel')}
        role={role === 'none' ? undefined : role}
        aria-label={role === 'none' ? undefined : label}
        accessibilityViewIsModal
        onAccessibilityEscape={onClose}
        style={[s.panel, { width: win.width, height: win.height, transformOrigin: origin as never, pointerEvents: open && live && ready ? 'auto' : 'none' }, box]}
      >
        <Animated.View style={[StyleSheet.absoluteFill, floats(t), base]} />
        <Animated.View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }, clip]}>
          {tinted && grows && <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: S.tint, pointerEvents: 'none' }, tint]} />}
          {/* It keeps its own width the whole way, so no line breaks anew while the panel grows. */}
          <Animated.View style={[s.wide, { width: win.width, transformOrigin: (way > 0 ? '0px 0px' : '100% 0px') as never }, inner]}>
            <View onLayout={(e) => { const x = e.nativeEvent.layout.width; setFlat((o) => (Math.abs(o - x) < 0.5 ? o : x)); }} style={{ width: width && Math.round(width * t.grown), minWidth: match ? a.w : 180, maxWidth: Math.min(win.width - 2 * EDGE, 380), height: ready ? Math.max(R.tall, room) : undefined, maxHeight: win.height }}>
              <Scroll ref={scroll} style={{ flexGrow: 1 }} ground={t.surface} bounces={false} keyboardShouldPersistTaps="handled" scrollEnabled={full > R.tall + 1} contentContainerStyle={{ padding: pad }} onContentSizeChange={(cw, ch) => setSize({ w: cw, h: ch })}>
                {children || last.current}
              </Scroll>
            </View>
          </Animated.View>
          {ghostly && fixed && grows && seen > 0 && <Animated.View ref={unnamed} aria-hidden importantForAccessibility="no-hide-descendants" {...(web ? ({ inert: true } as object) : {})} style={[s.ghost, { width: sw, height: sh }, ghost]}>{from}</Animated.View>}
        </Animated.View>
      </Animated.View>
      {ghostly && !fixed && grows && seen > 0 && <Animated.View ref={unnamed} aria-hidden importantForAccessibility="no-hide-descendants" {...(web ? ({ inert: true } as object) : {})} style={[s.ghost, { start: sx, top: sy, width: sw, height: sh }, atop]}>{from}</Animated.View>}
      {front?.(p)}
    </Pulls></Modal>
  );
}

type TriggerProps = Fit & { label: string; /** What it shows, when that is not its name. */ pic?: React.ReactNode; small?: boolean; arrow?: boolean; open?: boolean; /** Changes at once, while something lies over it. */ still?: boolean; onPress?: () => void };
/**
 * The button a panel comes out of. When its value changes, only the part that is different rolls,
 * and it takes its new width softly.
 */
export function Trigger({ label, pic, small = false, arrow, open, still, onPress, testID, accessibilityHint }: TriggerProps) {
  const t = useTheme();
  const s = styles(t);
  const w = useSharedValue(0), turn = useSharedValue(0), last = useRef(0), said = useRef(label);
  // A long one may need two lines, so it is left alone.
  const free = label.length * t.grown > 26, size = small ? 18 : 20, air = sideOf(t, small), text = buttonType(t, small);
  useEffect(() => { turn.value = withSpring(open ? 1 : 0, t.spring); }, [open, turn, t.spring]);
  const wide = useAnimatedStyle(() => ({ width: still || free || !w.value ? 'auto' as const : w.value }), [still, free]);
  const flip = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 180}deg` }] }));
  const lay = (x: number) => {
    const soft = !still && !!last.current && said.current !== label;
    w.value = soft ? withSpring(x, t.spring) : x;
    last.current = x;
    said.current = label;
  };
  return (
    <Press testID={testID} accessibilityHint={accessibilityHint} give={small ? 0.04 : 0.02} radius={roundOf(t, small)} reach accessibilityRole="button" accessibilityLabel={label} onPress={onPress}>
      <Animated.View style={[s.trigger, ground(t), { minHeight: small ? t.heights.small : t.heights.button, borderRadius: roundOf(t, small) }, wide]}>
        <View onLayout={(e) => lay(e.nativeEvent.layout.width)} style={[s.said, !free && { flexShrink: 0 }, { gap: roomOf(t, pic ? 10 : 8), paddingVertical: roomOf(t, 6), paddingStart: pic ? 8 : air, paddingEnd: arrow ? air - 4 : air }]}>
          {pic}
          {free ? <Text maxFontSizeMultiplier={1.4} style={[{ flexShrink: 1, lineHeight: t.buttonText.size + 5, color: t.text, fontFamily: t.font }, text]}>{label}</Text> : <Said still={!!still} style={text}>{label}</Said>}
          {arrow && <Animated.View style={flip}><Sign d={SIGNS.down} size={size} color={t.text} /></Animated.View>}
        </View>
      </Animated.View>
    </Press>
  );
}

/** Two values of the same kind differ in a figure or an ending. The rest of the words stays where it is. */
function Said({ children, still, style }: { children: string; still: boolean; style: { fontSize: number; fontWeight: Weight } }) {
  const t = useTheme();
  const was = useRef(children);
  const parts = (x: string) => x.split(/(\d+)/).filter(Boolean);
  const a = parts(was.current), b = parts(children);
  const less = +(b.find((x) => /\d/.test(x)) ?? 0) < +(a.find((x) => /\d/.test(x)) ?? 0);
  useEffect(() => { was.current = children; }, [children]);
  const look = [{ color: t.text, fontFamily: t.font, lineHeight: style.fontSize + 5 }, style, web && ({ whiteSpace: 'pre' } as object)];
  if (still) return <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={look}>{children}</Text>;
  // A phone rounds. In a copy of the button that is a hundredth too narrow a figure would lose all its room, so none gives way.
  const firm = (key: number, words: React.ReactNode) => <View key={key} style={{ flexShrink: 0, pointerEvents: 'none' }}>{words}</View>;
  if (!/\d/.test(children)) return firm(0, <SwapText left style={StyleSheet.flatten(look) as object}>{children}</SwapText>);
  return <View {...runs(lettersOf(children), { flexDirection: 'row' })}>{b.map((x, i) => (/\d/.test(x) ? firm(i, <SwapText down={less} style={StyleSheet.flatten(look) as object}>{x}</SwapText>) : <Text key={i} numberOfLines={1} maxFontSizeMultiplier={1.4} style={look}>{x}</Text>))}</View>;
}

type HoldProps = { /** What is held. */ box: React.RefObject<any>; hand: React.RefObject<Hand | null>; ms: number; /** With a mouse too. */ mouse?: boolean; /** Goes to 1 while it is being held down. */ down?: SharedValue<number>; onLift: () => void; /** Let go on nothing. */ onLeave: () => void };
/**
 * Hold, slide to a row and let go on it, in one go. `held` is true for as long as the finger is down.
 * Held and let go in the same place, the list stays open and waits for a press.
 */
export function useHold({ box, hand, ms, mouse, down, onLift, onLeave }: HoldProps) {
  const t = useTheme();
  const held = useRef(false), live = useRef({ onLift, onLeave });
  live.current = { onLift, onLeave };
  const gesture = useMemo(() => {
    const lift = () => { held.current = true; tick('lift'); live.current.onLift(); };
    const move = (x: number, y: number, far: boolean) => { if (far) hand.current?.over(x, y); };
    const drop = (far: boolean) => {
      setTimeout(() => { held.current = false; }, 60);
      if (far && !hand.current?.drop()) live.current.onLeave();
    };
    const far = (e: { translationX: number; translationY: number }) => { 'worklet'; return Math.abs(e.translationX) + Math.abs(e.translationY) > 14; };
    return Gesture.Pan().activateAfterLongPress(ms)
      .onBegin((e) => { if (down && (mouse || e.pointerType !== 1)) down.value = withTiming(1, { duration: ms }); })
      .onStart((e) => { if (mouse || e.pointerType !== 1) scheduleOnRN(lift); })
      .onUpdate((e) => { if (mouse || e.pointerType !== 1) scheduleOnRN(move, e.absoluteX, e.absoluteY, far(e)); })
      .onEnd((e) => { if (mouse || e.pointerType !== 1) scheduleOnRN(drop, far(e)); })
      .onFinalize(() => { if (down) down.value = withSpring(0, t.spring); });
  }, [ms, mouse, down, hand, t.spring]);
  // In a browser the page does not scroll once something is held.
  useEffect(() => {
    const el = web ? (box.current as HTMLElement | null) : null;
    const stay = (e: TouchEvent) => { if (held.current && e.cancelable) e.preventDefault(); };
    el?.addEventListener('touchmove', stay, { passive: false });
    return () => el?.removeEventListener('touchmove', stay);
  }, [box]);
  return { gesture, held };
}

/** Says on the button itself that something opens from it, whichever button it is. */
export function useOpener(open: boolean, kind: 'menu' | 'dialog' | 'listbox') {
  const ref = useRef<any>(null);
  useEffect(() => {
    const b = web ? (ref.current as HTMLElement | null)?.querySelector('[role=button],button') : null;
    b?.setAttribute('aria-haspopup', kind);
    b?.setAttribute('aria-expanded', String(open));
  });
  return ref;
}

export type Row = { id: string; /** Its name in a test id, when that is not `id`. */ test?: string; label: string; note?: string; icon?: string; /** Instead of a sign, such as a face. */ pic?: React.ReactNode; /** At the end of the row, such as keys. */ end?: string; /** Goes one step deeper. */ deeper?: boolean; on?: boolean; /** One of several. */ one?: boolean; danger?: boolean; disabled?: boolean; /** A title above it, where a new group starts. */ group?: string; /** A thin line above it. */ line?: boolean };
/** The small sign of a row that goes one step deeper. */
export const DEEPER = pointing('M9.500 6.500L15 12l-5.500 5.500');
/** For a finger that slides over the rows without having pressed one. */
export type Hand = { over: (x: number, y: number) => void; /** Takes the row under it. False when there is none. */ drop: () => boolean };
type RowsProps = {
  /** The id of what the list belongs to. The list is `list` behind it, a row its own id. */
  testID?: string;
  hand?: React.RefObject<Hand | null>;
  /** The rows come one after another, fast. */
  stagger?: boolean;
  rows: Row[];
  label: string;
  role: 'menu' | 'listbox';
  start?: number;
  /** With where the middle of its first line is, and whether a key did it. */
  onPick: (row: Row, y?: number, byKey?: boolean) => void;
  /** Where the middle of its first line is, and whether a key did it. */
  onDeeper?: (row: Row, y: number, byKey: boolean) => void;
  onBack?: (byKey: boolean) => void;
  /** Leaves room for ticks. */
  ticks?: boolean;
  /** Tells where the middle of the first line of the ticked row is. */
  onMark?: (y: number) => void;
  /** The one that was picked. Its words stay, everything else makes room for them. */
  taken?: string;
  /** This one comes from somewhere else, so many points further down. */
  comes?: { id: string; from: number; x: number };
  /** The title above goes up from here. A row is only there once the title has passed it. */
  passed?: number;
  /** This one has gone ahead, as the title of the next list. */
  left?: string;
  /** Leaves the focus where it is, for a list that is always there. */
  rest?: boolean;
  /** 0 to 1 while a new level comes. */
  fade?: SharedValue<number>;
};

/** The list in every popup. Arrows, Home, End, and typing the first letters of what you want. */
export function Rows({ rows, label, role, start = -1, onPick, onDeeper, onBack, ticks, onMark, hand, stagger, taken, comes, passed, left, rest, fade, testID }: RowsProps) {
  const t = useTheme();
  const s = styles(t);
  const id = useId().replace(/:/g, '');
  const box = useRef<any>(null), cells = useRef<any[]>([]);
  const [at, setAt] = useState(start);
  const word = useRef({ text: '', when: 0 });
  const mids = useRef<number[]>([]), lines = useSharedValue<number[]>([]), flight = useRef(comes || passed !== undefined ? { mine: comes ? rows.findIndex((r) => r.id === comes.id) : -1, a: passed ?? 0, by: comes?.from ?? 0 } : undefined).current;
  useEffect(() => { if (web && !rest) box.current?.focus({ preventScroll: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (i: number) => { if (i < 0) return; setAt(i); if (web) cells.current[i]?.scrollIntoView?.({ block: 'nearest' }); };
  const under = useRef(-1), spots = useRef<{ when: number; all: ({ x: number; y: number; w: number; h: number } | undefined)[] }>({ when: 0, all: [] });
  if (hand) hand.current = {
    over: (x, y) => {
      if (Date.now() - spots.current.when > 150) {
        spots.current.when = Date.now();
        cells.current.slice(0, rows.length).forEach((c, i) => c?.measureInWindow((a: number, b: number, w: number, h: number) => { spots.current.all[i] = { x: a, y: b, w, h }; }));
      }
      const i = spots.current.all.findIndex((r, n) => !!r && !rows[n]?.disabled && x >= r.x && x <= r.x + r.w && y >= r.y && y < r.y + r.h);
      if (i === under.current) return;
      under.current = i;
      if (i >= 0) tick('step');
      setAt(i);
    },
    drop: () => { const r = rows[under.current]; under.current = -1; if (r) act(r, false); return !!r; },
  };
  const deeper = (r: Row, byKey: boolean) => onDeeper?.(r, mids.current[rows.indexOf(r)] ?? 0, byKey);
  const act = (r: Row, byKey: boolean) => (r.deeper && onDeeper ? deeper(r, byKey) : onPick(r, mids.current[rows.indexOf(r)], byKey));
  const next = (i: number, by: number) => {
    for (let n = 0, k = i; n < rows.length; n++) { k = (k + by + rows.length) % rows.length; if (!rows[k].disabled) return k; }
    return -1;
  };
  const way = useWay();
  const key = (e: any) => {
    const k: string = keyOf(way, e.key), row = rows[at];
    const run = ({
      ArrowDown: () => go(next(at, 1)),
      ArrowUp: () => go(next(at < 0 ? 0 : at, -1)),
      Home: () => go(next(-1, 1)),
      End: () => go(next(0, -1)),
      Enter: () => { if (row) act(row, true); },
      ' ': () => { if (word.current.text && Date.now() - word.current.when < 700) type(' '); else if (row) act(row, true); },
      ArrowRight: () => { if (row?.deeper) deeper(row, true); },
      ArrowLeft: () => onBack?.(true),
      Backspace: () => onBack?.(true),
      Tab: () => {},
    } as Record<string, () => void>)[k];
    if (run) { e.preventDefault(); e.stopPropagation(); run(); }
    else if (k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); type(k); }
  };
  const type = (k: string) => {
    const w = word.current, fresh = Date.now() - w.when > 700;
    w.text = (fresh ? '' : w.text) + k.toLowerCase();
    w.when = Date.now();
    // The same letter again goes to the next one with that letter.
    const same = [...w.text].every((c) => c === w.text[0]), find = same ? w.text[0] : w.text;
    for (let n = 0; n < rows.length; n++) {
      const i = (Math.max(0, at) + (same ? 1 : 0) + n + rows.length) % rows.length;
      if (!rows[i].disabled && rows[i].label.toLowerCase().startsWith(find)) return go(i);
    }
  };
  const words = { fontFamily: t.font, fontSize: 16 };
  const signs = rows.some((r) => r.icon), pics = rows.some((r) => r.pic), rim = rimOf(t);
  return (
    <View ref={box} testID={within(testID, 'list')} role={role as never} aria-label={label} style={{ ...NO_FRAME }} {...(web ? ({ tabIndex: 0, onKeyDown: key, 'aria-activedescendant': at >= 0 ? `${id}-${at}` : undefined } as object) : {})}>
      {rows.map((r, i) => (
        <Come key={r.id} wait={stagger ? i * 22 : -1}>
        <View role="presentation" onPointerMove={() => { if (at !== i) setAt(i); }} onLayout={(e) => { mids.current[i] = e.nativeEvent.layout.y + e.nativeEvent.layout.height - (r.note ? 37 : pics ? 24 : 22); if (r.on) onMark?.(mids.current[i]); if (flight) lines.value = Object.assign([...lines.value], { [i]: mids.current[i] }); }}>
          <Away on={taken !== undefined && taken !== r.id} left={left === r.id} from={comes?.id === r.id ? comes : undefined} i={i} lines={lines} flight={flight} fade={fade}>
          {r.line && !!i && <View role="separator" style={[s.line, { marginHorizontal: rim, backgroundColor: `${t.text}14` }]} />}
          {!!r.group && <Text aria-hidden={web} maxFontSizeMultiplier={1.4} style={[s.group, { paddingHorizontal: rim, color: t.quiet, fontFamily: t.font, paddingTop: roomOf(t, i ? 12 : 6) }]}>{r.group}</Text>}
          <Press
            ref={(el: any) => { cells.current[i] = el; }}
            nativeID={`${id}-${i}`}
            testID={within(testID, r.test ?? r.id)}
            inset
            tabIndex={-1}
            radius={Math.max(4, t.radius - 6)}
            veil="transparent" touch={`${t.text}12`}
            disabled={r.disabled}
            accessibilityRole={role === 'menu' && r.on === undefined ? 'menuitem' : kindOf(role === 'listbox' ? 'option' : r.one ? 'menuitemradio' : 'menuitemcheckbox')}
            accessibilityLabel={`${r.label}${r.note ? `, ${r.note}` : ''}`}
            accessibilityState={{ disabled: r.disabled, selected: role === 'listbox' ? !!r.on : undefined, checked: role === 'menu' ? r.on : undefined }}
            {...(web ? ({ 'aria-selected': role === 'listbox' ? !!r.on : undefined, 'aria-checked': role === 'menu' ? r.on : undefined, 'aria-haspopup': r.deeper ? 'menu' : undefined } as object) : {})}
            onHoverOut={() => role === 'menu' && setAt((x) => (x === i ? -1 : x))}
            onPress={() => act(r, false)}
            style={[s.row, { paddingHorizontal: rim, opacity: r.disabled ? 0.5 : 1, backgroundColor: i === at && taken === undefined ? marked(t, r.danger) : 'transparent' }]}
          >
            {pics && <View style={{ width: 32 }}>{r.pic ?? (!!r.icon && <View style={{ alignItems: 'center' }}><Sign d={r.icon} size={22} color={t.text} /></View>)}</View>}
            {signs && !pics && <View style={{ width: 20 }}>{!!r.icon && <After v={comes?.id === r.id ? fade : undefined}><Sign d={r.icon} size={20} color={r.danger ? t.danger : t.text} /></After>}</View>}
            <View style={{ flexGrow: 1, flexShrink: 1 }}>
              {comes?.id === r.id && fade ? <Lands v={fade} style={[words, { fontWeight: '500' }]}>{r.label}</Lands> : <Whole maxFontSizeMultiplier={1.4} style={[words, { fontWeight: '500', color: r.danger ? t.danger : t.text }]}>{r.label}</Whole>}
              {!!r.note && <After v={comes?.id === r.id ? fade : undefined}><Whole maxFontSizeMultiplier={1.4} style={{ fontSize: 14, lineHeight: 19, color: r.disabled ? t.text : t.quiet, fontFamily: t.font }}>{r.note}</Whole></After>}
            </View>
            {!!r.end && <Text aria-hidden numberOfLines={1} maxFontSizeMultiplier={1.2} style={[{ fontSize: 14, color: t.quiet, fontFamily: t.font, paddingStart: roomOf(t, 12) }, t.grown > 1 && { flexShrink: 0 }]}>{r.end}</Text>}
            {r.deeper && <After v={comes?.id === r.id ? fade : undefined}><Sign d={DEEPER} size={18} color={t.quiet} /></After>}
            {(ticks && taken === undefined ? role === 'listbox' || r.on !== undefined : false) && <View style={{ width: 22 }}><Drawn d={SIGNS.check} on={!!r.on} size={21} color={t.text} /></View>}
          </Press>
          </Away>
        </View>
        </Come>
      ))}
    </View>
  );
}

/** A row that makes room for the one that was picked, or one that comes back from the title above it. */
/** Comes into sight late, once what flies has landed. */
const late = (v: number) => { 'worklet'; return Math.max(0, Math.min(1, v * 2 - 0.6)); };
function After({ v, children }: { v?: SharedValue<number>; children: React.ReactNode }) {
  const style = useAnimatedStyle(() => ({ opacity: v ? late(v.value) : 1 }));
  return v ? <Animated.View style={style}>{children}</Animated.View> : <>{children}</>;
}
/** The words of a title on their way back into their row. They were small and quiet there. */
function Lands({ v, style, children }: { v: SharedValue<number>; style: object; children: string }) {
  const t = useTheme(), way = useWay();
  const fly = useAnimatedStyle(() => ({ transform: [{ scale: 0.875 + Math.min(1.02, v.value) * 0.125 }] }));
  const ink = useAnimatedStyle(() => ({ color: interpolateColor(Math.min(1, v.value), [0, 1], [t.quiet, t.text]) }));
  return <Animated.View style={[{ transformOrigin: (way > 0 ? '0% 50%' : '100% 50%') as never }, fly]}><AnimatedText maxFontSizeMultiplier={1.4} style={[style, ink]}>{children}</AnimatedText></Animated.View>;
}
function Away({ on, left, from, i, lines, flight, fade, children }: { on: boolean; left: boolean; /** How far a new level has come. What flies in is there from the start, the rest follows. */ fade?: SharedValue<number>; from?: { from: number; x: number }; i: number; lines: SharedValue<number[]>; /** What flies past: up to the title from `a`, or down to the row `mine`. */ flight?: { mine: number; a: number; by: number }; children: React.ReactNode }) {
  const t = useTheme(), way = useWay();
  const v = useSharedValue(1), far = useSharedValue(flight ? 1 : 0), start = useRef(from).current;
  useEffect(() => { v.value = withTiming(on ? 0 : 1, { duration: on ? 90 : 120 }); }, [on, v]);
  useEffect(() => { far.value = withSpring(0, t.spring); }, [far, t.spring]);
  const style = useAnimatedStyle(() => {
    // Two lines of words never lie on each other: a row shows once the one that flies has left its place.
    let room = 99;
    if (flight && far.value > 0.002 && flight.mine !== i) {
      const mid = lines.value[i], goal = flight.mine < 0 ? -22 : lines.value[flight.mine];
      if (mid === undefined || goal === undefined) room = 0;
      else if (flight.mine < 0) room = mid - (goal + (flight.a - goal) * far.value);
      else if (mid < goal) room = goal + flight.by * far.value - mid;
    }
    return { opacity: left ? 0 : v.value * Math.max(0, Math.min(1, (room - 16) / 16)) * (fade && !start ? late(fade.value) : 1), transform: [{ translateX: way * far.value * (start?.x ?? 0) }, { translateY: far.value * (start?.from ?? 0) }] };
  });
  return <Animated.View role="presentation" style={style}>{children}</Animated.View>;
}

function Come({ wait, children }: { wait: number; children: React.ReactNode }) {
  const t = useTheme();
  const v = useSharedValue(wait < 0 ? 1 : 0);
  useEffect(() => { if (wait >= 0) v.value = withDelay(wait, withSpring(1, t.spring)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, v.value), transform: [{ translateY: (1 - v.value) * -8 }] }));
  return wait < 0 ? <>{children}</> : <Animated.View role="presentation" style={style}>{children}</Animated.View>;
}

const styles = roomy((r, h) => ({
  panel: { position: 'absolute', start: 0, top: 0 },
  wide: { position: 'absolute', start: 0, top: 0, alignItems: 'flex-start' },
  ghost: { position: 'absolute', start: 0, top: 0, flexDirection: 'row', pointerEvents: 'none' },
  trigger: { flexDirection: 'row', alignItems: 'center', overflow: 'hidden', maxWidth: '100%' },
  said: { flexDirection: 'row', alignItems: 'center' },
  row: { minHeight: h(44), paddingVertical: r(8), flexDirection: 'row', alignItems: 'center', gap: r(10) },
  line: { height: 1, marginVertical: r(6) },
  group: { fontSize: 14, paddingBottom: 4 },
}));
