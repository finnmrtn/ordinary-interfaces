import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useBack, useTrap } from './layer';
import { Around, corner } from './popup';
import { light, tick, useTheme, webKeys } from './theme';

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

/** A menu at the side. It stays under the finger the whole way, and a throw counts. */
export function Drawer({ open, onChange, menu, children, label, side = 'left', width = 290, kind = 'over', edge = 28 }: Props) {
  const t = useTheme();
  const [all, setAll] = useState(0);
  const [there, setThere] = useState(open);
  if (open && !there) setThere(true);
  const wide = all ? Math.min(width, all - 56) : width, dir = side === 'left' ? 1 : -1;
  const x = useSharedValue(0); // how much of it shows, in points
  const from = useSharedValue(0), start = useSharedValue(0), fast = useSharedValue(0), held = useSharedValue(false);
  const panel = useRef<any>(null);
  const now = useRef({ open, onChange });
  now.current = { open, onChange };

  useEffect(() => {
    if (!all) return;
    const velocity = fast.value;
    fast.value = 0;
    x.value = withSpring(open ? wide : 0, { ...(open ? t.bounce : t.spring), velocity, overshootClamping: !open }, (done) => { if (done && !open && !held.value) scheduleOnRN(setThere, false); });
  }, [open, wide, all, x, fast, held, t.bounce, t.spring]);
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
      .onStart(() => { held.value = true; from.value = x.value; scheduleOnRN(begin); })
      .onUpdate((e) => {
        const next = from.value + (e.absoluteX - start.value) * dir, over = next - wide;
        x.value = over > 0 ? wide + (1 - 1 / (over / 120 + 1)) * 28 : Math.max(0, next);
      })
      .onEnd((e) => {
        held.value = false;
        // Where the throw would have ended, not where the finger let go.
        const v = e.velocityX * dir;
        scheduleOnRN(end, x.value + v * 0.18 > wide / 2, v);
      })
      .onFinalize((_, ok) => { if (!ok && held.value) { held.value = false; scheduleOnRN(end, x.value > wide / 2, 0); } });
    return open ? g : g.hitSlop(side === 'left' ? { left: 0, width: edge } : { right: 0, width: edge });
  }, [open, wide, edge, side, dir, t.spring, x, from, start, fast, held]);

  const under = kind === 'under', moves = kind !== 'over', dark = light(t.surface) < 0.2;
  // The edge that comes out is round, as a card that is pulled from under the frame.
  const curve = corner(t, 8), r = moves ? 0 : curve, round = side === 'left' ? { borderTopRightRadius: r, borderBottomRightRadius: r } : { borderTopLeftRadius: r, borderBottomLeftRadius: r };
  const shift = useAnimatedStyle(() => ({ transform: [{ translateX: moves ? x.value * dir : 0 }], borderRadius: under ? Math.min(1, x.value / wide) * curve : 0 }));
  // Under the page it only moves a little, so it looks as if it had been there all along.
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: (under ? (x.value - wide) * 0.2 : Math.min(0, x.value - wide)) * dir }] }));
  const shade = useAnimatedStyle(() => ({ opacity: Math.min(1, x.value / wide) * (under ? 0 : dark ? 0.5 : 0.36) }));
  const face = under ? t.muted : t.surface, line = dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.07)';
  const box = there && (
    <Animated.View
      ref={panel}
      role="dialog"
      aria-modal
      aria-label={label}
      accessibilityViewIsModal
      onAccessibilityEscape={() => onChange(false)}
      tabIndex={-1}
      style={[s.panel, { [side]: 0, width: wide + (under ? 0 : 40), backgroundColor: face }, round, side === 'left' ? { marginLeft: under ? 0 : -40, paddingLeft: under ? 0 : 40 } : { marginRight: under ? 0 : -40, paddingRight: under ? 0 : 40 }, !under && { boxShadow: `0 0 0 1px ${line}` }, slide]}
    >
      {menu}
    </Animated.View>
  );
  return (
    <GestureDetector gesture={pull} touchAction="pan-y">
      <View collapsable={false} style={s.all} onLayout={(e) => setAll(e.nativeEvent.layout.width)} {...webKeys({ Escape: () => { if (now.current.open) onChange(false); } }, false)}>
        {under && box}
        <Animated.View style={[{ flex: 1, backgroundColor: t.surface, overflow: 'hidden' }, there && under && { boxShadow: `0 0 0 1px ${line}` }, shift]}>
          <View style={{ flex: 1 }} aria-hidden={open} importantForAccessibility={open ? 'no-hide-descendants' : 'auto'} {...(Platform.OS === 'web' ? ({ inert: open || undefined } as object) : {})}>{children}</View>
          {there && <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#111113', pointerEvents: 'none' }, shade]} />}
          {open && <Around onPress={() => onChange(false)} />}
        </Animated.View>
        {!under && box}
      </View>
    </GestureDetector>
  );
}

const s = StyleSheet.create({ all: { flex: 1, overflow: 'hidden' }, panel: { position: 'absolute', top: 0, bottom: 0, outlineWidth: 0 } });
