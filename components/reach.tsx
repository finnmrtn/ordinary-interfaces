/**
 * How large the area is that answers when somebody presses, however small the thing looks.
 * The device says how large. The things around say how far: between two that can be pressed each goes to the middle and no further.
 */
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Dimensions, Platform } from 'react-native';
import { clearTimeout, document, matchMedia, window } from './web';

/**
 * What this device asks for. 44 on iPhone and iPad (Apple) and for a finger in a browser (WCAG 2.5.5), 48 on Android, 60 on Vision Pro, 28 for a mouse (Apple for the Mac, WCAG 2.5.8 wants 24 at least).
 * A laptop with a touch screen has both, so there the finger counts. On a server nobody knows, so there it does too.
 */
const fine = matchMedia('(any-pointer: fine)'), coarse = matchMedia('(any-pointer: coarse)');
const device = () => {
  const { OS, isVision } = Platform as { OS: string; isVision?: boolean };
  if (OS === 'web') return fine.matches && !coarse.matches ? 28 : 44;
  return OS === 'android' ? 48 : isVision ? 60 : OS === 'macos' ? 28 : 44;
};
/** How large the area of everything that can be pressed is at least: the `target` of your theme, or what the device asks for. */
export const targetOf = (t: { target?: number }) => t.target ?? device();

type Sides = { top: number; bottom: number; left: number; right: number };
/** No further than this on that side. */
export type Reach = { top?: number; bottom?: number; start?: number; end?: number };
type Rect = { x: number; y: number; w: number; h: number };
type Thing = { el: () => any; /** Where it stood the last time. */ was?: Rect; floor: object; /** Only for what wants to be larger than it looks. */ asks?: { target: number; most: Partial<Sides>; tell: (s: Sides | undefined) => void } };

/** Everything that can be pressed and stands there now. */
const things = new Set<Thing>();
let askers = 0, soon: any, late: any, since = 0, more = 0;
const WAIT = 460;
const wait = () => {
  if (!late) since = Date.now();
  clearTimeout(late);
  late = setTimeout(() => { late = undefined; look(); }, Math.max(0, Math.min(WAIT, since + 1000 - Date.now())));
};
/** Look again once all that moves has come to rest, and no later than after a second. With `now` in a moment as well, for something that has just come. */
function settle(now?: boolean) {
  if (!askers) return;
  if (now && !soon) soon = setTimeout(() => { soon = undefined; look(); }, 20);
  more = 5;
  wait();
}
const measure = (x: Thing) => new Promise<Rect | null>((say) => {
  const el = x.el();
  if (typeof el?.getBoundingClientRect === 'function') {
    const r = el.getBoundingClientRect();
    return say({ x: r.x, y: r.y, w: r.width, h: r.height });
  }
  // The old way of a phone. What has just gone may never answer, and nobody waits for it.
  setTimeout(() => say(null), 200);
  el?.measureInWindow?.((x1: number, y: number, w: number, h: number) => say({ x: x1, y, w, h }));
});
/** How much is missing on each side of something that is `n` large. */
const lack = (target: number, n: number) => Math.max(0, Math.ceil((target - Math.round(n * 2) / 2) / 2));
async function look() {
  const all = [...things], own = await Promise.all(all.map((x) => (x.asks ? measure(x) : null)));
  const small = all.some((x, i) => !!own[i] && own[i]!.w > 1 && lack(x.asks!.target, Math.min(own[i]!.w, own[i]!.h)) > 0);
  // Nobody is too small: then nobody else has to be asked where they are.
  const at = small ? await Promise.all(all.map((x, i) => own[i] ?? measure(x))) : own;
  let moved = false;
  all.forEach((x, i) => {
    const r = at[i], was = x.was;
    if (!x.asks || !r || r.w < 2 || r.h < 2) return;
    x.asks.tell(small ? shares(x, r, all, at) : undefined);
    if (small && (!was || Math.abs(was.x - r.x) + Math.abs(was.y - r.y) + Math.abs(was.w - r.w) + Math.abs(was.h - r.h) > 0.6)) moved = true;
    x.was = r;
  });
  // Something is still on its way, a spring for example. What never rests is not followed for ever.
  if (moved && !late && more-- > 0) wait();
}
const PAIRS = [['top', 'bottom'], ['left', 'right']] as const;
/** So far it goes on each side. */
function shares(me: Thing, r: Rect, all: Thing[], at: (Rect | null)[]): Sides | undefined {
  const { target, most } = me.asks!, x = lack(target, r.w), y = lack(target, r.h);
  if (!x && !y) return undefined;
  const room: Sides = { top: most.top ?? 99, bottom: most.bottom ?? 99, left: most.left ?? 99, right: most.right ?? 99 }, less = (side: keyof Sides, n: number) => { room[side] = Math.max(0, Math.min(room[side], n)); };
  all.forEach((o, i) => {
    const q = at[i];
    if (o === me || o.floor !== me.floor || !q || q.w < 2 || q.h < 2) return;
    const dx = Math.max(q.x - r.x - r.w, r.x - q.x - q.w), dy = Math.max(q.y - r.y - r.h, r.y - q.y - q.h);
    // One lies on the other, a cross on a chip or a button in a row: no neighbours.
    if (dx < -1 && dy < -1) return;
    // Each may go twice as far to one side as it needs, so that far they can meet.
    const his = (n: number) => (o.asks ? lack(o.asks.target, n) : 0);
    if (dx >= dy) { if (dy < 2 * (y + his(q.h))) less(q.x > r.x ? 'right' : 'left', dx / 2); } else if (dx < 2 * (x + his(q.w))) less(q.y > r.y ? 'bottom' : 'top', dy / 2);
  });
  const out: Sides = { top: y, bottom: y, left: x, right: x };
  for (const [a, b] of PAIRS) {
    const n = out[a];
    // What one side has no room for, the other takes.
    out[a] = Math.min(room[a], n + Math.max(0, n - room[b]));
    out[b] = Math.min(room[b], n + Math.max(0, n - room[a]));
  }
  return out;
}

const Level = createContext<object>({});
/** What stands in here lies over the page, so nothing on the page is its neighbour. */
export const Floor = ({ children }: { children: React.ReactNode }) => <Level.Provider value={useRef({}).current}>{children}</Level.Provider>;

/** Tells that something can be pressed here. With `reach` it hears how far it may go beyond its edge. */
export function useReach(el: React.RefObject<any>, target: number, reach: boolean | Reach | undefined, way = 1, here = true): Sides | undefined {
  const floor = useContext(Level), [far, setFar] = useState<Sides>(), asks = !!reach, most = typeof reach === 'object' ? reach : {};
  const limit = { top: most.top, bottom: most.bottom, left: way > 0 ? most.start : most.end, right: way > 0 ? most.end : most.start }, now = useRef({ target, limit });
  now.current = { target, limit };
  useEffect(() => {
    if (!here) return;
    const thing: Thing = {
      el: () => el.current, floor,
      // Half a pixel is nothing to draw again for.
      asks: asks ? { get target() { return now.current.target; }, get most() { return now.current.limit; }, tell: (s) => setFar((was) => (was && s ? (Object.keys(s) as (keyof Sides)[]).every((k) => Math.abs(s[k] - was[k]) < 0.6) : was === s) ? was : s) } : undefined,
    };
    things.add(thing);
    if (asks) askers++;
    settle(asks);
    return () => { things.delete(thing); if (asks) askers--; settle(); };
  }, [el, floor, asks, here]);
  // It may stand somewhere else now, or be larger.
  useEffect(() => { if (asks) settle(); });
  return asks ? far : undefined;
}
/** For what is no `Press`, a field for example: the things around leave it its half of the gap. */
export const useNeighbour = (el: React.RefObject<any>, on = true) => { useReach(el, 0, false, 1, on); };

if (typeof document !== 'undefined' && Platform.OS === 'web') {
  // What changes without being drawn again: a list that scrolls under something, a part that opens, a window that gets narrow.
  document.addEventListener('scroll', () => settle(), { capture: true, passive: true });
  document.addEventListener('pointerup', () => settle(), true);
  document.addEventListener('keyup', () => settle(), true);
  window.addEventListener?.('resize', () => settle());
  document.fonts?.ready?.then?.(() => settle(true));
} else Dimensions.addEventListener?.('change', () => settle());
