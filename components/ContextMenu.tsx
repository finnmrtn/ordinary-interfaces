import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { keyed, Popup, Rows, type Hand } from './popup';
import { tick, useTheme } from './theme';

export type ContextItem = { label: string; note?: string; icon?: string; /** Shown on the right, where there is a keyboard. You listen for them yourself. */ keys?: string; on?: boolean; danger?: boolean; disabled?: boolean; group?: string; /** A thin line above it. */ line?: boolean; onPress?: () => void };
type Props = {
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
export function ContextMenu({ items, label, children, stop = true, hold = 360, width, onOpen }: Props) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [lifted, setLifted] = useState(false);
  const box = useRef<any>(null), hand = useRef<Hand | null>(null), held = useRef(false), low = useRef(1);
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
  const pick = (i: number) => {
    const it = items[i];
    if (!it || it.disabled) return;
    tick();
    if (it.on === undefined) setOpen(false);
    it.onPress?.();
  };

  const grab = useMemo(() => {
    const lift = () => { held.current = true; tick('lift'); live.current.show(true); };
    const move = (x: number, y: number, far: boolean) => { if (far) hand.current?.over(x, y); };
    const drop = (far: boolean) => {
      setTimeout(() => { held.current = false; }, 60);
      // Held and let go without moving: it stays open and waits for a press.
      if (far && !hand.current?.drop()) setOpen(false);
    };
    const far = (e: { translationX: number; translationY: number }) => { 'worklet'; return Math.abs(e.translationX) + Math.abs(e.translationY) > 14; };
    return Gesture.Pan().activateAfterLongPress(hold)
      .onBegin((e) => { if (e.pointerType !== 1) down.value = withTiming(1, { duration: hold }); })
      .onStart((e) => { if (e.pointerType !== 1) scheduleOnRN(lift); })
      .onUpdate((e) => { if (e.pointerType !== 1) scheduleOnRN(move, e.absoluteX, e.absoluteY, far(e)); })
      .onEnd((e) => { if (e.pointerType !== 1) scheduleOnRN(drop, far(e)); })
      .onFinalize(() => { down.value = withSpring(0, t.spring); });
  }, [hold, down, t.spring]);

  // In a browser: the right button, the menu key, and no scrolling once something is held.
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
    const still = (e: TouchEvent) => { if (held.current && e.cancelable) e.preventDefault(); };
    el.addEventListener('contextmenu', menu);
    el.addEventListener('keydown', key);
    el.addEventListener('touchmove', still, { passive: false });
    return () => { el.removeEventListener('contextmenu', menu); el.removeEventListener('keydown', key); el.removeEventListener('touchmove', still); };
  }, []);

  return (
    <GestureDetector gesture={grab} touchAction="pan-y">
      <View
        ref={box}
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
            open={open}
            onClose={() => { if (!held.current) setOpen(false); }}
            anchor={{ current: { measureInWindow: (go: any) => go(spot.x, spot.y, spot.w, spot.h) } }}
            label={label}
            role="none"
            width={width}
            still
            behind={lifted ? (p) => <Lifted p={p} low={low.current} spot={spot}>{children}</Lifted> : undefined}
          >
            <Rows hand={hand} role="menu" label={label} stagger={lifted} ticks={items.some((i) => i.on !== undefined)} rows={items.map((i, n) => ({ ...i, id: String(n), end: keyed() ? i.keys : undefined }))} onPick={(r) => pick(+r.id)} />
          </Popup>
        )}
      </View>
    </GestureDetector>
  );
}

/** The thing you hold, in front of a darker page. It comes up from where your finger had pressed it down. */
function Lifted({ p, low, spot, children }: { p: SharedValue<number>; low: number; spot: Spot; children: React.ReactNode }) {
  const t = useTheme();
  const up = useSharedValue(low);
  useEffect(() => { up.value = withSpring(1, t.bounce); }, [up, t.bounce]);
  const shade = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value) * 0.42 }));
  const back = useAnimatedStyle(() => ({ transform: [{ scale: up.value + p.value * 0.02 }] }));
  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#111113' }, shade]} />
      <Animated.View aria-hidden importantForAccessibility="no-hide-descendants" {...(web ? ({ inert: true } as object) : {})} style={[{ position: 'absolute', left: spot.x, top: spot.y, width: spot.w, height: spot.h, pointerEvents: 'none' }, back]}>{children}</Animated.View>
    </>
  );
}
