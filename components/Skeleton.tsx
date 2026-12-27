import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type TextStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { cubicBezier, useReducedMotion } from './calm';
import type { Fit } from './fit';
import { useSeen } from './glance';
import { useTheme } from './theme';

type GroupProps = Fit & { on: boolean; children: React.ReactNode; /** Read out while it loads. */ label: string; /** Of the bones. Without it a shade of your text. */ color?: string; /** Fast answers never show a skeleton. */ wait?: number };
type BoneProps = { children: React.ReactNode; /** Corners. Text gets a pill by itself. */ radius?: number; /** For pictures and controls: fill the whole child. */ block?: boolean };
type Group = { show: boolean; seen: boolean; color?: string; next: () => number };

const Ctx = createContext<Group | null>(null);

/**
 * Wrap a part of a screen that is still loading, and put a Bone around each thing in it.
 * Give your text a sample while there is no data. The bones take their size from it.
 */
export function Skeleton({ on, children, label, color, wait = 150, testID, accessibilityHint }: GroupProps) {
  const [show, setShow] = useState(on && !wait);
  const since = useRef(0);
  const count = useRef(0);
  const [box, seen] = useSeen();

  useEffect(() => {
    // It waits a moment before it shows, and once it shows it stays long enough to be seen.
    const left = on ? wait : show ? Math.max(0, 420 - (Date.now() - since.current)) : 0;
    if (on === show) return;
    const id = setTimeout(() => {
      if (on) since.current = Date.now();
      setShow(on);
    }, left);
    return () => clearTimeout(id);
  }, [on, show, wait]);

  // What is already there stays until the bones come, and only then it fades. So a quick answer is no blink of nothing.
  const real = useRef<React.ReactNode>(null), [gone, setGone] = useState(false);
  if (!on && !show) real.current = children;
  useEffect(() => {
    if (!show) { setGone(false); return; }
    const id = setTimeout(() => setGone(true), 130);
    return () => clearTimeout(id);
  }, [show]);
  const kept = on && !gone && !!real.current, busy = show || (on && !kept);
  return (
    <Ctx.Provider value={{ show: busy, seen, color, next: () => count.current++ }}>
      {/* A browser reads the name of a box only once it is told what the box is. */}
      <View ref={box} testID={testID} accessibilityHint={accessibilityHint} role={busy ? 'status' : undefined} accessible={busy} accessibilityLabel={busy ? label : undefined} accessibilityState={{ busy }} aria-busy={busy} accessibilityLiveRegion="polite">
        <View aria-hidden={busy} importantForAccessibility={busy ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={busy} style={busy && { pointerEvents: 'none' }}>
          <Shown.Provider value={show}>{kept ? real.current : children}</Shown.Provider>
        </View>
      </View>
    </Ctx.Provider>
  );
}
const Shown = createContext(false);
// It runs on its own, without a new picture in every frame.
const WAVE = { flex: 1, animationName: { '0%': { opacity: 1 }, '50%': { opacity: 0.5 }, '100%': { opacity: 1 } }, animationDuration: 1500, animationIterationCount: 'infinite', animationTimingFunction: cubicBezier(0.37, 0, 0.63, 1) } as object;

const styleOf = (children: React.ReactNode) => (StyleSheet.flatten((React.isValidElement(children) ? (children.props as { style?: TextStyle }).style : undefined)) ?? {}) as TextStyle;
/** How tall one line of this text is, as far as its style says so. */
function lineOfText(style: TextStyle) {
  return style.lineHeight ?? (style.fontSize ? style.fontSize * 1.3 : 22);
}

export function Bone({ children, radius, block }: BoneProps) {
  const t = useTheme();
  const group = useContext(Ctx);
  const drawn = useContext(Shown);
  const loading = !!group?.show;
  const [place] = useState(() => group?.next() ?? 0);
  const bar = useSharedValue(drawn ? 1 : 0);
  const real = useSharedValue(loading ? 0 : 1);
  useEffect(() => {
    bar.value = withTiming(drawn ? 1 : 0, { duration: drawn ? 160 : 220 });
  }, [drawn, bar]);
  useEffect(() => {
    // The real thing comes in from top to bottom, in the order it is read.
    real.value = loading ? withTiming(0, { duration: 120 }) : withDelay(Math.min(place, 8) * 35, withTiming(1, { duration: 260 }));
  }, [loading, real, place]);
  // More than one line of text gets more than one bar, and the last one is shorter.
  const [lines, setLines] = useState(1);
  const own = styleOf(children), line = lineOfText(own);
  const still = useReducedMotion();
  const over = useAnimatedStyle(() => ({ opacity: bar.value }));
  // Everything in a group starts together, a little later further down. So it reads as one wave.
  const wave = still ? { flex: 1, opacity: 0.75 + 0.25 * Math.cos(place * 0.07 * Math.PI * 2) } : [WAVE, { animationDelay: place * 105 - 1500 * Math.ceil((place * 105) / 1500 || 1), animationPlayState: drawn && group?.seen ? 'running' : 'paused' }];
  const under = useAnimatedStyle(() => ({ opacity: real.value }));
  return (
    // As wide as what is in it, and still free to stand in the middle of a row.
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', maxWidth: '100%' }}><View style={own.width === '100%' ? { flex: 1 } : { flexShrink: 1, maxWidth: '100%' }}>
      <Animated.View onLayout={(e) => !block && setLines(Math.max(1, Math.round(e.nativeEvent.layout.height / line)))} style={under}>{children}</Animated.View>
      <Animated.View aria-hidden style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }, over]}><Animated.View style={wave as object}>
        {Array.from({ length: block ? 1 : lines }, (_, i) => (
          <View key={i} style={{ flex: 1, justifyContent: 'center' }}>
            <View style={{ height: block ? '100%' : '56%', width: i && i === lines - 1 ? '62%' : '100%', borderRadius: radius ?? (block ? Math.max(4, t.radius - 4) : 99), backgroundColor: group?.color ?? `${t.text}1f` }} />
          </View>
        ))}
      </Animated.View></Animated.View>
    </View></View>
  );
}
