import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { ReduceMotion, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { useBack, useTrap } from './layer';
import { Around, corner } from './popup';
import { light, penOf, Press, tick, useSpeed, useTheme, webKeys } from './theme';

type Props = {
  open: boolean;
  onChange: (open: boolean) => void;
  /** What lies in the drawer. */
  menu: React.ReactNode;
  /** The page. The drawer wraps it, so it can be pulled out from the edge. */
  children: React.ReactNode;
  label: string;
  side?: 'left' | 'right';
  /** It leaves at least 56 points of the page. */
  width?: number;
  /** Over the page, pushing it aside, or lying under it. */
  kind?: 'over' | 'push' | 'under';
  /** How far from the edge a pull may start. 0 turns the pull off. */
  edge?: number;
};

/** What a sign needs to know: how far the drawer is out, and where it stands itself. */
type Place = { x: SharedValue<number>; wide: number; dir: number; open: boolean; over: boolean; inside: boolean; still: boolean; label: string; onChange: (open: boolean) => void };
const Way = createContext<Place | null>(null);
/** Without movement things still fade, so nobody has to look for what changed. */
const soft = (duration: number) => ({ duration, reduceMotion: ReduceMotion.Never });

/** A menu at the side. It stays under the finger the whole way, and a throw counts. */
export function Drawer({ open, onChange, menu, children, label, side = 'left', width = 290, kind = 'over', edge = 28 }: Props) {
  const t = useTheme();
  const [all, setAll] = useState(0);
  const [there, setThere] = useState(open);
  if (open && !there) setThere(true);
  const wide = all ? Math.min(width, all - 56) : width, dir = side === 'left' ? 1 : -1;
  const x = useSharedValue(0); // how much of it shows, in points
  const from = useSharedValue(0), start = useSharedValue(0), fast = useSharedValue(0), held = useSharedValue(false), speed = useSpeed();
  // For people who asked for less movement: how much of the drawer, and of a page that got another place, is in sight.
  const still = useReducedMotion(), seen = useSharedValue(1), page = useSharedValue(1);
  const panel = useRef<any>(null);
  const now = useRef({ open, onChange });
  now.current = { open, onChange };

  useEffect(() => {
    if (!all) return;
    const velocity = fast.value;
    fast.value = 0;
    if (still) {
      const gone = (done?: boolean) => { 'worklet'; if (!done || held.value) return; x.value = 0; seen.value = 1; scheduleOnRN(setThere, false); };
      const to = open ? wide : 0, same = x.value === to;
      if (kind === 'over') {
        if (!open) { if (!same) seen.value = withTiming(0, soft(150), gone); return; }
        if (!x.value) seen.value = 0;
        x.value = to;
        seen.value = withTiming(1, soft(200));
      } else if (same) page.value = withTiming(1, soft(170));
      else {
        // Drawer and page change their places while neither can be seen.
        page.value = withTiming(0, soft(90), (done) => { 'worklet'; if (!done) return; x.value = to; page.value = withTiming(1, soft(170), to ? undefined : gone); });
      }
      return;
    }
    x.value = withSpring(open ? wide : 0, { ...t.spring, duration: t.spring.duration * (open ? 1 : 0.8), velocity, overshootClamping: !open }, (done) => { if (done && !open && !held.value) scheduleOnRN(setThere, false); });
  }, [open, wide, all, x, fast, held, t.spring, still, kind, seen, page]);
  useTrap(panel, open && there && all > 0);
  useBack(open, () => onChange(false));

  const pull = useMemo(() => {
    const begin = () => setThere(true);
    const end = (to: boolean, v: number) => {
      tick('snap');
      if (to !== now.current.open) { fast.value = v; now.current.onChange(to); }
      else x.value = withSpring(to ? wide : 0, { ...t.spring, velocity: v, overshootClamping: !to }, (done) => { if (done && !to) scheduleOnRN(setThere, false); });
    };
    const g = Gesture.Pan().enabled(edge > 0 || open).activeOffsetX([-10, 10]).failOffsetY([-14, 14])
      .onBegin((e) => { start.value = e.absoluteX; })
      // Counted from where the finger came down, so a fast pull loses nothing.
      .onStart((e) => { held.value = true; speed.mark(e.absoluteX, true); from.value = x.value; seen.value = 1; page.value = 1; scheduleOnRN(begin); })
      .onUpdate((e) => {
        speed.mark(e.absoluteX);
        const next = from.value + (e.absoluteX - start.value) * dir, over = next - wide;
        x.value = over > 0 ? wide + (1 - 1 / (over / 120 + 1)) * 28 : Math.max(0, next);
      })
      .onEnd((e) => {
        held.value = false;
        // Where the throw would have ended, not where the finger let go.
        const v = speed.of(e.velocityX) * dir;
        scheduleOnRN(end, x.value + v * 0.18 > wide / 2, v);
      })
      .onFinalize((_, ok) => { if (!ok && held.value) { held.value = false; scheduleOnRN(end, x.value > wide / 2, 0); } });
    return open ? g : g.hitSlop(side === 'left' ? { left: 0, width: edge } : { right: 0, width: edge });
  }, [open, wide, edge, side, dir, t.spring, x, from, start, fast, held, seen, page, speed]);

  const under = kind === 'under', moves = kind !== 'over', dark = light(t.surface) < 0.2;
  // The edge that comes out is round, as a card that is pulled from under the frame.
  const curve = corner(t, 8), r = moves ? 0 : curve, round = side === 'left' ? { borderTopRightRadius: r, borderBottomRightRadius: r } : { borderTopLeftRadius: r, borderBottomLeftRadius: r };
  const shift = useAnimatedStyle(() => ({ opacity: page.value, transform: [{ translateX: moves ? x.value * dir : 0 }], borderRadius: under ? Math.min(1, x.value / wide) * curve : 0 }));
  // Under the page it only moves a little, so it looks as if it had been there all along. Pulled too far, it comes along a little and leaves no gap.
  const slide = useAnimatedStyle(() => ({ opacity: seen.value * page.value, transform: [{ translateX: (x.value - wide) * (under ? 0.2 : 1) * dir }] }));
  const shade = useAnimatedStyle(() => ({ opacity: Math.min(1, x.value / wide) * seen.value * (under ? 0 : dark ? 0.5 : 0.36) }));
  const face = under ? t.muted : t.surface, line = dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.07)';
  const place: Place = { x, wide, dir, open, over: kind === 'over', inside: false, still, label, onChange };
  const box = there && (
    <Animated.View
      ref={panel}
      role="dialog"
      aria-modal
      aria-label={label}
      accessibilityViewIsModal
      onAccessibilityEscape={() => onChange(false)}
      tabIndex={-1}
      style={[s.panel, { [side]: 0, width: wide + 40, backgroundColor: face }, round, (side === 'left') === under ? { marginRight: -40, paddingRight: 40 } : { marginLeft: -40, paddingLeft: 40 }, !under && { boxShadow: `0 0 0 1px ${line}` }, slide]}
    >
      <Way.Provider value={{ ...place, inside: true }}>{menu}</Way.Provider>
    </Animated.View>
  );
  return (
    <GestureDetector gesture={pull} touchAction="pan-y">
      <View collapsable={false} style={s.all} onLayout={(e) => setAll(e.nativeEvent.layout.width)} {...webKeys({ Escape: () => { if (now.current.open) onChange(false); } }, false)}>
        {under && box}
        <Animated.View style={[{ flex: 1, backgroundColor: t.surface, overflow: 'hidden' }, there && under && { boxShadow: `0 0 0 1px ${line}` }, shift]}>
          <View style={{ flex: 1 }} aria-hidden={open} importantForAccessibility={open ? 'no-hide-descendants' : 'auto'} {...(Platform.OS === 'web' ? ({ inert: open || undefined } as object) : {})}><Way.Provider value={place}>{children}</Way.Provider></View>
          {there && <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#111113', pointerEvents: 'none' }, shade]} />}
          {open && <Around onPress={() => onChange(false)} />}
        </Animated.View>
        {!under && box}
      </View>
    </GestureDetector>
  );
}

const Line = Animated.createAnimatedComponent(Path);
/**
 * Three lines that fold into a cross as far as the drawer is out, so they follow the finger too. Put one on the
 * page, and for a drawer that lies over the page one in the same place of the menu: that one waits exactly over
 * the first, so it is a single sign for the eye, and what comes with the menu passes behind it.
 */
export function DrawerSign() {
  const t = useTheme(), way = useContext(Way), none = useSharedValue(0);
  const { x, wide, dir, inside } = way ?? { x: none, wide: 1, dir: 1, inside: false };
  // Where nothing moves, the one on the page keeps its lines, and the cross fades in over it with the menu.
  const lines = !!way && way.still && way.over && !inside;
  const rest = useAnimatedStyle(() => ({ transform: [{ translateX: inside ? (wide - Math.min(wide, x.value)) * dir : 0 }] }), [inside, wide, dir]);
  // Its ground has a soft edge while words pass behind it, and none once they are in their place.
  const edge = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, (1 - x.value / wide) * 24)) }));
  const two = useAnimatedProps(() => {
    const q = lines ? 0 : Math.max(0, Math.min(1, x.value / wide)), m = (a: number, b: number) => a + (b - a) * q;
    return { d: `M${m(4.5, 6.5)} ${m(8, 6.5)}L${m(19.5, 17.5)} ${m(8, 17.5)}M${m(4.5, 6.5)} ${m(16, 17.5)}L${m(13.5, 17.5)} ${m(16, 6.5)}` };
  });
  const middle = useAnimatedProps(() => { const q = lines ? 0 : Math.max(0, Math.min(1, x.value / wide)); return { d: `M${4.5 + 7.5 * q} 12H${19.5 - 7.5 * q}`, strokeOpacity: Math.max(0, 1 - q * 1.6) }; });
  // Beside the page there is only one of them, and it goes with the page.
  if (!way || (inside && !way.over)) return null;
  const line = { stroke: t.text, strokeWidth: penOf(t, 24), strokeLinecap: t.ends === 'sharp' ? 'butt' as const : 'round' as const };
  return (
    <Animated.View style={[rest, inside && { zIndex: 1 }]}>
      {inside && <Animated.View style={[s.behind, { backgroundColor: t.surface, boxShadow: `0 0 8px 6px ${t.surface}` }, edge]} />}
      <Press give={0.06} radius={Math.min(24, t.radius)} accessibilityRole="button" accessibilityLabel={inside ? `Close ${way.label}` : way.label} aria-expanded={way.open} accessibilityState={{ expanded: way.open }} onPress={() => { tick(); way.onChange(!inside); }} style={s.sign}>
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none"><Line animatedProps={two} {...line} /><Line animatedProps={middle} {...line} /></Svg>
      </Press>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  all: { flex: 1, overflow: 'hidden' },
  panel: { position: 'absolute', top: 0, bottom: 0, outlineWidth: 0, overflow: 'hidden' },
  behind: { position: 'absolute', left: -6, right: -2, top: 0, bottom: 0 },
  sign: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
