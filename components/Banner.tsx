import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useReducedMotion } from './calm';
import { unnamed, within, type Fit } from './fit';
import { Sign, SIGNS } from './parts';
import { ground, onColor, Press, roomOf, roomy, useTheme, type Look, type Theme } from './theme';
import { document } from './web';
import { useWay } from './way';
import { Text } from './words';

type Tone = 'info' | 'good' | 'wait' | 'bad';
/** What a `BannerSign` tells the banner it belongs to: where it is, and how much of it shows. */
export type BannerSpot = { measure: (say: (x: number, y: number) => void) => void; seen: SharedValue<number>; focus: () => void; holds: () => boolean };
type Props = Fit & { open?: boolean; /** One line that says what is going on. */ title: string; note?: string; tone?: Tone; action?: { label: string; onPress: () => void }; /** Gives it a cross. Remember that it was closed, and it stays closed. */ onClose?: () => void; look?: Look; /** Air below it. It comes and goes with it. */ gap?: number; /** A `BannerSign` somewhere in the page. Closing moves the sign there, opening brings it back. */ into?: React.RefObject<BannerSpot | null> };
const BANG = 'M12 6v7M12 17.500v.1';
// Flat ends draw nothing on a dot this short, so there it gets a length of its own.
const FLAT = 'M12 4.800v8.200M12 15.600v3.600';
const SIGN = { info: 'M12 11v7M12 6.500v.1', good: SIGNS.check, wait: BANG, bad: BANG }, SHARP = { info: 'M12 11v8.200M12 4.800v3.600', good: SIGNS.check, wait: FLAT, bad: FLAT };
const DOT = 22, NEVER = ReduceMotion.Never, web = Platform.OS === 'web';

const paintOf = (t: Theme, tone: Tone) => ({ info: t.text, good: t.good, wait: '#f4b000', bad: t.danger })[tone];
/** The round sign. When it means something else, the new one lies down over the old. */
function Dot({ tone }: { tone: Tone }) {
  const t = useTheme();
  const s = styles(t);
  const [pair, set] = useState<{ now: Tone; old: Tone | null }>({ now: tone, old: null });
  if (pair.now !== tone) set({ now: tone, old: pair.now });
  const one = (k: Tone) => <View style={[s.dot, { backgroundColor: paintOf(t, k) }]}><Sign d={(t.ends === 'sharp' ? SHARP : SIGN)[k]} size={16} color={k === 'info' ? t.surface : onColor(paintOf(t, k))} /></View>;
  return <View aria-hidden style={s.dot}>{pair.old && <View style={s.over}>{one(pair.old)}</View>}<Come key={pair.now} first={!pair.old} grow>{one(pair.now)}</Come></View>;
}
/** Words that changed. The old ones fade where they stand, the new ones come after them. */
function Swap({ k, children }: { k: string; children: React.ReactNode }) {
  const last = useRef({ k, node: children }), old = useRef<{ k: string; node: React.ReactNode } | null>(null), first = useRef(k), [, again] = useState(0);
  if (last.current.k !== k) old.current = last.current;
  last.current = { k, node: children };
  const gone = useCallback(() => { old.current = null; again((n) => n + 1); }, []);
  return (
    <View>
      {old.current && <Go key={`-${old.current.k}`} onGone={gone}>{old.current.node}</Go>}
      <Come key={k} first={first.current === k && !old.current}>{children}</Come>
    </View>
  );
}
function Go({ children, onGone }: { children: React.ReactNode; onGone: () => void }) {
  const s = styles(useTheme());
  const p = useSharedValue(1);
  useEffect(() => { p.value = withTiming(0, { duration: 110, reduceMotion: NEVER }, (ok) => { if (ok) scheduleOnRN(onGone); }); }, [p, onGone]);
  const style = useAnimatedStyle(() => ({ opacity: p.value }));
  return <Animated.View ref={unnamed} aria-hidden {...(web ? { inert: true } : {})} style={[s.over, { left: 0, right: 0, pointerEvents: 'none' }, style]}>{children}</Animated.View>;
}
/** Comes in where something else has been. */
function Come({ children, first, grow }: { children: React.ReactNode; first: boolean; grow?: boolean }) {
  const t = useTheme(), p = useSharedValue(first ? 1 : 0);
  useEffect(() => { p.value = grow ? withSpring(1, t.spring) : withDelay(60, withTiming(1, { duration: 160, reduceMotion: NEVER }), NEVER); }, [p, grow, t.spring]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 1.6), transform: [{ scale: grow ? 0.6 + 0.4 * p.value : 1 }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** What stays of a banner in the page: its sign, on the thing it is about. Press it and the banner is back. */
export const BannerSign = forwardRef<BannerSpot, Fit & { tone?: Tone; /** It stands there now. */ on?: boolean; label: string; onPress?: () => void }>(function BannerSign({ tone = 'info', on = true, label, onPress, testID, accessibilityHint }, ref) {
  const s = styles(useTheme());
  const box = useRef<any>(null), seen = useSharedValue(on ? 1 : 0), told = useRef(!!ref);
  told.current = !!ref;
  useImperativeHandle(ref, () => ({ seen, measure: (say) => box.current?.measureInWindow((x: number, y: number) => say(x, y)), focus: () => box.current?.querySelector?.('button,[role=button]')?.focus({ preventScroll: true }), holds: () => !!box.current?.contains?.(document.activeElement) }), [seen]);
  // With a banner that moves its sign in here, the banner says when it has arrived.
  useEffect(() => { if (!told.current) seen.value = withTiming(on ? 1 : 0, { duration: on ? 180 : 120, reduceMotion: NEVER }); }, [on, seen]);
  const style = useAnimatedStyle(() => ({ opacity: seen.value }));
  return (
    <View ref={box} collapsable={false} style={s.dot}>
      <Animated.View style={[style, { pointerEvents: on ? 'auto' : 'none' }]} aria-hidden={!on} {...(web ? { inert: !on } : {})}>
        <Press testID={testID} accessibilityHint={accessibilityHint} radius={DOT / 2} hitSlop={11} give={0.08} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={!onPress}><Dot tone={tone} /></Press>
      </Animated.View>
    </View>
  );
});

/** One important line above the rest. It makes room for itself and gives it back, so the page never jumps. */
export function Banner({ open = true, title, note, tone = 'info', action, onClose, look, gap = 0, into, testID, accessibilityHint }: Props) {
  const t = useTheme(look);
  const s = styles(t);
  const still = useReducedMotion(), way = useWay();
  const [tall, setTall] = useState(0), [wide, setWide] = useState(320);
  const [there, setThere] = useState(open);
  if (open && !there) setThere(true);
  const [first] = useState(open);
  const root = useRef<any>(null), cross = useRef<any>(null);
  const high = useSharedValue(0), h = useSharedValue(open ? 1 : 0), seen = useSharedValue(open ? 1 : 0);
  // Where the sign flies to, seen from the corner of the banner as it is when it has closed.
  const fly = useSharedValue(0), toX = useSharedValue(0), toY = useSharedValue(0);
  const spot = useCallback(() => (into?.current ? into.current : null), [into]);
  const gone = useCallback(() => { setThere(false); fly.value = 0; }, [fly]);

  const was = useRef(open);
  useEffect(() => {
    if (was.current === open) return;
    was.current = open;
    const to = spot();
    const go = () => {
      const held = web && !!root.current?.contains?.(document.activeElement), back = !!to?.holds?.();
      if (still) {
        // No travel: one goes, the other comes.
        if (open) h.value = 1;
        seen.value = withTiming(open ? 1 : 0, { duration: 160, reduceMotion: NEVER }, (ok) => { if (ok && !open) { h.value = 0; scheduleOnRN(gone); } });
        if (to) to.seen.value = withTiming(open ? 0 : 1, { duration: 160, reduceMotion: NEVER });
      } else {
        seen.value = 1;
        if (to) to.seen.value = 0;
        h.value = open ? withSpring(1, t.spring) : withSpring(0, { duration: 330, dampingRatio: 1 }, (ok) => {
          if (!ok) return;
          if (to) to.seen.value = 1;
          scheduleOnRN(gone);
        });
      }
      if (!open && held && to) setTimeout(() => to.focus(), 340);
      if (open && back) setTimeout(() => cross.current?.focus?.({ preventScroll: true }), 60);
    };
    if (!to || still || !root.current) return go();
    let off = false;
    to.measure((x, y) => root.current?.measureInWindow((bx: number, by: number, bw: number) => {
      if (off) return;
      toX.value = way > 0 ? x - bx : bx + bw - x - DOT;
      toY.value = y - by - (high.value + gap) * Math.max(0, h.value);
      fly.value = 1;
      go();
    }));
    return () => { off = true; };
  }, [open, still, spot, gone, gap, h, high, seen, fly, toX, toY, way, t.spring]);

  const grew = (v: number) => {
    // What it says can change while it is there. Then only its edge moves.
    high.value = tall && open ? withSpring(v, t.spring) : v;
    setTall(v);
  };
  // Very round corners need more room, so the sign does not slip into the bend.
  const bare = t.look === 'plain', r = Math.min(t.radius, 24), pad = bare ? 0 : roomOf(t, Math.max(14, Math.min(Math.round(r * 0.7), 16))), top = bare ? (onClose ? 11 : 4) : roomOf(t, 14);
  const room = useAnimatedStyle(() => { const v = Math.max(0, h.value); return { height: tall ? v * high.value : first ? undefined : 0, marginBottom: gap * (tall || first ? v : 0) }; });
  // The words go first, then the ground. So no thin bar is left when the room closes.
  const back = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, h.value - 0.14) * 1.9) * seen.value }));
  const words = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, h.value * 3.4 - 2.4)) * seen.value }));
  const own = useAnimatedStyle(() => ({ opacity: fly.value && h.value < 0.999 ? 0 : seen.value * Math.min(1, Math.max(0, h.value * 2 - 0.6)) }));
  const flight = useAnimatedStyle(() => {
    // Sideways first, down at the end. So it never crosses what stands below.
    const k = 1 - h.value, v = Math.min(1, Math.max(0, (k - 0.12) / 0.5)), side = v * v * (3 - 2 * v);
    return { opacity: fly.value && h.value < 0.999 ? seen.value : 0, transform: [{ translateX: way * (pad + (toX.value - pad) * side) }, { translateY: top + (toY.value - top) * k }] };
  });
  const type = { color: t.text, fontFamily: t.font, fontSize: 16, lineHeight: 22 };
  // One short line and one short word to press go next to each other. A long line keeps its room, the button goes under it.
  const beside = !!action && !note && (title.length + action.label.length) * 8.6 + DOT + 50 + pad * 2 + (onClose ? 34 : 0) < wide;
  const says = `${title}|${note ?? ''}|${action?.label ?? ''}`;
  return (
    <Animated.View ref={root} style={[s.root, room]}>
      {there && (
        <>
          <Animated.View style={[tall ? s.fill : null, s.clip, { borderRadius: r }, ground(t), back]}>
            <View testID={testID} accessibilityHint={accessibilityHint} onLayout={(e) => { const v = e.nativeEvent.layout.height, w = e.nativeEvent.layout.width; if (w && Math.abs(w - wide) > 1) setWide(w); if (v && Math.abs(v - tall) > 0.5) grew(v); }} role={(tone === 'bad' ? 'alert' : 'status') as never} style={[s.box, tall ? s.free : null, { paddingHorizontal: pad, paddingVertical: top }]}>
              <Animated.View style={own}><Dot tone={tone} /></Animated.View>
              <Animated.View style={[s.words, words]}>
                <Swap k={says}><View style={beside && s.beside}>
                  <Text maxFontSizeMultiplier={1.4} style={[type, { fontWeight: '500' }, beside && { flexShrink: 1 }]}>{title}</Text>
                  {!!note && <Text maxFontSizeMultiplier={1.4} style={[type, { fontSize: 14, lineHeight: 20, marginTop: 1, color: t.look === 'filled' ? t.text : t.quiet }]}>{note}</Text>}
                  {!!action && <View style={beside ? s.next : s.row}><Press testID={within(testID, 'action')} give={0.03} radius={Math.min(t.radius, 14)} hitSlop={4} accessibilityRole="button" accessibilityLabel={action.label} onPress={action.onPress} style={[s.act, { backgroundColor: t.look === 'filled' ? t.surface : t.muted }]}><Text maxFontSizeMultiplier={1.4} style={[type, { fontSize: 15, fontWeight: '500' }]}>{action.label}</Text></Press></View>}
                </View></Swap>
              </Animated.View>
              {!!onClose && <Animated.View style={[words, { zIndex: 1 }]}><Press ref={cross} testID={within(testID, 'close')} radius={Math.min(t.radius, 14)} hitSlop={{ top: 7, bottom: 7, left: bare ? 28 : 20, right: 6 }} accessibilityRole="button" accessibilityLabel={t.words.close} onPress={onClose} style={s.close}><Sign d={SIGNS.cross} size={20} color={t.text} /></Press></Animated.View>}
            </View>
          </Animated.View>
          {!!into && <Animated.View style={[s.fly, flight]}><Dot tone={tone} /></Animated.View>}
        </>
      )}
    </Animated.View>
  );
}

const styles = roomy((r, h) => ({
  // Above the page, so the sign can fly over it.
  root: { zIndex: 1 },
  clip: { overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  box: { flexDirection: 'row', gap: r(10) },
  words: { flex: 1 },
  free: { position: 'absolute', left: 0, right: 0, top: 0 },
  over: { position: 'absolute' },
  // As tall as one line of the title, so both sit on the same middle.
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, alignItems: 'center', justifyContent: 'center' },
  fly: { position: 'absolute', start: 0, top: 0, pointerEvents: 'none' },
  row: { flexDirection: 'row', marginTop: r(10) },
  beside: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: r(12) },
  // The line keeps its height, so the button reaches into the padding above and below.
  next: { marginVertical: -7, marginEnd: r(-7) },
  act: { minHeight: h(36), paddingHorizontal: r(14), paddingVertical: r(6), justifyContent: 'center' },
  close: { width: 32, height: 32, margin: -5, alignItems: 'center', justifyContent: 'center' },
}));
