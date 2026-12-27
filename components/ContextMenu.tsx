import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { measure, useAnimatedRef, useAnimatedStyle, useSharedValue, withSpring, type AnimatedRef, type SharedValue } from 'react-native-reanimated';
import { useFrameCallback } from './calm';
import { unnamed, type Fit } from './fit';
import { keyed, Popup, Rows, useHold, type Hand } from './popup';
import { dimOf, tick, useTheme } from './theme';
import { useWay } from './way';
import { type HTMLElement, type KeyboardEvent, type MouseEvent, type PointerEvent } from './web';

export type ContextItem = { /** For the test id. Without it, its place in the list. */ id?: string; label: string; note?: string; icon?: string; /** Shown on the right, where there is a keyboard. You listen for them yourself. */ keys?: string; on?: boolean; danger?: boolean; disabled?: boolean; group?: string; /** A thin line above it. */ line?: boolean; onPress?: () => void };
type Props = Fit & {
  items: ContextItem[];
  /** What it belongs to, such as the name of the photo. */
  label: string;
  children: React.ReactNode;
  /** Off when what is inside is a button already. The keys work from there too. */
  stop?: boolean;
  /** How long to hold, in milliseconds. */
  hold?: number;
  width?: number;
  onOpen?: () => void;
};
type Spot = { x: number; y: number; w: number; h: number };
const web = Platform.OS === 'web';

/**
 * Hold something for its actions, or press it with the right button. Slide on without letting go
 * and let go on the one you want, or on nothing to leave it.
 */
export function ContextMenu({ items, label, children, stop = true, hold = 360, width, onOpen, testID, accessibilityHint }: Props) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [lifted, setLifted] = useState(false);
  // The words stay as they were while it goes away: "Favourite" does not turn into its opposite on the way out.
  const shown = useRef(items);
  if (open) shown.current = items;
  const box = useAnimatedRef<any>(), hand = useRef<Hand | null>(null), low = useRef(1);
  const down = useSharedValue(0);
  const press = useAnimatedStyle(() => ({ transform: [{ scale: 1 - down.value * 0.04 }] }));

  const show = (lift: boolean, at?: { x: number; y: number }) => {
    box.current?.measureInWindow((x: number, y: number, w: number, h: number) => {
      setSpot(at ? { ...at, w: 0, h: 0 } : { x, y, w, h });
      low.current = lift ? 1 - down.value * 0.04 : 1;
      setLifted(lift);
      setOpen(true);
      onOpen?.();
    });
  };
  const live = useRef({ show });
  live.current = { show };
  const { gesture, held } = useHold({ box, hand, ms: hold, down, onLift: () => show(true), onLeave: () => setOpen(false) });
  const pick = (i: number) => {
    const it = items[i];
    if (!it || it.disabled) return;
    tick();
    if (it.on === undefined) setOpen(false);
    it.onPress?.();
  };

  // In a browser: the right button and the menu key.
  useEffect(() => {
    if (!web) return;
    const el = box.current as HTMLElement;
    const menu = (e: MouseEvent) => {
      e.preventDefault();
      if (held.current || (e as PointerEvent).pointerType === 'touch') return;
      live.current.show(false, { x: e.clientX, y: e.clientY });
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey) || (e.target === el && (e.key === 'Enter' || e.key === ' '))) { e.preventDefault(); live.current.show(true); }
    };
    el.addEventListener('contextmenu', menu);
    el.addEventListener('keydown', key);
    return () => { el.removeEventListener('contextmenu', menu); el.removeEventListener('keydown', key); };
  }, [held]);

  return (
    <GestureDetector gesture={gesture} touchAction="pan-y">
      <View
        ref={box}
        testID={testID}
        accessibilityHint={accessibilityHint}
        collapsable={false}
        // People who listen get the same actions without holding anything.
        accessibilityActions={items.filter((i) => !i.disabled).map((i) => ({ name: i.label, label: i.label }))}
        onAccessibilityAction={(e) => pick(items.findIndex((i) => i.label === e.nativeEvent.actionName))}
        {...(web ? ({ ...(stop ? { tabIndex: 0, role: 'button', 'aria-label': label, 'aria-haspopup': 'menu', 'aria-expanded': open } : {}) } as object) : {})}
        style={web ? ({ userSelect: 'none', WebkitTouchCallout: 'none', outlineColor: t.focus, borderRadius: t.radius } as object) : undefined}
      >
        <Animated.View style={[press, { opacity: open && lifted ? 0 : 1 }]}>{children}</Animated.View>
        {!!spot && (
          <Popup
            testID={testID}
            open={open}
            onClose={() => { if (!held.current) setOpen(false); }}
            anchor={{ current: { measureInWindow: (go: any) => go(spot.x, spot.y, spot.w, spot.h) } }}
            label={label}
            role="none"
            width={width}
            still
            behind={lifted ? (p) => <Shade p={p} /> : undefined}
            front={lifted ? (p) => <Lifted p={p} low={low.current} spot={spot} home={box} back={!open}>{children}</Lifted> : undefined}
          >
            <Rows testID={testID} hand={hand} role="menu" label={label} ticks={shown.current.some((i) => i.on !== undefined)} rows={shown.current.map((i, n) => ({ ...i, id: String(n), test: i.id, end: keyed() ? i.keys : undefined }))} onPick={(r) => pick(+r.id)} />
          </Popup>
        )}
      </View>
    </GestureDetector>
  );
}

/** The page steps back while something of it is held. */
function Shade({ p }: { p: SharedValue<number> }) {
  const t = useTheme();
  const dim = dimOf(t, 0.42), shade = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value) * dim }));
  return <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: t.shade }, shade]} />;
}

/** The thing you hold, in front of everything. It comes up from where your finger had pressed it down, and its actions come out from under it. When what you picked sends it somewhere else, it goes there and is not left behind. */
function Lifted({ p, low, spot, home, back: goes, children }: { p: SharedValue<number>; low: number; spot: Spot; /** Where the real one is. */ home: AnimatedRef<any>; back: boolean; children: React.ReactNode }) {
  const t = useTheme(), way = useWay(), { width } = useWindowDimensions();
  const up = useSharedValue(low), x = useSharedValue(0), y = useSharedValue(0), sx = spot.x, sy = spot.y;
  const after = useFrameCallback(() => { const m = measure(home); if (m) { x.value = m.pageX - sx; y.value = m.pageY - sy; } }, false);
  useEffect(() => { up.value = withSpring(1, t.bounce); }, [up, t.bounce]);
  useEffect(() => { after.setActive(goes); }, [after, goes]);
  const back = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }, { scale: up.value + p.value * 0.02 }] }));
  return <Animated.View ref={unnamed} aria-hidden importantForAccessibility="no-hide-descendants" {...(web ? ({ inert: true } as object) : {})} style={[{ position: 'absolute', start: way > 0 ? spot.x : width - spot.x - spot.w, top: spot.y, width: spot.w, height: spot.h, pointerEvents: 'none' }, back]}>{children}</Animated.View>;
}
