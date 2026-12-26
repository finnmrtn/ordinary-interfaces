import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BackHandler, Keyboard, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { interpolateColor, ReduceMotion, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { floats } from './popup';
import { useTheme } from './theme';

const web = Platform.OS === 'web';

/** Keeps the focus inside a layer while it is open, and brings it back afterwards. In a browser only. */
export function useTrap(box: React.RefObject<any>, on: boolean) {
  useEffect(() => {
    if (!on || Platform.OS !== 'web') return;
    const el = box.current as HTMLElement | null;
    const before = document.activeElement as HTMLElement | null;
    el?.focus({ preventScroll: true });
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !el) return;
      const all = Array.from(el.querySelectorAll<HTMLElement>('a[href],button,input,select,textarea,[tabindex="0"]')).filter((x) => x.offsetParent && !x.closest('[inert]'));
      const now = document.activeElement, edge = e.shiftKey ? all[0] : all[all.length - 1];
      if (!all.length || now === edge || !el.contains(now) || (e.shiftKey && now === el)) {
        e.preventDefault();
        (e.shiftKey ? all[all.length - 1] : all[0])?.focus();
      }
    };
    document.addEventListener('keydown', trap);
    return () => {
      document.removeEventListener('keydown', trap);
      if (el?.contains(document.activeElement) || document.activeElement === document.body) before?.focus({ preventScroll: true });
    };
  }, [on, box]);
}

/** Android's back closes the layer, not the screen behind it. */
export function useBack(on: boolean, close: () => void) {
  const now = useRef(close);
  now.current = close;
  useEffect(() => {
    if (!on || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { now.current(); return true; });
    return () => sub.remove();
  }, [on]);
}

/** How much of the bottom of a layer the keyboard covers. A browser moves the page by itself, so there it is 0. */
export function useLift(box: React.RefObject<any>, on: boolean) {
  const { height } = useWindowDimensions();
  const [lift, setLift] = useState(0);
  useEffect(() => {
    if (!on || Platform.OS === 'web') return;
    const ios = Platform.OS === 'ios';
    const a = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) => box.current?.measureInWindow((_x: number, y: number, _w: number, h: number) => setLift(Math.max(0, y + h - (height - e.endCoordinates.height)))));
    const b = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setLift(0));
    return () => { a.remove(); b.remove(); setLift(0); };
  }, [on, box, height]);
  return lift;
}

/* ---------- what was pressed becomes the layer ---------- */

export type Box = { x: number; y: number; w: number; h: number };
type Face = { back: string; ring?: string; round: number };
const NOWHERE: Box = { x: 0, y: 0, w: 0, h: 0 };
/** Things leave faster than they come, and never swing on their way out. */
export const LEAVE = { duration: 175, dampingRatio: 1, energyThreshold: 5e-4 }; // the last pixel is not waited for
/** Without movement there is still a change to see: one picture fades into the other. */
export const FADE = { duration: 150, reduceMotion: ReduceMotion.Never };

// The last button that was pressed, by a finger or a key. A browser can be asked for it, so nobody has to hand it in.
type Push = { el: HTMLElement | null; x: number; y: number; when: number };
let last: Push | null = null, before: Push | null = null, turned = 0;
/** Something else stands here from now on. */
const turn = () => { turned = Date.now(); };
if (web && typeof document !== 'undefined') {
  const note = (e: Event) => {
    if (e instanceof KeyboardEvent && e.key !== 'Enter' && e.key !== ' ') return;
    const el = (e.target as Element | null)?.closest?.<HTMLElement>('button,a,[role=button],[role=link]') ?? null, r = el?.getBoundingClientRect();
    before = last;
    last = { el, x: (e as PointerEvent).clientX ?? (r ? r.x + r.width / 2 : 0), y: (e as PointerEvent).clientY ?? (r ? r.y + r.height / 2 : 0), when: Date.now() };
  };
  document.addEventListener('pointerdown', note, true);
  document.addEventListener('keydown', note, true);
  // The second half of a double press was meant for what stood there before, so it does nothing.
  const twice = () => !!last && !!before && last.when - before.when <= 400 && before.when <= turned && last.when >= turned && Math.abs(last.x - before.x) <= 24 && Math.abs(last.y - before.y) <= 24;
  document.addEventListener('click', (e) => { if (twice()) { e.stopPropagation(); e.preventDefault(); } }, true);
  // Nor does it take the focus out of the field that just got it.
  document.addEventListener('mousedown', (e) => { if (twice()) e.preventDefault(); }, true);
}
/** For everything that opens over a page. */
export function useOpened(open: boolean) {
  useLayoutEffect(() => { if (open) turn(); }, [open]);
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
    if (!web) return x.measureInWindow((ax: number, ay: number, w: number, h: number) => stage.current?.measureInWindow((sx: number, sy: number, sw: number, sh: number) => {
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
      const under = web && box ? (foot?.current as HTMLElement | null) : null, main = under ? Array.from(under.querySelectorAll<HTMLElement>('button,[role=button]')).pop() : null;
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
  /** Reduced motion: it only fades. */
  still?: boolean;
  children: React.ReactNode;
} & React.ComponentProps<typeof View>;

/** The panel of a layer. It is the button first, then on its way, then itself, and the same way back. */
export const Shell = React.forwardRef<any, ShellProps>(function Shell({ origin, p, rest, round, low = round, calm = { x: 0, y: 0 }, still, children, style, ...own }, ref) {
  const t = useTheme();
  const { at, way, face, ghost } = origin;
  const now = useDerivedValue(() => {
    const k = way.value ? p.value : 1, a = at.value, b = rest.value, mix = (x: number, y: number) => x + (y - x) * k;
    const w = Math.max(0, mix(a.w, b.w)), h = Math.max(0, mix(a.h, b.h));
    return { x: mix(a.x + a.w / 2, b.x + b.w / 2) - w / 2, y: mix(a.y + a.h / 2, b.y + b.h / 2) - h / 2, w, h, k: Math.max(0, Math.min(1, k)) };
  });
  const box = useAnimatedStyle(() => {
    const n = now.value, q = way.value || still ? 0 : 1 - p.value;
    return { width: n.w, height: n.h, opacity: way.value ? 1 : Math.max(0, Math.min(1, p.value * (still ? 1 : 1.6))), transform: [{ translateX: n.x + calm.x * q }, { translateY: n.y + calm.y * q }, { scale: 1 - q * 0.05 }] };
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
        <Animated.View style={[s.layer, inner]}>{children}</Animated.View>
        <Animated.View ref={ghost} aria-hidden {...(web ? ({ inert: true } as object) : {})} style={[s.layer, { pointerEvents: 'none' }, words]} />
      </Animated.View>
      {!!face.ring && <Animated.View aria-hidden style={[StyleSheet.absoluteFill, { boxShadow: face.ring, pointerEvents: 'none' } as object, corners, rim]} />}
    </Animated.View>
  );
});

/* ---------- one step after another ---------- */

type Kept = { n: number; node: React.ReactNode };
/**
 * What is there now and, for a moment, what was there before. Another key is another step. A key that was
 * there already is the way back, so it comes from the other side.
 */
export function useTurn(node: React.ReactNode, key: React.Key | null) {
  const before = useRef(node);
  const [at, set] = useState<{ n: number; key: React.Key | null; path: (React.Key | null)[]; back: boolean; old: Kept | null }>({ n: 0, key, path: [key], back: false, old: null });
  if (at.key !== key) {
    const i = at.path.indexOf(key), back = i >= 0;
    set({ n: at.n + 1, key, back, path: back ? at.path.slice(0, i + 1) : [...at.path, key], old: { n: at.n, node: before.current } });
  }
  useEffect(() => { before.current = node; });
  useEffect(() => {
    if (!at.n) return;
    turn();
    const id = setTimeout(() => set((x) => ({ ...x, old: null })), 180);
    return () => clearTimeout(id);
  }, [at.n]);
  return { n: at.n, back: at.back, all: [...(at.old ? [{ ...at.old, out: true }] : []), { n: at.n, node, out: false }] };
}

/** One of the two. The old one cannot be pressed any more while it leaves. */
export function Turn({ out, first, back, style, children }: { out: boolean; first: boolean; back: boolean; style?: object; children: React.ReactNode }) {
  const t = useTheme(), still = useReducedMotion(), side = still ? 0 : back ? -1 : 1;
  const seen = useSharedValue(first ? 1 : 0), x = useSharedValue(first ? 0 : side * 22);
  useEffect(() => {
    // With less movement the layer takes its new height at once, so the old one is gone at once as well.
    if (out) { seen.value = still ? 0 : withTiming(0, { ...FADE, duration: 90 }); if (!still) x.value = withTiming(side * -16, { duration: 150 }); }
    else if (!first) { seen.value = withDelay(still ? 0 : 60, withTiming(1, { ...FADE, duration: 150 }), ReduceMotion.Never); if (!still) x.value = withSpring(0, t.spring); }
  }, [out]); // eslint-disable-line react-hooks/exhaustive-deps
  const look = useAnimatedStyle(() => ({ opacity: seen.value, transform: [{ translateX: x.value }] }));
  return <Animated.View aria-hidden={out || undefined} importantForAccessibility={out ? 'no-hide-descendants' : 'auto'} {...(web ? ({ inert: out || undefined } as object) : {})} style={[style, { pointerEvents: out ? 'none' : 'auto' }, look]}>{children}</Animated.View>;
}

const s = StyleSheet.create({
  shell: { position: 'absolute', left: 0, top: 0, outlineWidth: 0 },
  layer: { position: 'absolute', left: 0, top: 0 },
});
