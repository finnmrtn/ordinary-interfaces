import { startTransition, useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useReducedMotion } from './calm';
import { clearTimeout, IntersectionObserver, type Element, type Sight } from './web';

type Eye = InstanceType<typeof IntersectionObserver>;
// One pair of eyes for the whole page, however many things ask.
const asks = new Map<Element, (seen: boolean) => void>();
let eye: Eye | undefined;
/** Says when something comes into view and when it leaves, both a little outside of the window. Gives back how to stop asking. */
export function watch(el: Element, tell: (seen: boolean) => void) {
  // Nobody waits for this answer, so it never comes before a finger or a scroll.
  eye ??= new IntersectionObserver((all: Sight[]) => startTransition(() => all.forEach((x) => asks.get(x.target)?.(x.isIntersecting))), { rootMargin: '80px' });
  asks.set(el, tell);
  eye.observe(el);
  return () => { asks.delete(el); eye?.unobserve(el); };
}
/**
 * Whether somebody can see it now. Whatever runs by itself asks here first, and stands still while nobody looks.
 * On a phone a list takes away what is out of view, so there it is always true. `on` is for things that only run now and then.
 */
export function useSeen(on = true) {
  const box = useRef<any>(null), [seen, set] = useState(true);
  useEffect(() => (on && Platform.OS === 'web' && typeof IntersectionObserver !== 'undefined' && box.current ? watch(box.current, set) : undefined), [on]);
  return [box, seen] as const;
}

// Kinds of things somebody has already handled. They need no hint any more.
const known = new Set<string>();

/**
 * Shows once what a thing can do, a moment after it has come into view. Never under reduced motion,
 * and never again once somebody has touched one of its kind: call `met` for that.
 */
export function useGlance(kind: string, on: boolean, run: () => void, wait = 320) {
  const box = useRef<any>(null);
  const still = useReducedMotion();
  const go = useRef(run);
  go.current = run;
  useEffect(() => {
    if (!on || still || known.has(kind)) return;
    let id: ReturnType<typeof setTimeout> | undefined, eye: Eye | undefined;
    const soon = () => { id = setTimeout(() => { if (!known.has(kind)) go.current(); }, wait); };
    if (Platform.OS === 'web' && typeof IntersectionObserver !== 'undefined' && box.current) {
      eye = new IntersectionObserver((e: Sight[]) => { if (e.some((x) => x.isIntersecting)) { eye?.disconnect(); soon(); } }, { threshold: 0.6 });
      eye.observe(box.current);
    } else soon();
    return () => { eye?.disconnect(); clearTimeout(id); };
  }, [kind, on, still, wait]);
  const met = useCallback(() => { known.add(kind); }, [kind]);
  /** Whether there is still something to show. Read once, for what has to stand differently before. */
  const fresh = on && !still && !known.has(kind);
  return { box, met, fresh, still };
}
