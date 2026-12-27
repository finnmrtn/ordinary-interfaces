import React, { createContext, useContext, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { I18nManager, Platform, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
// Only React Native Web has these two, and nothing asks for them on a phone. By their names, never `import * as`: that copies
// only what lies on top, and an app that lays a stand-in over React Native in its tests has all the rest below it.
// @ts-ignore
import { unstable_createElement as make, useLocaleContext } from 'react-native';
import { document, MutationObserver } from './web';

// Everything here can run from right to left. Rows turn by themselves, `start` and `end` name the places, and what is left
// is told by one number: 1 from left to right, -1 from right to left. Whatever moves to the side is multiplied by it.

export type Way = 1 | -1;
export type Dir = 'ltr' | 'rtl';
const web = Platform.OS === 'web';
const wayOf = (dir?: Dir | null): Way => (dir === 'rtl' ? -1 : 1);

/** On a phone: what the theme says, or what a box around says that stands still. */
const Said = createContext<Way | undefined>(undefined);
/** React Native Web knows by itself which way the place runs where something stands, and `start` and `end` go by the same. */
const useLocale: () => { direction?: Dir; locale?: string } = (web && (useLocaleContext as any)) || (() => ({}));

/** 1 from left to right, -1 from right to left. */
export const useWay: () => Way = web ? () => wayOf(useLocale().direction) : () => useContext(Said) ?? (I18nManager?.isRTL ? -1 : 1);

/** The arrow to the left goes to the next one where things run from right to left. So a part asks for a key by what it means from left to right. */
export const keyOf = (way: Way, key: string) => (way > 0 ? key : key === 'ArrowLeft' ? 'ArrowRight' : key === 'ArrowRight' ? 'ArrowLeft' : key);

/** How far a ScrollView stands from its start, out of what it says, and what to tell it, out of how far. From right to left a browser counts below zero, and a phone still from the left. `all` is how wide what it holds is, `box` the part that is seen. */
export const farOf = (way: Way, x: number, all: number, box: number) => (way > 0 ? x : web ? -x : all - box - x);

/** For words that stand at the start or at the end of a line. A phone turns left and right round by itself. */
export const ALIGN = (web ? { start: 'start', end: 'end' } : { start: 'left', end: 'right' }) as { start: 'left'; end: 'right' };

/** Makes a box run that way, whatever is around it: `<View {...runs(way, style)}>`. A window of its own needs it, and so do pieces that stand in one line in their own order. Its own `start` a browser counts by that way and a phone by what is around it, so where it stands is said by a box around it. */
export const runs = (way: Way, style?: any): { style: any } => (web ? ({ dir: way < 0 ? 'rtl' : 'ltr', style } as object as { style: any }) : { style: [style, { direction: way < 0 ? 'rtl' : 'ltr' }] });
/** For a box whose children are placed by what was measured, such as the stage of a layer. On a phone left would be the right side there. In a browser left is always left. */
export const MEASURED = (web ? {} : { direction: 'ltr' }) as ViewStyle;
const Outside = createContext<Way | undefined>(undefined);
/** In a box that never turns: which way everything around it runs. Anywhere else it is the same as useWay. */
export const useAround = (): Way => { const here = useWay(); return useContext(Outside) ?? here; };
/** A box that never turns, for a plot or anything else that is placed by numbers. The parts in it know it too. `way` turns words in there back again. */
export function Straight({ way = 1, as: Box = View, style, children, ...rest }: ViewProps & { way?: Way; /** Another kind of box, for one that moves. */ as?: React.ElementType; style?: StyleProp<ViewStyle>; ref?: React.Ref<any> }) {
  const around = useAround();
  return <Outside.Provider value={around}><Said.Provider value={way}><Box {...rest} {...runs(way, style)}>{children}</Box></Said.Provider></Outside.Provider>;
}
/** In a box that never turns: a piece with words that runs again as everything around it does. It is placed by left and right, as all things in there. */
export const Around = (p: React.ComponentProps<typeof Straight>) => <Straight {...p} way={useAround()} />;

/** Which way the letters of some words run. For a line that is put together out of pieces: they stand as in the sentence, whatever is around it. */
export const lettersOf = (x: string): Way => (/[\u0590-\u08ff\ufb1d-\ufefc]/.test(x) ? -1 : 1);

/** Digits, signs and spaces without a letter: a price, a card, a phone number. They keep their order wherever they stand, or the minus would come after the number. */
export const figures = (x: unknown) => typeof x === 'number' || (typeof x === 'string' && /\d/.test(x) && !/[^\W\d_]|[\u00c0-\u1fff\u2c00-\ud7ff\uf900-\uffdc]/.test(x));

// ---- which way the page runs

const asks = new Set<() => void>();
let eye: any;
const listen = (run: () => void) => {
  asks.add(run);
  if (web && !eye && MutationObserver) {
    eye = new MutationObserver(() => asks.forEach((x) => x()));
    [document.documentElement, document.body].forEach((x) => x && eye.observe(x, { attributes: true, attributeFilter: ['dir'] }));
  }
  return () => { asks.delete(run); };
};
const ofPage = (): Dir => (web && typeof document !== 'undefined' && (document.body?.dir || document.documentElement.dir) === 'rtl' ? 'rtl' : 'ltr');

/**
 * A style that moves is written into the page by the long names of the places. The value it began with stands there as well, under
 * the short one, and React changes that one from left to right on a turn. What is written last counts, so the long names are written again.
 */
const LONG = /^(inset|margin|padding)-inline-|^border-(start|end)-/;
const again = () => document.querySelectorAll('[style*="-inline-"],[style*="border-start"],[style*="border-end"]').forEach(({ style }: any) => {
  [...style].filter((x: string) => LONG.test(x)).forEach((x: string) => { const v = style.getPropertyValue(x); style.removeProperty(x); style.setProperty(x, v); });
});

const Within = createContext<React.ReactNode>(null);
/** What stands in a ThemeProvider, handed on past the word for the direction. */
const Pass = () => <>{useContext(Within)}</>;
/**
 * What a ThemeProvider puts around everything in it. Without a word from the theme it goes by the page, also when that
 * turns round later. `says` is for a theme that names a direction: then what stands in it runs that way, whatever the page does.
 */
export function Turned({ dir, says, children }: { dir?: Dir; says: boolean; children: React.ReactNode }) {
  const page = useSyncExternalStore(listen, ofPage, () => 'ltr' as const), around = useLocale(), up = useContext(Said);
  if (!web) return <Said.Provider value={says && dir ? wayOf(dir) : up}>{says ? <Outside.Provider value={undefined}>{children}</Outside.Provider> : children}</Said.Provider>;
  // A box around it that runs its own way counts more than the page. Without one there is the language React Native Web starts with.
  const now = (says ? dir : undefined) ?? (around.direction === 'rtl' || !around.locale ? around.direction : undefined) ?? page, was = useRef(now);
  useLayoutEffect(() => { if (was.current !== now) again(); was.current = now; }, [now]);
  // The word for the direction stays the same one until it changes. A new one would draw every single part again, and in the middle of a change from day to night they would lose their place.
  const word = useMemo(() => (
    // The box is not there for the layout. It is only for the browser, which turns rows by what the page says.
    says ? <View {...runs(wayOf(now), { display: 'contents' })}><Outside.Provider value={undefined}><Pass /></Outside.Provider></View>
    // This hands the direction on without a box.
    : make ? (make as any)(Pass, { dir: now }) : <Pass />
  ), [says, now]);
  return <Within.Provider value={children}>{word}</Within.Provider>;
}
