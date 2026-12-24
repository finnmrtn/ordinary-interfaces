import React, { createContext, forwardRef, useContext, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

export const defaultTheme = {
  accent: '#232322',
  onAccent: '#ffffff',
  surface: '#ffffff',
  muted: '#e9e9ec',
  text: '#232322',
  quiet: '#6b6b72',
  danger: '#e5173a',
  onDanger: '#ffffff',
  good: '#00853f',
  star: '#ffb800',
  /** For icons, labels and pictures. Always with `text` on top, never as text. */
  pop: { sky: '#8bdcff', pink: '#ffb3d6', sun: '#ffd043', mint: '#7fe8ad', grape: '#cdb8ff', coral: '#ffa98a' },
  /** The ring around what the keyboard is on. */
  focus: '#0a7cff',
  radius: 18,
  /** For things that follow or change in place. Calm. */
  spring: { duration: 420, dampingRatio: 0.86 },
  /** For things that land after you let go. Livelier. */
  bounce: { duration: 520, dampingRatio: 0.58 },
  font: undefined as string | undefined,
  /** How the main button is drawn. */
  button: 'solid' as 'solid' | 'soft' | 'line' | 'raised',
  /** Line weight of every sign, in points on a 24 grid. */
  stroke: 1.75,
  /** How the lines of those signs end and turn. */
  ends: 'round' as 'sharp' | 'round' | 'pill',
};
export type Theme = typeof defaultTheme;

const Context = createContext<Theme>(defaultTheme);

/** Wrap your app once. Pass only the values you want to change. */
export function ThemeProvider({ theme, children }: { theme?: Partial<Theme>; children: React.ReactNode }) {
  return <Context.Provider value={{ ...defaultTheme, ...theme }}>{children}</Context.Provider>;
}
export const useTheme = () => useContext(Context);

export { setHaptics, tick } from './haptics';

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

/** Every button in the collection. Gives under a finger, answers a mouse, shows a ring for keys. */
export const Press = forwardRef<any, PressProps>(function Press({ style, radius = 0, veil = 'rgba(0,0,0,0.05)', inset, give = 0, children, disabled, onHoverIn, onHoverOut, onFocus, onBlur, onPressIn, onPressOut, ...rest }, ref) {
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
        {...rest}
        style={[{ borderRadius: radius, outlineStyle: 'solid', outlineColor: t.focus, outlineOffset: inset ? -3 : 2, outlineWidth: ring ? 2 : 0 }, style]}
      >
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

/** The face and the ink of the main button, for the style the theme asks for. */
export function buttonLook(t: Theme): { ink: string; face: ViewStyle } {
  // A pale accent can fill a button, but nobody can read it as text.
  const ink = 1.05 / (light(t.accent) + 0.05) >= 4.5 ? t.accent : t.text;
  if (t.button === 'soft') return { ink, face: { backgroundColor: `${t.accent}1f` } };
  if (t.button === 'line') return { ink, face: { backgroundColor: 'transparent', boxShadow: `inset 0 0 0 1.5px ${ink}` } };
  if (t.button === 'raised') return { ink, face: { backgroundColor: t.surface, boxShadow: '0 0 0 1px rgba(0,0,0,0.08), 0 2px 5px rgba(0,0,0,0.12), inset 0 -2px 0 rgba(0,0,0,0.05)' } };
  return { ink: t.onAccent, face: { backgroundColor: t.accent } };
}

type ButtonProps = { label: string; onPress: () => void; disabled?: boolean; quiet?: boolean };
/** The plain one. Everything special has its own component. */
export function Button({ label, onPress, disabled, quiet }: ButtonProps) {
  const t = useTheme();
  const { ink, face } = quiet ? { ink: t.text, face: { backgroundColor: t.muted } } : buttonLook(t);
  return (
    <Press give={0.03} radius={t.radius} veil={quiet || t.button !== 'solid' ? undefined : 'rgba(255,255,255,0.12)'} accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[{ minHeight: 48, paddingHorizontal: 20, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.45 : 1 }, face]}>
      <Text maxFontSizeMultiplier={1.4} style={{ color: ink, fontSize: 16, fontWeight: '500', textAlign: 'center', fontFamily: t.font }}>{label}</Text>
    </Press>
  );
}
