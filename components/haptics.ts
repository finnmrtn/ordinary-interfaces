import { Platform } from 'react-native';
import { document, matchMedia, navigator, type HTMLLabelElement } from './web';

/** The part of expo-haptics we use. An app without it runs the same, only the thumb feels nothing. */
type Engine = {
  selectionAsync: () => Promise<void>;
  impactAsync: (style: 'light' | 'medium' | 'soft' | 'rigid') => Promise<void>;
  notificationAsync: (type: 'success' | 'warning' | 'error') => Promise<void>;
};
declare const require: (name: string) => unknown;
let engine: Engine | undefined;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  engine = require('expo-haptics') as Engine;
} catch {}

/**
 * What the thumb feels. Each name is a meaning, not a strength, so the same thing
 * always feels the same across an app.
 */
export type Feel = 'select' | 'step' | 'snap' | 'lift' | 'drop' | 'limit' | 'done' | 'warn' | 'error';

/** One beat: a pause before it, how long it is (ms), how strong (0 to 1). */
export type Beat = [pause: number, length: number, strength: number];

/** The shape of each feel. Phones with a real engine use their own version of it, see `native` below. */
export const FEELS: Record<Feel, Beat[]> = {
  select: [[0, 8, 0.35]],
  step: [[0, 6, 0.25]],
  snap: [[0, 12, 0.55]],
  lift: [[0, 18, 0.7]],
  drop: [[0, 14, 0.4]],
  limit: [[0, 10, 1]],
  done: [[0, 14, 0.55], [90, 22, 0.9]],
  warn: [[0, 20, 0.8], [120, 16, 0.5]],
  error: [[0, 14, 0.9], [60, 14, 0.9], [60, 26, 1]],
};

const native: Record<Feel, (e: Engine) => Promise<void>> = {
  select: (e) => e.selectionAsync(),
  step: (e) => e.selectionAsync(),
  snap: (e) => e.impactAsync('light'),
  lift: (e) => e.impactAsync('medium'),
  drop: (e) => e.impactAsync('soft'),
  limit: (e) => e.impactAsync('rigid'),
  done: (e) => e.notificationAsync('success'),
  warn: (e) => e.notificationAsync('warning'),
  error: (e) => e.notificationAsync('error'),
};

let on = true;
let last = 0;
const ears = new Set<(kind: Feel) => void>();

/** For a switch in your settings. The phone's own setting always wins. */
export const setHaptics = (value: boolean) => {
  on = value;
};
/** Called for every feel, also on devices without an engine. Returns the way to stop. */
export const onFeel = (fn: (kind: Feel) => void) => {
  ears.add(fn);
  return () => {
    ears.delete(fn);
  };
};

/** Let the thumb know. Does nothing where the device can't. */
export function tick(kind: Feel = 'select') {
  const now = Date.now();
  // A fast drag over many steps would turn into a buzz.
  if (kind === 'step' && now - last < 35) return;
  last = now;
  ears.forEach((fn) => fn(kind));
  if (!on) return;
  if (Platform.OS === 'web') return web(kind);
  if (engine) native[kind](engine).catch(() => {});
}

// Browsers: Android can vibrate. Safari on an iPhone can't, but it ticks when a switch is flipped.
let flip: HTMLLabelElement | undefined;
function web(kind: Feel) {
  if (typeof navigator === 'undefined' || typeof document === 'undefined') return;
  // Browsers only allow it after someone has touched the page.
  if (!matchMedia('(pointer: coarse)').matches || navigator.userActivation?.hasBeenActive === false) return;
  if (typeof navigator.vibrate === 'function') {
    navigator.vibrate(FEELS[kind].flatMap(([pause, length, strength], i) => (i ? [pause, Math.round(length * (0.6 + strength))] : [Math.round(length * (0.6 + strength))])));
    return;
  }
  if (!flip) {
    flip = document.createElement('label');
    flip.setAttribute('aria-hidden', 'true');
    flip.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.tabIndex = -1;
    box.setAttribute('switch', '');
    flip.append(box);
    document.body.append(flip);
  }
  let at = 0;
  FEELS[kind].forEach(([pause, length]) => {
    at += pause;
    if (at) setTimeout(() => flip?.click(), at);
    else flip?.click();
    at += length;
  });
}
