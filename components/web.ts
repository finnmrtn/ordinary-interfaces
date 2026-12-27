/**
 * What a browser has and a phone has not. Every part takes it from here, so the files pass the type check of an app
 * that knows nothing of browsers, and nobody has to let the browser's types into the whole app.
 * Where an app has those types, as with Expo, they are the real ones. Everywhere else anything goes.
 */
import { Platform } from 'react-native';

type G = typeof globalThis;
type Of<K extends string> = G extends { document: unknown } ? (K extends keyof G ? G[K] : any) : any;
type One<K extends string> = Of<K> extends { prototype: infer P } ? P : any;

const g = globalThis as any;
/** On a phone, on a server and in most tests these two are not there. Ask with `typeof` first, as always. */
export const document: Of<'document'> = g.document;
export const window: Of<'window'> = g.window;
export const IntersectionObserver: Of<'IntersectionObserver'> = g.IntersectionObserver;
export const MutationObserver: Of<'MutationObserver'> = g.MutationObserver;
/** Without a browser it is empty, so asking it for its name is safe. */
export const navigator: Of<'navigator'> = g.navigator ?? {};
/** Without a browser nothing matches. */
export const matchMedia: Of<'matchMedia'> = (ask: string) => (typeof g.matchMedia === 'function' ? g.matchMedia(ask) : { matches: false, media: ask, addEventListener() {}, removeEventListener() {} });
export const getComputedStyle: Of<'getComputedStyle'> = (el: any, part?: any) => g.getComputedStyle(el, part);

/** The same as ever. Only that the types of React Native do not let you clear a timer that was never set. */
export const clearTimeout = (id?: any) => g.clearTimeout(id);
/** These three are on a phone as well, only their types are not. */
export const queueMicrotask = (run: () => void): void => g.queueMicrotask(run);
export const btoa = (x: string): string => g.btoa(x);
export const atob = (x: string): string => g.atob(x);

/** What an IntersectionObserver tells about one thing. */
export type Sight = { target: Element; isIntersecting: boolean };
export type Element = One<'Element'>;
export type HTMLElement = One<'HTMLElement'>;
export type HTMLInputElement = One<'HTMLInputElement'>;
export type HTMLLabelElement = One<'HTMLLabelElement'>;
export type CanvasRenderingContext2D = One<'CanvasRenderingContext2D'>;
export type Node = One<'Node'>;
export type DOMRect = One<'DOMRect'>;
export type Event = One<'Event'>;
export type KeyboardEvent = One<'KeyboardEvent'>;
export type PointerEvent = One<'PointerEvent'>;
export type MouseEvent = One<'MouseEvent'>;
export type WheelEvent = One<'WheelEvent'>;
export type TouchEvent = One<'TouchEvent'>;
/** For what gets the focus from code and cannot be pressed. A browser draws its own square frame around that, and a width of 0 does not take it away. */
export const NO_FRAME = { outlineWidth: 0, ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) } as { outlineWidth: 0 };
