import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type TextStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { useTheme } from './theme';

type GroupProps = { on: boolean; children: React.ReactNode; /** Read out while it loads. */ label: string; /** Fast answers never show a skeleton. */ wait?: number };
type BoneProps = { children: React.ReactNode; /** Corners. Text gets a pill by itself. */ radius?: number; /** For pictures and controls: fill the whole child. */ block?: boolean };
type Group = { show: boolean; clock: SharedValue<number>; next: () => number };

const Ctx = createContext<Group | null>(null);

/**
 * Wrap a part of a screen that is still loading, and put a Bone around each thing in it.
 * Give your text a sample while there is no data. The bones take their size from it.
 */
export function Skeleton({ on, children, label, wait = 150 }: GroupProps) {
  const [show, setShow] = useState(on && !wait);
  const since = useRef(0);
  const clock = useSharedValue(0);
  const count = useRef(0);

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
  useEffect(() => {
    if (show) {
      clock.value = 0;
      clock.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.linear, reduceMotion: ReduceMotion.System }), -1);
    } else cancelAnimation(clock);
  }, [show, clock]);

  const busy = on || show;
  return (
    <Ctx.Provider value={{ show: busy, clock, next: () => count.current++ }}>
      <View accessible={busy} accessibilityLabel={busy ? label : undefined} accessibilityState={{ busy }} aria-busy={busy} accessibilityLiveRegion="polite">
        <View aria-hidden={busy} importantForAccessibility={busy ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={busy} style={busy && { pointerEvents: 'none' }}>
          <Shown.Provider value={show}>{children}</Shown.Provider>
        </View>
      </View>
    </Ctx.Provider>
  );
}
const Shown = createContext(false);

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
    real.value = loading ? withTiming(0, { duration: 100 }) : withDelay(Math.min(place, 8) * 35, withTiming(1, { duration: 260 }));
  }, [loading, real, place]);
  // More than one line of text gets more than one bar, and the last one is shorter.
  const [lines, setLines] = useState(1);
  const own = styleOf(children), line = lineOfText(own);
  const clock = group?.clock;
  const over = useAnimatedStyle(() => {
    // One clock for the whole group, a little later further down. So it reads as one wave.
    const wave = clock ? 0.5 + 0.5 * Math.cos((clock.value - place * 0.07) * Math.PI * 2) : 1;
    return { opacity: bar.value * (0.5 + wave * 0.5) };
  });
  const under = useAnimatedStyle(() => ({ opacity: real.value }));
  return (
    // As wide as what is in it, and still free to stand in the middle of a row.
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', maxWidth: '100%' }}><View style={own.width === '100%' ? { flex: 1 } : { flexShrink: 1, maxWidth: '100%' }}>
      <Animated.View onLayout={(e) => !block && setLines(Math.max(1, Math.round(e.nativeEvent.layout.height / line)))} style={under}>{children}</Animated.View>
      <Animated.View aria-hidden style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }, over]}>
        {Array.from({ length: block ? 1 : lines }, (_, i) => (
          <View key={i} style={{ flex: 1, justifyContent: 'center' }}>
            <View style={{ height: block ? '100%' : '56%', width: i && i === lines - 1 ? '62%' : '100%', borderRadius: radius ?? (block ? Math.max(4, t.radius - 4) : 99), backgroundColor: `${t.text}1f` }} />
          </View>
        ))}
      </Animated.View>
    </View></View>
  );
}
