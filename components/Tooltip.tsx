import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { Fit } from './fit';
import { light, roomy, useTheme } from './theme';
import { clearTimeout, document, window, type KeyboardEvent } from './web';
import { useWay } from './way';
import { Text } from './words';

type Props = Fit & { /** A few words. The thing itself still needs its own label. */ text: string; /** Keys that do the same. */ keys?: string; side?: 'top' | 'bottom'; /** Milliseconds before the first one. */ wait?: number; /** Stands there without a pointer, for as long as you say. It lies where the thing itself lies, not over the whole page. */ open?: boolean; children: React.ReactNode };
const web = Platform.OS === 'web';
/** As wide as it may get. */
const MOST = 260;
// Once one was open, the next ones answer at once. Shared by all of them.
let left = 0;
let hide: (() => void) | null = null;
let byKey = false;
if (web && typeof document !== 'undefined') {
  document.addEventListener('keydown', (e: KeyboardEvent) => { byKey = true; if (e.key === 'Escape') hide?.(); }, true);
  document.addEventListener('pointerdown', () => { byKey = false; }, true);
}

/** A name for a sign. It waits for the first one, then answers at once for its neighbours. With a finger, hold. */
export function Tooltip({ text, keys, side = 'top', wait = 500, open = false, children, testID, accessibilityHint }: Props) {
  const t = useTheme(), way = useWay();
  const s = styles(t);
  const win = useWindowDimensions();
  const box = useRef<any>(null), tip = useRef<any>(null), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [at, setAt] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const p = useSharedValue(open ? 1 : 0);
  const close = useRef(() => {});
  // Measuring takes a moment. An answer that comes after it was closed no longer counts.
  const want = useRef(false);
  close.current = () => {
    clearTimeout(timer.current);
    want.current = false;
    if (at) left = Date.now();
    if (hide === off.current) hide = null;
    setAt(null);
  };
  const place = useRef(() => { box.current?.measureInWindow?.((x: number, y: number, w: number, h: number) => { if (want.current) setAt({ x, y, w, h }); }); });
  const off = useRef(() => close.current());
  const stands = useRef(open);
  stands.current = open;
  const show = (after: number, late = false) => {
    clearTimeout(timer.current);
    const warm = Date.now() - left < 350;
    // One that stood there by itself may be leaving right now. So it looks a second time, a moment later.
    if (!warm && !late && after > 60) { timer.current = setTimeout(() => show(after - 40, true), 40); return; }
    if (stands.current) return;
    timer.current = setTimeout(() => {
      hide?.();
      hide = off.current;
      want.current = true;
      p.value = warm ? 1 : 0;
      p.value = withTiming(1, { duration: 130 });
      place.current();
    }, warm ? 0 : after);
  };
  // Standing there it is measured once, and again when the page gets another width or is read from the other side.
  const first = useRef(true);
  useLayoutEffect(() => {
    if (!open) return;
    want.current = true;
    if (!first.current) { p.value = 0; p.value = withTiming(1, { duration: 200 }); }
    first.current = false;
    place.current();
    return () => { want.current = false; left = Date.now(); setAt(null); };
  }, [open, win.width, way, p]);
  useEffect(() => () => { want.current = false; clearTimeout(timer.current); if (hide === off.current) hide = null; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // In a browser it goes to the top layer, where nothing can cut it off.
  useLayoutEffect(() => {
    const el = tip.current;
    if (!web || !at || open || !el?.showPopover) return;
    el.setAttribute('popover', 'manual');
    try { el.showPopover(); } catch {}
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!web || !at || open) return;
    // Tab may scroll the page to what it reached. Then the name goes along.
    const go = () => (byKey ? place.current() : close.current());
    window.addEventListener('scroll', go, true);
    return () => window.removeEventListener('scroll', go, true);
  }, [at, open]);

  const up = !!at && (open ? side === 'top' : side === 'top' ? at.y > size.h + 14 : at.y + at.h + size.h + 14 > win.height);
  const x = at ? Math.max(8, Math.min(at.x + at.w / 2 - size.w / 2, win.width - 8 - size.w)) : 0;
  const y = at ? (up ? at.y - size.h - 8 : at.y + at.h + 8) : 0;
  const look = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: (1 - p.value) * (up ? 4 : -4) }, { scale: 0.97 + p.value * 0.03 }] }));
  const dark = light(t.surface) < 0.2, ground = dark ? '#f4f4f3' : '#232322', ink = dark ? '#1b1b1d' : '#ffffff';
  const spot = at && { start: way > 0 ? x - at.x : at.x + at.w - x - size.w, top: y - at.y };
  const name = at && (
    <Animated.View
      ref={tip}
      testID={testID}
      accessibilityHint={accessibilityHint}
      role="tooltip"
      onLayout={(e) => { const { width: w, height: h } = e.nativeEvent.layout; setSize((o) => (o.w === w && o.h === h ? o : { w, h })); }}
      style={[s.tip, { backgroundColor: ground, borderRadius: Math.min(11, t.radius) }, !web ? s.hugs : open ? [spot, { width: 'max-content' as never, maxWidth: MOST }] : ({ position: 'fixed', inset: 'auto', left: x, top: y, width: 'max-content', maxWidth: MOST } as object), !size.w && { opacity: 0 }, look]}
    >
      <Text maxFontSizeMultiplier={1.4} style={{ flexShrink: 1, fontSize: 14, lineHeight: 19, fontWeight: '500', color: ink, fontFamily: t.font }}>{text}</Text>
      {!!keys && <Text maxFontSizeMultiplier={1.4} style={{ fontSize: 14, lineHeight: 19, color: ink, opacity: 0.7, fontFamily: t.font }}>{keys}</Text>}
    </Animated.View>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', maxWidth: '100%' }}><View
      ref={box}
      collapsable={false}
      onLayout={open ? () => place.current() : undefined}
      style={{ flexShrink: 1, maxWidth: '100%' }}
      onPointerEnter={(e: any) => { if ((e.nativeEvent ?? e).pointerType !== 'touch') show(wait); }}
      onPointerLeave={() => { if (!open) close.current(); }}
      onPointerDown={(e: any) => { if ((e.nativeEvent ?? e).pointerType !== 'touch' && !open) close.current(); }}
      onTouchStart={() => show(450)}
      onTouchEnd={() => { if (open) return; if (at) { clearTimeout(timer.current); timer.current = setTimeout(() => close.current(), 1400); } else close.current(); }}
      onTouchCancel={() => { if (!open) close.current(); }}
      {...(web ? ({ onFocus: () => byKey && show(0), onBlur: () => { if (!open) close.current(); } } as object) : {})}
    >
      {children}
      {/* A phone knows no width that hugs its words, so there it stands in a lane as wide as it may get. */}
      {web ? name : name && <View style={[s.lane, spot]}>{name}</View>}
    </View></View>
  );
}

const styles = roomy((r) => ({
  tip: { position: 'absolute', zIndex: 10, paddingHorizontal: r(11), paddingVertical: r(6), flexDirection: 'row', gap: r(8), pointerEvents: 'none', overflow: 'visible' },
  lane: { position: 'absolute', zIndex: 10, width: MOST, flexDirection: 'row', alignItems: 'flex-start', pointerEvents: 'none' },
  hugs: { position: 'relative', flexShrink: 1, maxWidth: '100%' },
}));
