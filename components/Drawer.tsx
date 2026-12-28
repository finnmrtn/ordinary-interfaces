import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { ReduceMotion, useAnimatedProps, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { useReducedMotion } from './calm';
import { within, type Fit } from './fit';
import { escapes, useBack, useHeldPage, useTrap } from './layer';
import { Window } from './over';
import { Around, corner, useEscape } from './popup';
import { dimOf, light, penOf, Press, tick, useSpeed, useTheme, wordOf } from './theme';
import { useWay } from './way';
import { document, NO_FRAME } from './web';

type Props = Fit & {
  /** Open from the start it simply stands there, and leaves the focus where it is. */
  open: boolean;
  onChange: (open: boolean) => void;
  /** What lies in the drawer. */
  menu: React.ReactNode;
  /** The page. The drawer wraps it, so it can be pulled out from the edge. */
  children: React.ReactNode;
  label: string;
  /** Said for an app that runs from left to right. From right to left the two change places. */
  side?: 'left' | 'right';
  /** It leaves at least 56 points of the page. */
  width?: number;
  /** Over the page, pushing it aside, or lying under it. */
  kind?: 'over' | 'push' | 'under';
  /** How far from the edge a pull may start. 0 turns the pull off. */
  edge?: number;
  /** In a window of its own, over tab bars and headers, wherever it stands in your code. Only for one that lies over the page: a page that moves cannot leave its place. */
  over?: boolean;
};

/** What a sign needs to know: how far the drawer is out, and where it stands itself. */
type Place = { x: SharedValue<number>; wide: number; dir: number; open: boolean; over: boolean; /** In a window of its own, so not over the sign on the page. */ own: boolean; inside: boolean; still: boolean; label: string; onChange: (open: boolean) => void };
const Way = createContext<Place | null>(null);
/** Without movement things still fade, so nobody has to look for what changed. */
const soft = (duration: number) => { 'worklet'; return { duration, reduceMotion: ReduceMotion.Never }; };

/** A menu at the side. It stays under the finger the whole way, and a throw counts. */
export function Drawer({ open, onChange, menu, children, label, side = 'left', width = 290, kind = 'over', edge = 28, over, testID, accessibilityHint }: Props) {
  const t = useTheme(), win = useWindowDimensions();
  // In a window of its own it has the whole screen, and it waits until that window is there.
  const own = !!over && kind === 'over', [here, setHere] = useState(0), [seat, setSeat] = useState(0), all = own ? win.width : here, ready = own ? seat > 0 : here > 0;
  const [there, setThere] = useState(open);
  if (open && !there) setThere(true);
  const wide = all ? Math.min(width, all - 56) : width, ahead = side === 'left', dir = useWay() * (ahead ? 1 : -1);
  // Open from the start: it is simply there, and takes the focus from nobody.
  const born = useRef(open);
  if (!open) born.current = false;
  const x = useSharedValue(0); // how much of it shows, in points
  const from = useSharedValue(0), start = useSharedValue(0), fast = useSharedValue(0), held = useSharedValue(false), speed = useSpeed();
  // For people who asked for less movement: how much of the drawer, and of a page that got another place, is in sight.
  const still = useReducedMotion(), seen = useSharedValue(1), page = useSharedValue(1);
  const panel = useRef<any>(null), stage = useRef<any>(null);
  const now = useRef({ open, onChange });
  now.current = { open, onChange };

  useEffect(() => { if (!there) setSeat(0); }, [there]);
  useEffect(() => {
    // While a finger pulls it, only the finger moves it.
    if (!ready || (own && held.value)) return;
    const velocity = fast.value;
    fast.value = 0;
    if (born.current) { x.value = wide; return; }
    if (still) {
      const gone = (done?: boolean) => { 'worklet'; if (!done || held.value) return; x.value = 0; seen.value = 1; scheduleOnRN(setThere, false); };
      const to = open ? wide : 0, same = x.value === to;
      // Taken back before it moved there is nothing that could leave.
      if (same && !open && !held.value) setThere(false);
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
  }, [open, wide, ready, own, x, fast, held, t.spring, still, kind, seen, page]);
  useTrap(panel, open && there && ready && !born.current);
  // Closed from inside it, the focus goes to the sign on the page, for nobody had it before.
  useEffect(() => {
    if (Platform.OS !== 'web' || !open || !born.current) return;
    const el = panel.current;
    return () => { if (el?.contains(document.activeElement)) stage.current?.querySelector?.('[aria-expanded]')?.focus({ preventScroll: true }); };
  }, [open]);
  useHeldPage(own && open);
  useBack(open, () => onChange(false));
  useEscape(open && !born.current, () => onChange(false), stage);

  const [pull, back] = useMemo(() => {
    const begin = () => setThere(true);
    const end = (to: boolean, v: number) => {
      tick('snap');
      const go = (on: boolean, velocity: number) => { x.value = withSpring(on ? wide : 0, { ...t.spring, velocity, overshootClamping: !on }, (done) => { if (done && !on) scheduleOnRN(setThere, false); }); };
      if (to === now.current.open) return go(to, v);
      fast.value = v;
      now.current.onChange(to);
      // An app may have heard it and left it as it was. Then it goes back.
      setTimeout(() => { if (now.current.open !== to && !held.value && stage.current) { fast.value = 0; go(!to, 0); } }, 80);
    };
    const make = (on: boolean) => Gesture.Pan().enabled(on).activeOffsetX([-10, 10]).failOffsetY([-14, 14])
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
    // From the edge of the page, and in its own window once more, from everywhere.
    const g = make(edge > 0 || open);
    return [open ? g : g.hitSlop(dir > 0 ? { left: 0, width: edge } : { right: 0, width: edge }), own ? make(open) : null];
  }, [open, own, wide, edge, dir, t.spring, x, from, start, fast, held, seen, page, speed]);

  const under = kind === 'under', moves = kind !== 'over', dark = light(t.surface) < 0.2;
  // The edge that comes out is round, as a card that is pulled from under the frame.
  const curve = corner(t, 8), r = moves ? 0 : curve, round = ahead ? { borderTopEndRadius: r, borderBottomEndRadius: r } : { borderTopStartRadius: r, borderBottomStartRadius: r };
  const shift = useAnimatedStyle(() => ({ opacity: page.value, transform: [{ translateX: moves ? x.value * dir : 0 }], borderRadius: under ? Math.min(1, x.value / wide) * curve : 0 }));
  // Under the page it only moves a little, so it looks as if it had been there all along. Pulled too far, it comes along a little and leaves no gap.
  const slide = useAnimatedStyle(() => ({ opacity: seen.value * page.value, transform: [{ translateX: (x.value - wide) * (under ? 0.2 : 1) * dir }] }));
  const dim = under ? 0 : dimOf(t, dark ? 0.5 : 0.36), shade = useAnimatedStyle(() => ({ opacity: Math.min(1, x.value / wide) * seen.value * dim }));
  const face = under ? t.muted : t.surface, line = dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.07)';
  const place: Place = { x, wide, dir, open, over: kind === 'over', own, inside: false, still, label, onChange };
  const box = there && (
    <Animated.View
      ref={panel}
      testID={testID}
      accessibilityHint={accessibilityHint}
      role="dialog"
      aria-modal={born.current ? undefined : true}
      aria-label={label}
      accessibilityViewIsModal
      onAccessibilityEscape={() => onChange(false)}
      tabIndex={-1}
      style={[s.panel, { [ahead ? 'start' : 'end']: 0, width: wide + 40, backgroundColor: face }, round, ahead === under ? { marginEnd: -40, paddingEnd: 40 } : { marginStart: -40, paddingStart: 40 }, !under && { boxShadow: `0 0 0 1px ${line}` }, slide]}
    >
      <Way.Provider value={{ ...place, inside: true }}>{menu}</Way.Provider>
    </Animated.View>
  );
  const veil = there && <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: t.shade, pointerEvents: 'none' }, shade]} />;
  const around = open && <Around testID={within(testID, 'close')} onPress={() => onChange(false)} />;
  // Closed, it leaves Escape to the page.
  const keys = open ? escapes(stage, () => onChange(false)) : {};
  return (
    <GestureDetector gesture={pull} touchAction="pan-y">
      <View ref={own ? undefined : stage} collapsable={false} style={s.all} onLayout={(e) => setHere(e.nativeEvent.layout.width)} {...(own ? {} : keys)}>
        {under && box}
        <Animated.View style={[{ flex: 1, backgroundColor: t.surface, overflow: 'hidden' }, there && under && { boxShadow: `0 0 0 1px ${line}` }, shift]}>
          <View style={{ flex: 1 }} aria-hidden={open} importantForAccessibility={open ? 'no-hide-descendants' : 'auto'} {...(Platform.OS === 'web' ? ({ inert: open || undefined } as object) : {})}><Way.Provider value={place}>{children}</Way.Provider></View>
          {!own && veil}
          {!own && around}
        </Animated.View>
        {!under && !own && box}
        {!!back && there && (
          <Window away={!open} onBack={() => { if (open) onChange(false); }}>
            <GestureDetector gesture={back} touchAction="pan-y">
              <View ref={stage} collapsable={false} style={s.all} onLayout={(e) => setSeat(e.nativeEvent.layout.width)} {...keys}>{veil}{around}{box}</View>
            </GestureDetector>
          </Window>
        )}
      </View>
    </GestureDetector>
  );
}

const Line = Animated.createAnimatedComponent(Path);
/**
 * Three lines that fold into a cross as far as the drawer is out, so they follow the finger too. Put one on the
 * page, and for a drawer that lies over the page one in the same place of the menu: that one waits exactly over
 * the first, so it is a single sign for the eye, and what comes with the menu passes behind it. In a window of its
 * own the menu does not lie on the page, so there the sign comes along with the menu.
 */
export function DrawerSign({ testID, accessibilityHint }: Fit) {
  const t = useTheme(), run = useWay(), way = useContext(Way), none = useSharedValue(0);
  const { x, wide, dir, inside, own } = way ?? { x: none, wide: 1, dir: 1, inside: false, own: false };
  // Where nothing moves, the one on the page keeps its lines, and the cross fades in over it with the menu.
  const lines = !!way && way.still && way.over && !inside;
  const rest = useAnimatedStyle(() => ({ transform: [{ translateX: inside && !own ? (wide - Math.min(wide, x.value)) * dir : 0 }] }), [inside, own, wide, dir]);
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
      <Press testID={testID} accessibilityHint={accessibilityHint} give={0.06} radius={Math.min(24, t.radius)} accessibilityRole="button" accessibilityLabel={inside ? wordOf(t, 'closeIt', way.label) : way.label} aria-expanded={way.open} accessibilityState={{ expanded: way.open }} onPress={() => { tick(); way.onChange(!inside); }} style={s.sign}>
        {/* The short line starts where all lines start. */}
        <View style={run < 0 && { transform: [{ scaleX: -1 }] }}><Svg width={24} height={24} viewBox="0 0 24 24" fill="none"><Line animatedProps={two} {...line} /><Line animatedProps={middle} {...line} /></Svg></View>
      </Press>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  all: { flex: 1, overflow: 'hidden' },
  panel: { position: 'absolute', top: 0, bottom: 0, ...NO_FRAME, overflow: 'hidden' },
  behind: { position: 'absolute', start: -6, end: -2, top: 0, bottom: 0 },
  sign: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
