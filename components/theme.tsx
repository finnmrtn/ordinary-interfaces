import React, { createContext, forwardRef, useContext, useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View, type ImageStyle, type PressableProps, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

export const defaultTheme = {
  accent: '#232322',
  onAccent: '#ffffff',
  surface: '#ffffff',
  muted: '#e9e9ec',
  text: '#232322',
  quiet: '#66666d',
  danger: '#d91436',
  onDanger: '#ffffff',
  /** For signs and bars. Words take `goodText`, the same green made deep enough to read. */
  good: '#00c978',
  goodText: '#007547',
  star: '#ffb800',
  /** For icons, labels and pictures. Always with `text` on top, never as text. */
  pop: { sky: '#8bdcff', pink: '#ffb3d6', sun: '#ffd043', mint: '#7fe8ad', grape: '#cdb8ff', coral: '#ffa98a' },
  /** The ring around what the keyboard is on. */
  focus: '#0a7cff',
  radius: 18,
  /** Room inside things and between them. 1 is regular, 0.75 is tight, 1.25 is airy. */
  space: 1,
  /** For things that follow or change in place. Calm. */
  spring: { duration: 420, dampingRatio: 0.86 },
  /** For things that land after you let go. Livelier. */
  bounce: { duration: 520, dampingRatio: 0.58 },
  font: undefined as string | undefined,
  /** Hold every text on your colour to 4.5 to 1. For public services and anyone who has to prove it. */
  strict: false,
  /** How the main button is drawn. */
  button: 'solid' as 'solid' | 'soft' | 'line' | 'raised',
  /** What controls stand on: a grey ground, a thin line around them, or nothing at all. */
  look: 'filled' as 'filled' | 'outline' | 'plain',
  /** Line weight of every sign, in points on a 24 grid. */
  stroke: 2.1,
  /** How the lines of those signs end and turn. */
  ends: 'round' as 'sharp' | 'round' | 'pill',
};
export type Theme = typeof defaultTheme;
export type Look = Theme['look'];

const Context = createContext<Theme>(defaultTheme);

/** Wrap your app once. Pass only the values you want to change. */
export function ThemeProvider({ theme, children }: { theme?: Partial<Theme>; children: React.ReactNode }) {
  // Say your colour and the text on it is worked out. Say `onAccent` too and yours wins.
  const on = theme?.accent && !theme.onAccent ? { onAccent: onColor(theme.accent, theme.strict) } : undefined;
  return <Context.Provider value={{ ...defaultTheme, ...theme, ...on }}>{children}</Context.Provider>;
}
/** Your theme. Hand in a look and this one component wears it. */
export function useTheme(look?: Look): Theme {
  const t = useContext(Context);
  return look && look !== t.look ? { ...t, look } : t;
}

/** The thin line of the outline look, a shade of the text, so it shows by day and by night. Three to one where it has to be proved. */
const edge = (t: Theme) => `inset 0 0 0 1.5px ${t.strict ? '#85858d' : `${t.text}29`}`;
/** What a control stands on. */
export const ground = (t: Theme): ViewStyle => (t.look === 'filled' ? { backgroundColor: t.muted } : { backgroundColor: 'transparent', boxShadow: t.look === 'outline' ? edge(t) : undefined });
/** What a card or a list stands on. */
export const card = (t: Theme): ViewStyle => (t.look === 'filled' ? { backgroundColor: t.surface } : ground(t));
/** The ground as a colour, for when it changes into yours. */
export const resting = (t: Theme) => (t.look === 'filled' ? t.muted : `${t.accent}00`);

/** So much padding, or so much of a gap, in the measure of your theme. */
export const roomOf = (t: Theme, n: number) => Math.round(n * t.space);
/** The height of what you press or write in. It follows at half the pace and never gets too low for a finger. */
export const tallOf = (t: Theme, n: number) => Math.max(Math.min(n, 44), Math.round(n * (1 + (t.space - 1) / 2)));
/**
 * Like StyleSheet.create, for styles that hold room: `r` for padding and gaps, `h` for the height of what you press.
 * Call what comes back with your theme. Every amount of room is worked out once and kept.
 */
export function roomy<T extends Record<string, ViewStyle | TextStyle | ImageStyle>>(make: (r: (n: number) => number, h: (n: number) => number) => T) {
  const kept = new Map<number, T>();
  return (t: Theme): T => {
    const known = kept.get(t.space);
    if (known) return known;
    const made = StyleSheet.create(make((n) => roomOf(t, n), (n) => tallOf(t, n))) as T;
    kept.set(t.space, made);
    return made;
  };
}

export { setHaptics, tick } from './haptics';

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

/** Arrow keys and Escape for React Native Web. Native platforms ignore it. */
export function webKeys(map: Record<string, () => void>, focusable = true): object {
  if (Platform.OS !== 'web') return {};
  return {
    ...(focusable ? { tabIndex: 0 } : {}),
    onKeyDown: (e: any) => {
      const run = map[e.key ?? e.nativeEvent?.key];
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

type PressProps = Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; radius?: number; /** Colour laid over it under a mouse. */ veil?: string; inset?: boolean; /** How far it gives under a finger. */ give?: number; children?: React.ReactNode };

const reach = (s: NonNullable<PressableProps['hitSlop']>): ViewStyle => (typeof s === 'number' ? { position: 'absolute', left: -s, right: -s, top: -s, bottom: -s } : { position: 'absolute', left: -(s?.left ?? 0), right: -(s?.right ?? 0), top: -(s?.top ?? 0), bottom: -(s?.bottom ?? 0) });

/** Every button in the collection. Gives under a finger, answers a mouse, shows a ring for keys. */
export const Press = forwardRef<any, PressProps>(function Press({ style, radius = 0, veil = 'rgba(0,0,0,0.03)', inset, give = 0, children, disabled, onHoverIn, onHoverOut, onFocus, onBlur, onPressIn, onPressOut, hitSlop, ...rest }, ref) {
  const t = useTheme();
  const [ring, setRing] = useState(false);
  const over = useSharedValue(0);
  const down = useSharedValue(0);
  useEffect(() => {
    if (disabled) over.value = withTiming(0, { duration: 120 });
  }, [disabled, over]);
  const wash = useAnimatedStyle(() => ({ opacity: over.value }));
  const body = useAnimatedStyle(() => ({ transform: [{ scale: 1 - down.value * give }] }));
  const face = (
      <Pressable
        ref={ref}
        disabled={disabled}
        onHoverIn={(e) => { over.value = withTiming(1, { duration: 120 }); onHoverIn?.(e); }}
        onHoverOut={(e) => { over.value = withTiming(0, { duration: 180 }); onHoverOut?.(e); }}
        onFocus={(e) => { setRing(keys); onFocus?.(e); }}
        onBlur={(e) => { setRing(false); onBlur?.(e); }}
        onPressIn={(e) => { down.value = withTiming(1, { duration: 90 }); onPressIn?.(e); }}
        onPressOut={(e) => { down.value = withTiming(0, { duration: 220 }); onPressOut?.(e); }}
        hitSlop={hitSlop}
        {...rest}
        style={[{ borderRadius: radius, outlineStyle: 'solid', outlineColor: t.focus, outlineOffset: inset ? -3 : 2, outlineWidth: ring ? 2 : 0 }, style]}
      >
        {/* On the web a small button would be as small to a thumb as it looks. This makes it reach as far as on a phone. */}
        {Platform.OS === 'web' && !!hitSlop && <View aria-hidden style={reach(hitSlop)} />}
        {children}
        <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: veil, pointerEvents: 'none' }, wash]} />
      </Pressable>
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

/** The face and the ink of the main button, for the style the theme asks for. */
export function buttonLook(t: Theme): { ink: string; face: ViewStyle; weight: '500' | '600' } {
  const weight = '500';
  // The soft face is your colour made lighter, not a grey wash: the stronger the colour, the more of it stays.
  // At night there is nothing lighter to go to, so the surface takes on some of your colour instead.
  const night = light(t.surface) < 0.2;
  const soft = night ? mix(t.accent, t.surface, 0.22) : lighter(t.accent), under = light(t.button === 'soft' ? soft : t.surface), own = light(t.accent);
  // A pale accent can fill a button, but nobody can read it as text.
  const ink = (Math.max(under, own) + 0.05) / (Math.min(under, own) + 0.05) >= 4.5 ? t.accent : t.text;
  if (t.button === 'soft') return { ink, weight, face: { backgroundColor: soft } };
  if (t.button === 'line') return { ink, weight, face: { backgroundColor: 'transparent', boxShadow: `inset 0 0 0 1.5px ${ink}` } };
  if (t.button === 'raised') return { ink, weight, face: { backgroundColor: t.surface, boxShadow: `0 0 0 1px ${t.text}14, 0 2px 5px rgba(0,0,0,0.12), inset 0 -2px 0 ${t.text}08` } };
  // Light letters on a middling colour look thinner than they are. A little weight gives it back.
  return { ink: t.onAccent, weight: seen(t.onAccent, t.accent) < 65 ? '600' : weight, face: { backgroundColor: t.accent } };
}
