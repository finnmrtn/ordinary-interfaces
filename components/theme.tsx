import React, { createContext, forwardRef, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, PixelRatio, Platform, Pressable, StyleSheet, View, type AccessibilityRole, type ImageStyle, type PressableProps, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming, type AnimatedStyle } from 'react-native-reanimated';
import { targetOf, useReach, type Reach } from './reach';
import { keyOf, Turned, useWay, type Dir, type Way } from './way';
import { document } from './web';

/** One of the `words` of the theme. Where it goes with a number, a word for each plural of your language, under the names `Intl.PluralRules` gives them: `{ one: '# rule', other: '# rules' }`. English has two of them, Polish four, Arabic six. A form you leave out is said with `other`. Keep the `#` in `one`: in French that form also counts for 0, in Russian for 21 and 31. */
export type Word = string | ({ other: string } & Partial<Record<'zero' | 'one' | 'two' | 'few' | 'many', string>>);

/** What the parts say, in English. Charts, trading, tables and filters bring their own, in `terms.ts`. */
const simple = {
  // `pick` stands in an empty field. `going` and `waiting` are steps. `most` and `least` say that a number went to its end.
  close: 'Close', closeIt: 'Close *', clear: 'Clear *', remove: 'Remove *', back: 'Back from *', more: 'Show more', less: 'Show less', all: 'Show all *',
  list: 'Opens a list', search: 'Opens a list to search in', next: 'Next card', before: 'Card before',
  move: 'Move *, place #', up: 'Move up', down: 'Move down', minus: 'Fewer *', plus: 'More *', pin: 'Pins it to the top', unpin: 'Unpins it',
  done: 'done', going: 'in progress', waiting: 'not started', here: 'here now', away: 'away', unknown: 'not known yet', left: '# left', many: '# too many',
  show: 'Show *', hide: 'Hide *', still: 'Still working on it', optional: 'optional', pick: 'Pick one', most: '# is the most', least: '# is the least',
  cancel: 'Cancel', lately: 'Lately', nothing: 'Nothing for “*”', empty: 'Nothing here yet', add: 'Add “*”', searchFailed: 'Search did not work.', failed: 'That did not work.', again: 'Try again', results: { one: '# result', other: '# results' },
  code: 'Code', digits: { one: '*, # digit', other: '*, # digits' }, codeWrong: 'That code is not right', codeFailed: 'Could not check it. Try again',
  cardNumber: 'Card number', cardDate: 'MM/YY', cardCode: 'Code', cardWrong: 'One digit is not right', cardGone: 'This card has expired', cardMissing: 'Date and code are on the card too', cardEmpty: 'Start with the card number',
  strength0: 'Longer is stronger', strength1: 'Easy to guess', strength2: 'Could be stronger', strength3: 'Good', strength4: 'Hard to guess',
  longer: 'Add a word or two', common: 'This word is on every list', known: 'Leave out your name', pattern: 'Leave out rows and years',
  seconds: { one: '# second left', other: '# seconds left' }, minutes: { one: '# minute left', other: '# minutes left' },
  lightLook: 'Light', darkLook: 'Dark', autoLook: 'Auto', accent: 'Colour',
  and: 'and',
  // Buttons, fields and everything around them. `main` names the bar an app is steered with, `often` stands above a list, `fresh` is on what nobody has seen yet. `from` and `to` are the two ends of a stretch.
  copy: 'Copy', copied: 'Copied', share: 'Share', sent: 'Sent', like: 'Like', undo: 'Undo', keep: 'Keep it', clearAll: 'Clear', working: 'Working', finished: 'Done',
  notSaved: 'Did not work. Try again', notSlid: 'Did not work. Slide again', unchanged: 'That did not work. Nothing was changed.', hold: 'Press and hold to confirm', holdOn: 'Keep holding', type: 'Type “*” to go on',
  main: 'Main', often: 'You use these', looks: 'Appearance', fresh: 'new', freshOnes: '# new', of: '* of #', from: 'from', to: 'to',
  // Behind a short number, only on phones that have no words for it themselves, such as every iPhone.
  thousand: '#K', million: '#M', billion: '#B', trillion: '#T',
  // What charts and numbers share: time and stretches of it. `blank` is the name for having no value, `average` is short for a small place, `filled` is an order that went through.
  pastSeconds: { one: 'past second', other: 'past # seconds' }, pastMinutes: { one: 'past minute', other: 'past # minutes' }, pastHours: { one: 'past hour', other: 'past # hours' }, pastDays: { one: 'past day', other: 'past # days' }, pastWeeks: { one: 'past week', other: 'past # weeks' }, pastMonths: { one: 'past month', other: 'past # months' }, pastYears: { one: 'past year', other: 'past # years' },
  inSeconds: { one: 'in # second', other: 'in # seconds' }, inMinutes: { one: 'in # minute', other: 'in # minutes' }, inHours: { one: 'in # hour', other: 'in # hours' }, inDays: { one: 'in # day', other: 'in # days' }, inWeeks: { one: 'in # week', other: 'in # weeks' }, inMonths: { one: 'in # month', other: 'in # months' }, inYears: { one: 'in # year', other: 'in # years' },
  justNow: 'just now', yesterday: 'yesterday', ended: 'ended', sec: '# s', min: '# min', hrs: '# h', hours: { one: '# hour', other: '# hours' }, days: { one: '# day', other: '# days' },
  between: 'between * and #', below: 'below #', above: 'above #', under: 'under #', over: 'over #', or: 'or', yes: 'yes', no: 'no', none: 'No *', sum: 'Sum', average: 'Avg', filled: 'Filled', same: 'Same', loading: 'Loading', blank: 'Nothing',
};
/** Every word there is. `result` and `second` are from before a word had forms. An app that sets them still hears them for exactly one. */
export interface ThemeWords extends Record<keyof typeof simple, Word> { result?: Word; second?: Word }

export const defaultTheme = {
  accent: '#232322',
  onAccent: '#ffffff',
  surface: '#ffffff',
  muted: '#efeeec',
  text: '#232322',
  quiet: '#65625e',
  danger: '#d91436',
  onDanger: '#ffffff',
  /** For signs and bars. Words take `goodText`, the same green made deep enough to read. */
  good: '#00c978',
  goodText: '#007547',
  star: '#ffb800',
  /** For a like. Livelier than `danger`: a heart is no warning. */
  heart: '#ff304f',
  /** For icons, labels and pictures. Always with `text` on top, never as text. */
  pop: { sky: '#8bdcff', pink: '#ffb3d6', sun: '#ffd043', mint: '#7fe8ad', coral: '#ffa98a' },
  /** The ring around what the keyboard is on. */
  focus: '#0a7cff',
  radius: 18,
  /** Room inside things and between them. 1 is regular, 0.75 is tight, 1.25 is airy. */
  space: 1,
  /** For things that follow or change in place. Calm. */
  spring: { duration: 420, dampingRatio: 0.86 },
  /** For things that land after you let go. Livelier. */
  bounce: { duration: 520, dampingRatio: 0.58 },
  /** One family that has every weight in it. */
  font: undefined as string | undefined,
  /** A family for each weight, for an app that loads one file for each: `{ 400: 'Barlow-Regular', 600: 'Barlow-SemiBold' }`. A weight that is missing takes the nearest. */
  fonts: undefined as Fonts | undefined,
  /** How far words may grow with the text size of the phone. 2 is what WCAG 1.4.4 asks for, 0 is no limit. With undefined every part keeps its own, 1.2 to 1.4. */
  grow: 2 as number | undefined,
  /** Worked out from `grow` and the phone. Not for you to set. */
  grown: 1,
  /** Hold every text on your colour to 4.5 to 1. For public services and anyone who has to prove it. */
  strict: false,
  /** How the main button is drawn. */
  button: 'solid' as 'solid' | 'soft' | 'line' | 'raised',
  /** What controls stand on: a grey ground, a thin line around them, or nothing at all. */
  look: 'filled' as 'filled' | 'outline' | 'plain',
  /** The thin lines of the outline look. Without it they are a shade of the text, by day and by night. */
  line: undefined as string | undefined,
  /** How thick those lines are. */
  lineWidth: 1.5,
  /** How much is left of such a line once it is switched off, and of the words in it. */
  faint: 0.6,
  /** What outlined controls stand on, for a page that has a colour. Without it nothing. */
  paper: undefined as string | undefined,
  /** The line around the field someone is in. Without it the colour of the text. */
  ring: undefined as string | undefined,
  /** What the page behind a layer goes dark with. How dark is up to the layer, unless the colour says it: `#00000066` is taken as it is. */
  shade: '#111113',
  /** The corner of sheets, dialogs and trays. Without it the one of your buttons and the gap around them. */
  corner: undefined as number | undefined,
  /** The words on buttons. On small ones they are a step smaller, or as large as `small` says. */
  buttonText: { size: 16, weight: '500' as Weight, small: undefined as number | undefined },
  /** The names above fields. With `edge` they start at the edge of the box and not over its words, and so does the line below. `line` is how high a line of them is, without it that goes with the size. */
  labelText: { size: 14, weight: '500' as Weight, edge: false, line: undefined as number | undefined },
  /** The line below a field: the hint, and what is wrong. */
  hintText: { size: 14, weight: '400' as Weight },
  /** The words of a row: beside a box, a circle or a switch, and the questions of an Accordion. */
  rowText: { size: 16, weight: '500' as Weight },
  /** The title of a dialog. */
  titleText: { size: 20, weight: '600' as Weight },
  /** How high things stand in regular room: buttons, small buttons, and fields. The same number twice, and a button lines up with the field beside it. */
  heights: { button: 48, small: 36, field: 52 },
  /** How large the area is that answers to a finger, at least, however small the thing looks. Nothing gets larger to the eye. Without it the device says so: 44 on iPhone, iPad and for a finger in a browser, 48 on Android, 60 on Vision Pro, 28 for a mouse. */
  target: undefined as number | undefined,
  /** The room left and right in buttons, in small ones and in fields, in regular room. Without a number it goes with the corners. */
  sides: { button: undefined as number | undefined, small: undefined as number | undefined, field: undefined as number | undefined },
  /** The language numbers, money and dates are written in, and the one plurals go by: 'de', 'en-GB', 'pt-BR'. Without it the one of the phone. The words in it are yours, see `words`. */
  locale: undefined as string | undefined,
  /** The words parts say by themselves, most of them only read out. The star is the name of the thing, `#` its place or how many. A word that goes with a number may have a form for each plural. What starts with a small letter also stands in the middle of a line. Where it begins one, the part makes that letter large. What you hand to a part itself counts more. */
  words: simple as ThemeWords,
  /** Which way everything runs. Without it the phone is asked, and in a browser the `dir` of the page. In a browser this turns all that stands in the ThemeProvider. On a phone it only tells the parts, so there turn the whole app with `I18nManager`. */
  dir: undefined as Dir | undefined,
  /** Line weight of every sign, in points on a 24 grid. */
  stroke: 2.1,
  /** How the lines of those signs end and turn. */
  ends: 'round' as 'sharp' | 'round' | 'pill',
};
export type Weight = '400' | '500' | '600' | '700';
export type Fonts = { 400?: string; 500?: string; 600?: string; 700?: string };
export type Theme = typeof defaultTheme;
export type Look = Theme['look'];

const Context = createContext<Theme>(defaultTheme);

/** Values that belong together. Say one of them, and the others stay as they are. */
const GROUPS = ['buttonText', 'labelText', 'hintText', 'rowText', 'titleText', 'heights', 'sides', 'words'] as const;
type Group = (typeof GROUPS)[number];
/** What you hand to a ThemeProvider: only what you want to change. */
export type ThemeValues = Partial<Omit<Theme, Group | 'grown'>> & { [K in Group]?: Partial<Theme[K]> } & { grown?: number };
/** Wrap your app once. Pass only the values you want to change. One inside another starts from the one around it, so an exception names one value. */
export function ThemeProvider({ theme, children }: { theme?: ThemeValues; children: React.ReactNode }) {
  const around = useContext(Context), now = { ...around, ...theme } as Theme;
  for (const k of GROUPS) (now as any)[k] = { ...around[k], ...theme?.[k] };
  // Say your colour and the text on it is worked out. Say `onAccent` too and yours wins. The same goes for `danger`.
  if (theme?.accent && !theme.onAccent) now.onAccent = onColor(theme.accent, now.strict);
  if (theme?.danger && !theme.onDanger) now.onDanger = onColor(theme.danger, now.strict);
  now.grown = useGrown(now.grow);
  now.locale = tagOf(now.locale);
  // A whole theme that is handed on has `dir` in it as well, but says nothing new with it.
  const says = !!theme && 'dir' in theme && !('grown' in theme && theme.dir === around.dir);
  // The same values again are the same theme, so nobody draws again for them.
  const kept = useRef(now), day = dayOf(now), first = useRef(true), [, again] = useState(0);
  if (!same(kept.current, now)) kept.current = now;
  // Colours that move are handed on in an effect, and that may come after the picture. Asked once more in here, React runs them all before it.
  useLayoutEffect(() => { if (first.current) first.current = false; else again((n) => n + 1); }, [day]);
  return <Context.Provider value={kept.current}><Turned dir={now.dir} says={says}>{children}</Turned></Context.Provider>;
}
const same = (a: any, b: any): boolean => Object.keys(a).length === Object.keys(b).length && Object.keys(b).every((k) => a[k] === b[k] || (!!a[k] && !!b[k] && typeof a[k] === 'object' && typeof b[k] === 'object' && same(a[k], b[k])));
/** What makes it day or night. */
const dayOf = (t: Theme) => t.surface + t.text + t.muted;
/**
 * Has day just turned into night? True for the one time it is drawn then. A change of kind or state turns softly,
 * but this one is there at once: whatever is late stands in the old colour on the new page.
 */
export function useDawn() {
  const day = dayOf(useContext(Context)), was = useRef(day), dawn = was.current !== day;
  useEffect(() => { was.current = day; }, [day]);
  return dawn;
}
/** Your theme. Hand in a look and this one component wears it, hand in a language and it writes in that one. */
export function useTheme(look?: Look, said?: string): Theme {
  const t = useContext(Context), locale = tagOf(said), own = (!!look && look !== t.look) || (!!locale && locale !== t.locale);
  return useMemo(() => (own ? { ...t, look: look || t.look, locale: locale || t.locale } : t), [t, own, look, locale]);
}

/** From version 14 on Android lets large words grow less than small ones. These are its own steps: how large 12, 14, 18 … become at each setting. */
const FROM = [12, 14, 18, 20, 24, 30, 100], SET = [1, 1.3, 1.5, 1.8, 2], INTO = [FROM, [15.6, 18.8, 21.6, 23.6, 26.4, 30, 100], [18, 22, 24, 26, 28, 30, 100], [21.6, 24.4, 27.6, 30.8, 32.8, 34.8, 100], [24, 26, 30, 34, 36, 38, 100]];
const between = (x: number, xs: number[], ys: number[]) => { const i = Math.max(1, xs.findIndex((v) => v >= x)); return ys[i - 1] + ((ys[i] - ys[i - 1]) * (x - xs[i - 1])) / (xs[i] - xs[i - 1]); };
/** How large somebody wants to read, for words of this size. Words in a browser never follow it, so a test there can play a phone: `window.textScale = 2`. */
export function textScale(size = 16): number {
  if (Platform.OS !== 'web') {
    const set = PixelRatio.getFontScale();
    return Platform.OS !== 'android' || Number(Platform.Version) < 34 || set <= 1 || set > 2 || size <= 12 ? set : size >= 100 ? 1 : between(set, SET, INTO.map((to) => between(size, FROM, to))) / size;
  }
  const said = Number((globalThis as any).textScale) || 1;
  textScale.played = said !== 1;
  return said;
}
textScale.played = false;
/** By how much words that `grow` really are larger. 1 as long as nobody asks. */
function useGrown(grow?: number) {
  const [scale, set] = useState(() => textScale()), asks = grow !== undefined;
  useEffect(() => {
    if (!asks) return;
    set(textScale());
    const hears = Dimensions.addEventListener('change', () => set(textScale()));
    return () => hears.remove();
  }, [asks]);
  return asks ? Math.max(1, grow ? Math.min(grow, scale) : scale) : 1;
}

/** Family and weight for some words. With a family for each weight the weight itself is normal, or it would be made bold twice. */
export function faceOf(t: Pick<Theme, 'font' | 'fonts'>, weight: TextStyle['fontWeight'] = '400'): { fontFamily: string | undefined; fontWeight: TextStyle['fontWeight'] } {
  const w = weight === 'bold' ? 700 : Number(weight) || 400, all = ([400, 500, 600, 700] as const).filter((x) => t.fonts?.[x]);
  if (!all.length) return { fontFamily: t.font, fontWeight: weight };
  // As far away in both directions, a browser takes the lighter one up to 500 and the heavier one from there.
  const best = all.reduce((a, b) => { const x = Math.abs(a - w), y = Math.abs(b - w); return y < x || (y === x && w > 500) ? b : a; });
  return { fontFamily: t.fonts![best], fontWeight: 'normal' };
}

// Android draws a shadow to the inside from version 10 on, and one to the outside from version 9 on. Before that such a line is an outline, which takes no room either.
const API = Platform.OS === 'android' ? Number(Platform.Version) : Infinity;
const outline = (color: string, width: number, outlineOffset: number): ViewStyle => ({ outlineWidth: width, outlineOffset, outlineColor: color, outlineStyle: 'solid' });
/** A line just inside the edge of something. It takes no room, so nothing in there moves. `more` are shadows around it. */
export const hem = (color: string, width: number, more?: string): ViewStyle => (API < 29 ? { ...outline(color, width, -width), ...(more ? { boxShadow: more } : {}) } : { boxShadow: `inset 0 0 0 ${width}px ${color}${more ? `, ${more}` : ''}` });
/** The thin ring just outside of something that floats, with its shadows. */
export const halo = (color: string, width: number, more: string): ViewStyle => (API < 28 ? outline(color, width, 0) : { boxShadow: `0 0 0 ${width}px ${color}, ${more}` });
/** How far apart two colours are for the eye, from 1 to 21. Words need 4.5, a line needs 3. */
export const apart = (a: string, b: string) => { const x = light(a) + 0.05, y = light(b) + 0.05; return Math.max(x, y) / Math.min(x, y); };
/** Your line, with as much of the text in it as it needs for three to one. */
const firm = (t: Theme) => {
  if (![t.line, t.text, t.surface].every((x) => /^#\w{6}$/.test(x ?? ''))) return t.line!;
  for (let k = 0; k < 1; k += 0.1) { const c = mix(t.text, t.line!, k); if (apart(c, t.surface) >= 3) return c; }
  return t.text;
};
/** The colour of a thin line: yours, or a shade of the text, so it shows by day and by night. Three to one where it has to be proved. */
export const lineColor = (t: Theme, shade = '29') => (t.line ? (t.strict ? firm(t) : t.line) : t.strict ? '#85858d' : `${t.text}${shade}`);
/** The same for the ring of a box or a circle nobody has ticked. There is nothing else to see of it, so your line gets stronger until it shows. */
export const markColor = (t: Theme, shade = '80') => (t.line ? firm(t) : lineColor(t, shade));
/** What a control stands on. */
export const ground = (t: Theme): ViewStyle => (t.look === 'filled' ? { backgroundColor: t.muted } : t.look === 'outline' ? { backgroundColor: t.paper ?? 'transparent', ...hem(lineColor(t), t.lineWidth) } : { backgroundColor: 'transparent', boxShadow: undefined });
/** What a card or a list stands on. */
export const card = (t: Theme): ViewStyle => (t.look === 'filled' ? { backgroundColor: t.surface } : ground(t));
/** The ground as a colour, for when it changes into yours. */
export const resting = (t: Theme) => (t.look === 'filled' ? t.muted : (t.look === 'outline' && t.paper) || `${t.accent}00`);

/** So much padding, or so much of a gap, in the measure of your theme. */
export const roomOf = (t: Theme, n: number) => Math.round(n * t.space);
/** The height of what you press or write in, as a number or by its name in `heights`. It follows at half the pace and never gets too low for a finger. About half of it is words, so with `grow` that half grows with them. */
export const tallOf = (t: Theme, of: High) => { const n = typeof of === 'string' ? t.heights[of] : of; return Math.round(Math.max(Math.min(n, 44), Math.round(n * (1 + (t.space - 1) / 2))) * (1 + (t.grown - 1) / 2)); };
type High = number | keyof Theme['heights'];
/** A word with all its forms, as it stands in the theme. An app that loads its charts later has made its theme before their words were there, so those are looked up where they are. */
export const wordIn = (t: Theme, key: keyof Theme['words']): Word => t.words[key] ?? defaultTheme.words[key] ?? '';
/** One of the `words` of your theme: `wordOf(t, 'moved', name, 3)`, or only a number, `wordOf(t, 'results', 3)`. A number is written in the language of the theme and picks the plural. */
export function wordOf(t: Theme, key: keyof Theme['words'], name: string | number = '', place: string | number = typeof name === 'number' ? name : ''): string {
  const n = typeof place === 'number' ? place : Number(typeof name === 'number' ? name : NaN), one = n === 1 && (key === 'results' ? t.words.result : key === 'seconds' ? t.words.second : undefined);
  // For one there is always `one`, or English words would say "1 results" on a phone in Japanese, which has no plural.
  const word = one || wordIn(t, key), form = typeof word === 'string' ? word : (n === 1 && word.one) || (word[pluralOf(t.locale, n)] ?? word.other);
  // Many languages write a day or a unit with a dot of its own, "25. Dez.". At the end of a sentence that one is enough.
  return form.replace(/([*#])(\.?)/g, (_, x, dot) => { const v = x === '*' ? name : place, said = typeof v === 'number' ? numberOf(t, v) : v; return said.endsWith('.') ? said : said + dot; });
}
/** Where a line begins: the same words with a large letter. */
export const upper = (t: Theme, x: string) => x.replace(/^\p{L}/u, (y) => y.toLocaleUpperCase(t.locale));
const CAPITALS = /^(de|lb)\b/, spoken = new Intl.NumberFormat().resolvedOptions().locale;
/** A name in the middle of a sentence: "Show password", "Clear search tools". What is written in capitals stays, "Show PIN", and in German things keep their large letter. */
export function inline(t: Theme, x: string): string {
  const rest = x.split(/\s/)[0].slice(1), low = rest.toLowerCase();
  return rest === low && low !== low.toUpperCase() && !CAPITALS.test(t.locale ?? spoken) ? x.slice(0, 1).toLowerCase() + x.slice(1) : x;
}

// ---- Numbers and dates in the language of the theme. Everything that is written goes through these, never through a toLocaleString or a "$" of its own.

const KEPT = new Map<string, unknown>();
/** To make a formatter takes longer than to write a hundred numbers with it, so each one is made once. */
function kept<T>(key: string, make: () => T): T { let x = KEPT.get(key) as T | undefined; if (x === undefined) KEPT.set(key, (x = make())); return x; }
/** The language as `Intl` wants to hear it. Phones and servers also write de_DE or de_DE.UTF-8, and there every formatter would throw. A name that is none counts as nothing said: then it is the language of the phone. */
const tagOf = (x?: string): string | undefined => (x ? kept(`${x}|tag`, () => { try { return Intl.getCanonicalLocales(x.split(/[.@]/)[0].replace(/_/g, '-'))[0] ?? ''; } catch { return ''; } }) || undefined : undefined);

export type Writing = {
  /** So many digits behind the point, or at least and at most so many. Without it as many as there are, up to three, one for a percent, and for money those of the currency. */
  digits?: number | readonly [least: number, most: number];
  /** The three letters of a currency. Its sign stands where the language wants it. */
  money?: string;
  /** The number counts in percent: 12.5 is 12.5%. */
  percent?: boolean;
  /** As short as it gets: 12.5K, 3,4 Mio. Without `digits` it has three of them. */
  short?: boolean;
  /** Above zero with a plus. */
  plus?: boolean;
  /** Without the marks between the thousands: a year, the number of a house. */
  flat?: boolean;
};
/** A number as people write it in the language of the theme: `numberOf(t, 1234.5, { money: 'EUR' })`. Its minus is a real one, and what comes out as zero has none. */
export function numberOf(t: Pick<Theme, 'locale'> & { words?: Theme['words'] }, v: number, how: Writing = {}): string {
  const { digits, money, percent, short, plus, flat } = how, size = short && Math.abs(v) >= 1000 ? Math.floor(Math.log10(Math.abs(v)) + 1e-9) : 0;
  let [least, most] = typeof digits === 'number' ? [digits, digits] : digits ?? (percent ? [0, 1] : []);
  if (short && !kept('short', () => new Intl.NumberFormat('en', { notation: 'compact' }).format(1e6) === '1M')) return shortened(t as Theme, v, how);
  if (size) {
    const unit = countsIn(t.locale, size), off = unit - 3 * Math.min(4, Math.floor(size / 3));
    if (!unit) return numberOf(t, v, { ...how, short: false, digits: 0 });
    if (least !== undefined && most !== undefined) [least, most] = [Math.max(0, least + off), Math.max(0, most + off)];
  }
  const as = kept(`${t.locale}|${least}|${most}|${money}|${percent}|${short}|${flat}`, () => new Intl.NumberFormat(tagOf(t.locale), {
    minimumFractionDigits: least, maximumFractionDigits: most, ...(flat ? { useGrouping: false } : {}),
    ...(money ? { style: 'currency', currency: money, currencyDisplay: 'narrowSymbol' } : percent ? { style: 'percent' } : {}),
    ...(short ? { notation: 'compact', ...(most === undefined ? { maximumSignificantDigits: 3 } : {}) } : {}),
  }));
  const say = (x: number) => as.format(percent ? x / 100 : x), bare = say(Math.abs(v));
  if (!(v < 0 || (plus && v > 0)) || bare === say(0)) return bare;
  // The language knows where its sign stands, and a plus stands there as well.
  return say(-Math.abs(v)).replace(/[-\u2212]/, v < 0 ? '−' : '+');
}
/** What a short number counts in, as a power of ten. In English that is thousands from 1,000 on, in Japanese ten thousands from 10,000 on, and in German nothing below a million: 12.480 has no shorter way there. `digits` are meant for steps of a thousand, so they move along, and a number is as exact in every language. */
const countsIn = (locale: string | undefined, size: number) => kept(`${locale}|${size}|in`, () => { const x = new Intl.NumberFormat(tagOf(locale), { notation: 'compact' }).format(10 ** size); return /\p{L}/u.test(x) ? size + 1 - x.replace(/\P{Nd}/gu, '').length : 0; });
const STEPS = ['thousand', 'million', 'billion', 'trillion'] as const;
/** The same without `notation: 'compact'`, which Hermes does not have on an iPhone. The words for it come from the theme. */
function shortened(t: Theme, v: number, { digits, ...how }: Writing): string {
  let x = Math.abs(v), k = 0;
  while (k < STEPS.length && x >= 999.5) { x /= 1000; k++; }
  const said = numberOf(t, Math.sign(v) * x, { ...how, short: false, digits: digits ?? [0, x < 9.995 ? 2 : x < 99.95 ? 1 : 0] });
  return k ? said.replace(/\p{Nd}(?=\P{Nd}*$)/u, (d) => wordOf(t, STEPS[k - 1], '', d)) : said;
}
/** A moment, in the parts you name: `dateOf(t, at, { day: 'numeric', month: 'short' })` is Mar 3, 3 Mar or 3. März. It may come as a number, as a Date or the way servers write it. What is no moment says nothing. */
export const dateOf = (t: Pick<Theme, 'locale'>, at: number | Date | string, how: Intl.DateTimeFormatOptions): string => { const d = new Date(at); return Number.isNaN(+d) ? '' : kept(`${t.locale}|${JSON.stringify(how)}`, () => new Intl.DateTimeFormat(tagOf(t.locale), how)).format(d); };

type Form = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';
/** Which plural a language takes for so many. A browser knows. Hermes has no `Intl.PluralRules`, so on a phone the rules for whole numbers stand here. */
function pluralOf(locale: string | undefined, n: number): Form {
  if (typeof Intl.PluralRules === 'function') return kept(`${locale}|plural`, () => new Intl.PluralRules(tagOf(locale))).select(n);
  const lang = kept(`${locale}|lang`, () => (locale ?? new Intl.NumberFormat().resolvedOptions().locale).split(/[-_]/)[0].toLowerCase()), is = (all: string) => all.split(' ').includes(lang);
  const a = n % 10, b = n % 100, teen = b > 10 && b < 20, few = a > 1 && a < 5 && !teen;
  if (is('fr pt hy')) return n < 2 ? 'one' : 'other';
  if (is('hi bn fa gu kn am zu pa si')) return n <= 1 ? 'one' : 'other';
  if (is('ja ko zh th vi id ms lo my km') || n % 1 !== 0) return 'other';
  if (is('ru uk be sr hr bs')) return a === 1 && !teen ? 'one' : few ? 'few' : is('ru uk be') ? 'many' : 'other';
  if (is('pl')) return n === 1 ? 'one' : few ? 'few' : 'many';
  if (is('cs sk')) return n === 1 ? 'one' : n > 1 && n < 5 ? 'few' : 'other';
  if (is('ro')) return n === 1 ? 'one' : !n || (b > 0 && b < 20) ? 'few' : 'other';
  if (is('lt')) return teen || !a ? 'other' : a === 1 ? 'one' : 'few';
  if (is('lv')) return teen || !a ? 'zero' : a === 1 ? 'one' : 'other';
  if (is('sl')) return b === 1 ? 'one' : b === 2 ? 'two' : b === 3 || b === 4 ? 'few' : 'other';
  if (is('ar')) return n < 3 ? (['zero', 'one', 'two'] as const)[n] : b > 2 && b < 11 ? 'few' : b > 10 ? 'many' : 'other';
  if (is('he iw')) return n === 1 ? 'one' : n === 2 ? 'two' : 'other';
  if (is('is mk')) return a === 1 && !teen ? 'one' : 'other';
  return n === 1 ? 'one' : 'other';
}
/** The room on both sides of the words on a button. Round ends eat into it, so there it is more. */
export const sideOf = (t: Theme, small?: boolean) => roomOf(t, small ? t.sides.small ?? Math.max(14, Math.min(17, t.radius * 0.6)) : t.sides.button ?? Math.max(20, Math.min(25, t.radius * 0.9)));
/** How dark the page behind a layer gets: as much as the layer says, or all of a colour that has its own strength. */
export const dimOf = (t: Theme, much: number) => (/^#(\w{4}|\w{8})$|^(rgb|hsl)a\(|\//.test(t.shade) ? 1 : much);
/** Size and weight for the words of a row. `line` is how high a line of them is at 16. */
export const rowType = (t: Theme, line: number) => ({ fontSize: t.rowText.size, lineHeight: line + t.rowText.size - 16, fontWeight: t.rowText.weight });
/** For a box or a circle that stands in the middle of its row, and not beside the first line. */
export const MIDDLE = { alignSelf: 'center', marginTop: 0 } as const;
/** How much higher a line of `n` gets once words `grow`. For a box that is made to measure around its words. Otherwise 0. */
export const gain = (t: Pick<Theme, 'grown'>, n: number) => Math.round(n * (t.grown - 1));
/**
 * Like StyleSheet.create, for styles that hold room: `r` for padding and gaps, `h` for the height of what you press, `g` for what a line gains when words grow, `big` when they do at all: then a row may have to wrap.
 * Call what comes back with your theme. Every amount of room is worked out once and kept.
 */
export function roomy<T extends Record<string, ViewStyle | TextStyle | ImageStyle>>(make: (r: (n: number) => number, h: (n: High) => number, g: (n: number) => number, big: boolean) => T) {
  const kept = new Map<string, T>();
  return (t: Theme): T => {
    const key = `${t.space}/${t.grown}/${Object.values(t.heights)}`, known = kept.get(key);
    if (known) return known;
    const made = StyleSheet.create(make((n) => roomOf(t, n), (n) => tallOf(t, n), (n) => gain(t, n), t.grown > 1)) as T;
    kept.set(key, made);
    return made;
  };
}

/** What a row to choose from is called. A browser knows more kinds than a phone, and Android ends the app at one it has never heard of. */
export const kindOf = (x: 'option' | 'menuitemradio' | 'menuitemcheckbox') => (Platform.OS === 'web' ? x : { option: 'button', menuitemradio: 'radio', menuitemcheckbox: 'checkbox' }[x]) as AccessibilityRole;

export { setHaptics, tick } from './haptics';
export { targetOf } from './reach';

/**
 * How fast the finger was when it let go: `mark` every place it comes to, then ask `of` with what the gesture says.
 * A browser hands over the moves in bunches, and a pull that slows down at its end can come out pointing the other
 * way. So there it is counted from the last 80 ms. Held still before letting go is no throw, on any device.
 */
export function useSpeed() {
  const way = useSharedValue<number[]>([]); // time and place, time and place
  return useMemo(() => ({
    mark: (at: number, first?: boolean) => {
      'worklet';
      const now = Date.now(), old = first || Platform.OS !== 'web' ? [] : way.value;
      let k = 0;
      while (k < old.length && now - old[k] > 80) k += 2;
      way.value = [...old.slice(k), now, at];
    },
    of: (told: number) => {
      'worklet';
      const w = way.value, now = Date.now(), n = w.length;
      if (!n || now - w[n - 2] > 90) return 0;
      if (Platform.OS !== 'web') return told;
      let k = 0;
      while (k < n - 2 && now - w[k] > 80) k += 2;
      return now - w[k] > 8 ? ((w[n - 1] - w[k + 1]) / (now - w[k])) * 1000 : 0;
    },
  }), [way]);
}

/** Arrow keys and Escape for React Native Web. Native platforms ignore it. With `way` the arrows to the side go the way things run. */
export function webKeys(map: Record<string, () => void>, focusable = true, way: Way = 1): object {
  if (Platform.OS !== 'web') return {};
  return {
    ...(focusable ? { tabIndex: 0 } : {}),
    onKeyDown: (e: any) => {
      const run = map[keyOf(way, e.key ?? e.nativeEvent?.key)];
      if (run) {
        e.preventDefault?.();
        run();
      }
    },
  };
}

// Was the last thing used a key? Only then does a focus ring help.
let keys = false;
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.addEventListener('keydown', () => (keys = true), true);
  document.addEventListener('pointerdown', () => (keys = false), true);
}

type PressProps = Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; /** Its area grows to the `target` of the theme, on each side to the middle between it and its neighbour. A number says no further than that on this side. */ reach?: boolean | Reach; radius?: number; /** Colour laid over it under a mouse, and about twice as much of it under a finger. */ veil?: string; /** What only a finger lays over it, for a part that answers a mouse in its own way. */ touch?: string; inset?: boolean; /** How far it gives under a finger. */ give?: number; /** Its ground and its ring change softly when `style` says another one. */ soft?: boolean; children?: React.ReactNode };

/** The same for a browser, which knows no hitSlop. */
const skirt = (s: NonNullable<PressableProps['hitSlop']>): ViewStyle => (typeof s === 'number' ? { position: 'absolute', left: -s, right: -s, top: -s, bottom: -s } : { position: 'absolute', left: -(s?.left ?? 0), right: -(s?.right ?? 0), top: -(s?.top ?? 0), bottom: -(s?.bottom ?? 0) });

/** What a finger reaches at the start is the right side when things run from right to left. */
const slopOf = (way: Way, x: PressableProps['hitSlop']) => (way > 0 || !x || typeof x === 'number' || x.left === x.right ? x : { ...x, left: x.right, right: x.left });

/**
 * Is this the press before once more? A double tap can come twice in one moment. No finger is back within 20 ms, so nothing that was meant is lost.
 * Where a second press never makes sense, give it longer.
 * It goes by the time the finger was there, not by now: on a busy phone presses wait in line and then come all at once.
 */
export function useTwice(within = 20) {
  const last = useRef(NaN);
  return (e?: any) => {
    const at = e?.nativeEvent?.timestamp ?? e?.timeStamp ?? NaN, twice = Math.abs(at - last.current) < within;
    last.current = at;
    return twice;
  };
}

/** Keeps what was there for one more moment, so the old one can leave while the new one comes. With `at once` nothing of the old one stays. */
export function useBefore<T>(now: T, atOnce = false) {
  const [pair, set] = useState<{ now: T; old: T | null; n: number }>({ now, old: null, n: 0 });
  if (atOnce ? pair.now !== now || pair.old !== null : pair.now !== now) set(atOnce ? { now, old: null, n: 0 } : { now, old: pair.now, n: pair.n + 1 });
  return pair;
}
const TURN = { duration: 200, reduceMotion: ReduceMotion.Never };
/** What was there lies on top of what is there now, and fades. With `on` it is what fades in. */
export function Fading({ children, style, on }: { children?: React.ReactNode; style?: StyleProp<AnimatedStyle<ViewStyle>>; on?: boolean }) {
  const seen = useSharedValue(on ? 0 : 1);
  useEffect(() => { seen.value = withTiming(on ? 1 : 0, TURN); }, [seen, on]);
  const look = useAnimatedStyle(() => ({ opacity: seen.value }));
  return <Animated.View aria-hidden style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }, style, look]}>{children}</Animated.View>;
}
/**
 * A ground that turns from one colour into the next, and a ring that fades into the other one. Give the box `rest` and
 * `dye`, and put `rings` into it first. `round` are its corners.
 */
export function useDye(face: ViewStyle, round?: StyleProp<AnimatedStyle<ViewStyle>>) {
  const { boxShadow, backgroundColor, ...rest } = face, say = String(backgroundColor ?? 'transparent'), dawn = useDawn();
  // Into nothing it fades in its own colour. Transparent alone is a black one, that would be a shadow on the way.
  const full = useRef('');
  if (say !== 'transparent') full.current = say;
  const to = say === 'transparent' ? `${/^#\w{6}/.exec(full.current)?.[0] ?? '#ffffff'}00` : say, ring = useBefore(boxShadow, dawn);
  const dye = useAnimatedStyle(() => ({ backgroundColor: dawn ? to : withTiming(to, TURN) }), [to, dawn]);
  const rings = ring.n > 0 && (
    <>
      {!!ring.old && <Fading key={-ring.n} style={[round, { boxShadow: ring.old }]} />}
      {!!ring.now && <Fading key={ring.n} on style={[round, { boxShadow: ring.now }]} />}
    </>
  );
  return { rest: ring.n ? rest : { ...rest, boxShadow }, dye, rings };
}
/** How much there is of a colour, from nothing to 1. Nothing as well where it cannot be read. */
const dose = (color: string) => { const hex = /^#\w{6}(\w\w)?$/.exec(color), rgba = /^rgba\(.*,\s*([\d.]+)\)$/.exec(color); return hex ? (hex[1] ? parseInt(hex[1], 16) / 255 : 1) : rgba ? Number(rgba[1]) : 0; };
/** The same colour with that much of it. */
const dosed = (color: string, much: number) => (!dose(color) ? color : color[0] === '#' ? color.slice(0, 7) + Math.round(much * 255).toString(16).padStart(2, '0') : color.replace(/[\d.]+\)$/, `${Number(much.toFixed(3))})`));
/** More of a see-through colour, twice as much of a quiet one, and which share of that the first one is. */
function twofold(color: string): [string, number] {
  const much = dose(color), more = Math.min(1, much * 2, much + 0.08);
  return much ? [dosed(color, more), much / more] : [color, 1];
}
// Only light, so it stays when motion is turned off.
const COME = { duration: 90, reduceMotion: ReduceMotion.Never }, GO = { duration: 260, reduceMotion: ReduceMotion.Never };
// A finger that starts to scroll lies on a row as well. A list waits this long before it says that it is a press. A browser has waited for half of it by itself.
const WAIT = Platform.OS === 'web' ? 50 : 100;
const Moving = Animated.createAnimatedComponent(Pressable);
/** A Pressable on such a ground. */
const Soft = forwardRef<any, PressableProps>(function Soft({ style, children, ...rest }, ref) {
  const flat = StyleSheet.flatten(style as StyleProp<ViewStyle>) ?? {}, soft = useDye(flat, { borderRadius: flat.borderRadius });
  return <Moving ref={ref} {...rest} style={[soft.rest, soft.dye]}>{soft.rings}{children as React.ReactNode}</Moving>;
});

/** Every button in the collection. Gives under a finger and takes on some of the ink, answers a mouse with half as much, shows a ring for keys. */
export const Press = forwardRef<any, PressProps>(function Press({ style, radius = 0, veil, touch, inset, give = 0, soft, children, disabled, onHoverIn, onHoverOut, onFocus, onBlur, onPressIn, onPressOut, onPress, hitSlop: own, reach, ...rest }, ref) {
  const t = useTheme(), way = useWay(), el = useRef<any>(null), hitSlop = useReach(el, targetOf(t), reach, way) ?? slopOf(way, own);
  const hold = useCallback((x: any) => { el.current = x; if (typeof ref === 'function') return ref(x); if (ref) ref.current = x; }, [ref]);
  const [ring, setRing] = useState(false);
  const over = useSharedValue(0);
  const down = useSharedValue(0);
  const held = useSharedValue(0), last = useRef({ at: 0, wait: 0, seen: false });
  useEffect(() => {
    if (!disabled) return;
    over.value = withTiming(0, { duration: 120 });
    held.value = withTiming(0, GO);
  }, [disabled, over, held]);
  // In the colour of the words, so it can be seen by day and by night.
  const [ink, share] = touch ? [touch, 0] : twofold(veil ?? `${t.text}09`);
  const wash = useAnimatedStyle(() => ({ opacity: Math.max(over.value * share, held.value) }), [share]);
  const lay = (e: any) => {
    const kind = e?.nativeEvent?.type, wait = kind === 'mousedown' || kind === 'keydown' ? 0 : WAIT;
    last.current = { at: Date.now(), wait, seen: false };
    held.value = withDelay(wait, withTiming(1, COME), ReduceMotion.Never);
  };
  const lift = () => {
    const { at, wait, seen } = last.current;
    if (!seen) held.value = Date.now() - at < wait ? 0 : withTiming(0, GO);
  };
  // It was over before there was anything to see. Then it comes now, for a moment.
  const tap = () => {
    const { at, wait } = last.current;
    if (Date.now() - at > wait + COME.duration) return;
    last.current.seen = true;
    held.value = withSequence(ReduceMotion.Never, withTiming(1, { ...COME, duration: 60 }), withTiming(0, GO));
  };
  const body = useAnimatedStyle(() => ({ transform: [{ scale: 1 - down.value * give }] }));
  // A browser takes the focus off a button that is switched off, and the next Tab starts at the top of the page. So one the keys are on only says it is off, until they go on.
  const stay = Platform.OS === 'web' && !!disabled && ring;
  const Body = soft ? Soft : Pressable;
  const face = (
      <Body
        ref={hold}
        disabled={disabled && !stay}
        onHoverIn={(e) => { over.value = withTiming(1, { duration: 120 }); onHoverIn?.(e); }}
        onHoverOut={(e) => { over.value = withTiming(0, { duration: 180 }); onHoverOut?.(e); }}
        onFocus={(e) => { setRing(keys); onFocus?.(e); }}
        onBlur={(e) => { setRing(false); onBlur?.(e); }}
        onPressIn={(e) => { down.value = withTiming(1, { duration: 90 }); lay(e); onPressIn?.(e); }}
        onPressOut={(e) => { down.value = withTiming(0, { duration: 220 }); lift(); onPressOut?.(e); }}
        onPress={onPress && !stay ? (e) => { tap(); onPress(e); } : undefined}
        hitSlop={hitSlop}
        {...rest}
        {...(stay ? { onLongPress: undefined, 'aria-disabled': true } : {})}
        style={[{ borderRadius: radius, outlineStyle: 'solid', outlineColor: t.focus, outlineOffset: inset ? -3 : 2, outlineWidth: ring ? 2 : 0 }, style]}
      >
        {/* On the web a small button would be as small to a thumb as it looks. This makes it reach as far as on a phone. */}
        {Platform.OS === 'web' && !!hitSlop && <View aria-hidden style={skirt(hitSlop)} />}
        {children}
        <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: ink, pointerEvents: 'none' }, wash]} />
      </Body>
  );
  return give ? <Animated.View style={body}>{face}</Animated.View> : face;
});

/** Light from 0 to 1, as the eye sees it. Used to pick readable colours. */
export function light(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * How well text can be seen on a colour, 0 to about 106. It follows the eye (APCA 0.1.9):
 * light on a mid blue reads better than the older 4.5 to 1 sum says, dark on orange worse.
 */
export function seen(text: string, ground: string) {
  const y = (hex: string) => {
    const v = [1, 3, 5].reduce((sum, i, n) => sum + (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.4 * [0.2126729, 0.7151522, 0.072175][n], 0);
    return v < 0.022 ? v + (0.022 - v) ** 1.414 : v;
  };
  const a = y(text), b = y(ground);
  const c = b > a ? (b ** 0.56 - a ** 0.57) * 1.14 : (a ** 0.62 - b ** 0.65) * 1.14;
  return c < 0.1 ? 0 : (c - 0.027) * 100;
}

/** The text for a coloured ground. Light as long as it can be seen well, dark from there on. Strict keeps 4.5 to 1. */
export const onColor = (ground: string, strict = false) => (strict ? (1.05 / (light(ground) + 0.05) >= 4.5 ? '#ffffff' : '#000000') : seen('#ffffff', ground) >= 45 ? '#ffffff' : '#1b1b1d');

/** How thick a sign is drawn. White lines on a bright colour look thinner than they are, so they get a touch more. */
export const lineOf = (t: Theme, color?: string) => t.stroke + (color === t.onAccent && color === '#ffffff' && seen(color, t.accent) < 55 ? 0.15 : 0);

/**
 * The same thickness for the eye at every size. A line that shrinks with its sign ends up as a hair:
 * at 14 points it would be 1.3 pixels, at 28 points 2.7. Here it goes from 1.8 to 2.2, as strong as
 * the words beside it. Signs made of two
 * or three plain lines, a cross, a plus, an arrow head, have less ink, so they get an eighth more. Three dots are nothing but ends of a line, so they are drawn twice as thick.
 */
export function penOf(t: Theme, size: number, d = '', color?: string, grid = 24) {
  const few = /^(M[-\d.\s,]+[hv]-?0?\.0?1\s*)+$/.test(d) ? 1.75 : (d.match(/-?\d*\.?\d+/g)?.length ?? 99) < 10 ? 1.12 : 1;
  // The fine setting stops here: below that a sign looks weaker than the words next to it.
  return ((Math.max(1.58, lineOf(t, color) * 0.95 * (size / 22) ** 0.3 * few) / size) * grid);
}

/** A lighter version of a colour. Solid, so it looks the same on every ground. */
export function lighter(color: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const much = 0.13 + (0.4 * (Math.max(r, g, b) - Math.min(r, g, b))) / 255;
  return `#${[r, g, b].map((v) => Math.round(255 + (v - 255) * much).toString(16).padStart(2, '0')).join('')}`;
}

/** Some of a colour in another one. Solid. */
export function mix(color: string, into: string, much: number) {
  const at = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(at(into, i) + (at(color, i) - at(into, i)) * much).toString(16).padStart(2, '0')).join('')}`;
}

/** What lies over a loud button under a mouse or a finger: light, or some ink on a colour that is nearly white itself. Only `solid` has one, the others take the ink of the page. */
export const loudVeil = (t: Theme, danger?: boolean) => { const [ground, ink] = danger ? [t.danger, t.onDanger] : [t.accent, t.onAccent]; return t.button !== 'solid' ? undefined : light(ground) > 0.8 ? `${ink}0f` : 'rgba(255,255,255,0.12)'; };
/** The words on a button. The weight comes from `buttonLook` where there is one. */
export const buttonType = (t: Theme, small?: boolean, weight: Weight = t.buttonText.weight) => ({ fontSize: small ? t.buttonText.small ?? t.buttonText.size - 1 : t.buttonText.size, fontWeight: weight });

type Kind = 'main' | 'quiet' | 'line' | 'plain' | 'danger';
/**
 * A button that is switched off has no colour at all. So the moment it can be used, the colour says it.
 * One with a line around it has no ground that could turn grey: there the line and the words fade, or it would look like one you can press. `left` is how much of the words.
 */
export function asleep(t: Theme, kind: Kind = 'main'): { ink: string; face: ViewStyle; left: number } {
  const line = kind === 'line' || (kind === 'quiet' ? t.look === 'outline' : kind !== 'plain' && t.button === 'line'), own = lineColor(t);
  return { ink: t.quiet, left: line ? t.faint : 1, face: line ? ground({ ...t, look: 'outline', strict: false, line: dosed(own, dose(own) * t.faint) }) : kind === 'plain' ? { backgroundColor: 'transparent' } : kind === 'quiet' ? ground(t) : { backgroundColor: t.muted } };
}
/**
 * A button that is not loud, in your colour or in the one of danger: the words, a shade of it as the line, a wash of it as the ground.
 * A colour that is a little too light for words takes on some of the text until it can be read, so red stays red. One that nobody can read, like yellow on white, stays out of them.
 * With `strong` the line is the colour itself.
 */
export function toned(t: Theme, tone: 'accent' | 'danger', kind: Kind, strong?: boolean): { ink: string; face: ViewStyle } {
  const color = t[tone], look = kind === 'line' ? 'outline' : kind === 'plain' ? 'plain' : t.look, wash = mix(color, t.surface, 0.12), page = (look === 'outline' && t.paper) || t.surface;
  const reads = apart(color, page) >= 3;
  let ink = reads ? color : t.text;
  if (reads) for (let k = 0.05; k < 1 && apart(ink, look === 'filled' ? wash : page) < 4.5; k += 0.05) ink = mix(t.text, color, k);
  return { ink, face: look === 'filled' ? { backgroundColor: wash } : ground({ ...t, look, line: strong || t.strict || !reads ? color : `${color}59` }) };
}

/** The face and the ink of the main button, for the style the theme asks for. */
export function buttonLook(t: Theme): { ink: string; face: ViewStyle; weight: Weight } {
  const weight = t.buttonText.weight, paper = t.button === 'line' && t.paper ? t.paper : t.surface;
  // The soft face is your colour made lighter, not a grey wash: the stronger the colour, the more of it stays.
  // At night there is nothing lighter to go to, so the surface takes on some of your colour instead.
  const night = light(t.surface) < 0.2;
  const soft = night ? mix(t.accent, t.surface, 0.22) : lighter(t.accent), under = t.button === 'soft' ? soft : paper;
  // A pale accent can fill a button, but nobody can read it as text.
  const ink = apart(t.accent, under) >= 4.5 ? t.accent : t.text;
  if (t.button === 'soft') return { ink, weight, face: { backgroundColor: soft } };
  if (t.button === 'line') return { ink, weight, face: { backgroundColor: t.paper ?? 'transparent', ...hem(ink, t.lineWidth) } };
  if (t.button === 'raised') return { ink, weight, face: { backgroundColor: t.surface, ...halo(`${t.text}14`, 1, `0 2px 5px rgba(0,0,0,0.12), inset 0 -2px 0 ${t.text}08`) } };
  // Light letters on a middling colour look thinner than they are. A little weight gives it back.
  return { ink: t.onAccent, weight: weight === '500' && seen(t.onAccent, t.accent) < 65 ? '600' : weight, face: { backgroundColor: t.accent } };
}
