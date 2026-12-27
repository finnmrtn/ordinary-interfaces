import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { Fit } from './fit';
import { light, roomy, useTheme } from './theme';
import { clearTimeout, document, window, type KeyboardEvent } from './web';
import { useWay } from './way';
import { Text } from './words';

type Props = Fit & { /** A few words. The thing itself still needs its own label. */ text: string; /** Keys that do the same. */ keys?: string; side?: 'top' | 'bottom'; /** Milliseconds before the first one. */ wait?: number; children: React.ReactNode };
const web = Platform.OS === 'web';
// Once one was open, the next ones answer at once. Shared by all of them.
let left = 0;
let hide: (() => void) | null = null;
let byKey = false;
if (web && typeof document !== 'undefined') {
  document.addEventListener('keydown', (e: KeyboardEvent) => { byKey = true; if (e.key === 'Escape') hide?.(); }, true);
  document.addEventListener('pointerdown', () => { byKey = false; }, true);
}

/** A name for a sign. It waits for the first one, then answers at once for its neighbours. With a finger, hold. */
export function Tooltip({ text, keys, side = 'top', wait = 500, children, testID, accessibilityHint }: Props) {
  const t = useTheme(), way = useWay();
  const s = styles(t);
  const win = useWindowDimensions();
  const box = useRef<any>(null), tip = useRef<any>(null), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [at, setAt] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const p = useSharedValue(0);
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
  const show = (after: number) => {
    clearTimeout(timer.current);
    const warm = Date.now() - left < 350;
    timer.current = setTimeout(() => {
      hide?.();
      hide = off.current;
      want.current = true;
      p.value = warm ? 1 : 0;
      p.value = withTiming(1, { duration: 130 });
      place.current();
    }, warm ? 0 : after);
  };
  useEffect(() => () => { want.current = false; clearTimeout(timer.current); if (hide === off.current) hide = null; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // In a browser it goes to the top layer, where nothing can cut it off.
  useLayoutEffect(() => {
    const el = tip.current;
    if (!web || !at || !el?.showPopover) return;
    el.setAttribute('popover', 'manual');
    try { el.showPopover(); } catch {}
  }, [at]);
  useEffect(() => {
    if (!web || !at) return;
    // Tab may scroll the page to what it reached. Then the name goes along.
    const go = () => (byKey ? place.current() : close.current());
    window.addEventListener('scroll', go, true);
    return () => window.removeEventListener('scroll', go, true);
  }, [at]);

  const up = !!at && (side === 'top' ? at.y > size.h + 14 : at.y + at.h + size.h + 14 > win.height);
  const x = at ? Math.max(8, Math.min(at.x + at.w / 2 - size.w / 2, win.width - 8 - size.w)) : 0;
  const y = at ? (up ? at.y - size.h - 8 : at.y + at.h + 8) : 0;
  const look = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: (1 - p.value) * (up ? 4 : -4) }, { scale: 0.97 + p.value * 0.03 }] }));
  const dark = light(t.surface) < 0.2, ground = dark ? '#f4f4f3' : '#232322', ink = dark ? '#1b1b1d' : '#ffffff';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', maxWidth: '100%' }}><View
      ref={box}
      collapsable={false}
      style={{ flexShrink: 1, maxWidth: '100%' }}
      onPointerEnter={(e: any) => { if ((e.nativeEvent ?? e).pointerType !== 'touch') show(wait); }}
      onPointerLeave={() => close.current()}
      onPointerDown={(e: any) => { if ((e.nativeEvent ?? e).pointerType !== 'touch') close.current(); }}
      onTouchStart={() => show(450)}
      onTouchEnd={() => { if (at) { clearTimeout(timer.current); timer.current = setTimeout(() => close.current(), 1400); } else close.current(); }}
      onTouchCancel={() => close.current()}
      {...(web ? ({ onFocus: () => byKey && show(0), onBlur: () => close.current() } as object) : {})}
    >
      {children}
      {at && (
        <Animated.View
          ref={tip}
          testID={testID}
          accessibilityHint={accessibilityHint}
          role="tooltip"
          onLayout={(e) => { const { width: w, height: h } = e.nativeEvent.layout; setSize((o) => (o.w === w && o.h === h ? o : { w, h })); }}
          style={[s.tip, { backgroundColor: ground, borderRadius: Math.min(11, t.radius) }, web ? ({ position: 'fixed', inset: 'auto', left: x, top: y, width: 'max-content', maxWidth: 260 } as object) : { start: way > 0 ? x - at.x : at.x + at.w - x - (size.w || 260), top: y - at.y, width: size.w || 260 }, !size.w && { opacity: 0 }, look]}
        >
          <Text maxFontSizeMultiplier={1.4} style={{ flexShrink: 1, fontSize: 14, lineHeight: 19, fontWeight: '500', color: ink, fontFamily: t.font }}>{text}</Text>
          {!!keys && <Text maxFontSizeMultiplier={1.4} style={{ fontSize: 14, lineHeight: 19, color: ink, opacity: 0.7, fontFamily: t.font }}>{keys}</Text>}
        </Animated.View>
      )}
    </View></View>
  );
}

const styles = roomy((r) => ({ tip: { position: 'absolute', zIndex: 10, paddingHorizontal: r(11), paddingVertical: r(6), flexDirection: 'row', gap: r(8), pointerEvents: 'none', overflow: 'visible' } }));
