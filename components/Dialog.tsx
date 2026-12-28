import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Modal, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Button } from './Button';
import { useReducedMotion } from './calm';
import { within, type Fit } from './fit';
import { escapes, FADE, holder, LEAVE, pressed, Shell, Turn, Typing, useAside, useBack, useClosed, useHeldPage, useLift, useOpened, useOrigin, useTurn } from './layer';
import { Pulls } from './over';
import { MEASURED } from './way';
import { Around, corner, lost, useEscape } from './popup';
import { dimOf, roomOf, roomy, useTheme, useTwice } from './theme';
import type { HTMLElement } from './web';
import { Text, Whole } from './words';

export type DialogAction = { /** Its test id is the one of the dialog with this behind it. Without it, its place: 0, 1, 2. */ id?: string; /** The whole test id, taken as it is, for tests you have already. */ testID?: string; label: string; onPress: () => void; kind?: 'main' | 'quiet' | 'danger'; busy?: boolean; busyLabel?: string; disabled?: boolean; /** Has the focus when it opens. */ first?: boolean };
type Props = Fit & {
  open: boolean;
  /** Escape, a press outside, Android's back. */
  onClose: () => void;
  /** Once, when it is really gone. */
  onClosed?: () => void;
  title: string;
  /** A text is set for you. Long content scrolls, the title and the buttons stay. Give it a `key` and change it, and the next step comes in. */
  children?: React.ReactNode;
  /** At most two or three. The one people came for goes last. */
  actions?: DialogAction[];
  /** In the middle, or at the bottom where a thumb is. There it is a sheet: it comes up from below, in its own size. */
  place?: 'middle' | 'bottom';
  width?: number;
  /** What stays free on both sides of it on a small screen. At the bottom, below it as well. */
  inset?: number;
  /** Has to be answered. A press outside, Escape and Android's back do nothing. */
  must?: boolean;
  role?: 'dialog' | 'alertdialog';
  /** The button it grows out of, or a view around it. A browser finds the one that was pressed by itself. */
  from?: React.RefObject<any>;
  /** Stays in the view it stands in, as its last child, and leaves the rest of the screen alone. */
  inside?: boolean;
  /** It always has a window of its own, over tab bars and headers, unless it is `inside`. You may say it, as on a Sheet. */
  over?: true;
};
const web = Platform.OS === 'web';
/** What still stands below the edge is not to be seen, and cannot be scrolled to. */
const CUT = { overflow: (web ? 'clip' : 'hidden') as 'hidden' };
const NONE = { head: -1, body: -1, foot: -1, wide: -1 };

/** A question over the screen. In the middle it grows out of the button that asked for it, and goes back into it. */
export function Dialog({ open, onClose, title, children, actions = [], place = 'middle', width = 400, inset = 12, must, role = 'dialog', from, inside, onClosed, testID, accessibilityHint }: Props) {
  const t = useTheme(), still = useReducedMotion();
  const s = styles(t);
  const win = useWindowDimensions();
  const id = useId().replace(/:/g, '');
  const stage = useRef<any>(null), panel = useRef<any>(null), foot = useRef<any>(null), before = useRef<ReturnType<typeof holder>>(undefined);
  const [there, setThere] = useState(open);
  if (open && !there) { if (web) before.current = holder(); setThere(true); }
  // Open from the start: it is simply there, and takes the focus from nobody.
  const born = useRef(open), loose = useRef(open); // its page was never held, and is not on its way out either
  const [own, setOwn] = useState({ w: 0, h: 0 }), room = inside ? own : { w: win.width, h: win.height };
  const lift = useLift(stage, open);
  useOpened(open, stage);
  useClosed(there, onClosed);
  // Every way out but the buttons. One that has to be answered stays, and nothing behind it hears of it.
  const twice = useTwice(), out = (e?: unknown) => { if (!must && !twice(e)) onClose(); };
  useBack(!!inside && open, out);
  useEscape(open && !born.current, out, stage);
  // How tall its parts are: the title, what is in between, the buttons.
  const [part, setPart] = useState(NONE);
  // Opened again in the very moment it was gone, it was not gone. So that is settled here, where `open` is the newest there is.
  const [left, setLeft] = useState(false);
  if (left) { setLeft(false); if (!open) { setThere(false); setPart(NONE); } }

  const low = place === 'bottom', edge = low ? inset : inside ? 12 : 24, wide = Math.min(width, room.w - inset * 2);
  const free = room.h - lift, most = free - edge * 2, has = !!children && typeof children !== 'boolean';
  // What was measured before the room had its width does not count.
  const known = room.h > 0 && Math.abs(part.wide - wide) < 1 && part.head >= 0 && (!has || part.body >= 0) && (!actions.length || part.foot >= 0);
  const full = part.head + (has ? part.body : 0) + (actions.length ? part.foot : 0), tall = Math.min(full, most), more = full > most + 1;
  // In the middle it stands on the line where it came to rest first. The next step grows upwards from there, so the buttons stay under the thumb.
  const stood = useRef({ free: 0, tall: 0 });
  if (known && stood.current.free !== free) stood.current = { free, tall };
  const line = low ? free - edge : Math.min(free - edge, Math.max((free + stood.current.tall) / 2, tall + edge));

  const p = useSharedValue(open ? 1 : 0), h = useSharedValue(0), base = useSharedValue(0);
  const origin = useOrigin(stage, from), { take, again, hide, drop } = origin;
  const [calm, setCalm] = useState({ x: 0, y: 24 });
  const rest = useDerivedValue(() => ({ x: (room.w - wide) / 2, y: base.value - h.value, w: wide, h: h.value }));
  useLayoutEffect(() => {
    if (!there || !known) return;
    const set = (v: typeof h, n: number) => { v.value = h.value && !still ? withSpring(n, t.spring) : n; };
    set(base, line);
    set(h, tall);
  }, [there, known, tall, line, h, base, still, t.spring]);

  useLayoutEffect(() => { if (there) return; drop(); h.value = 0; stood.current = { free: 0, tall: 0 }; born.current = loose.current = false; }, [there, drop, h]);
  useLayoutEffect(() => {
    if (!there || !known) return;
    const gone = () => setLeft(true);
    if (open) {
      if (born.current) return;
      const go = () => { p.value = still ? withTiming(1, FADE) : withSpring(1, t.spring); requestAnimationFrame(() => requestAnimationFrame(hide)); };
      if (still || low || p.value > 0.01) return go();
      const at = pressed();
      setCalm(at ? { x: (at.x - win.width / 2) * 0.08, y: (at.y - win.height / 2) * 0.08 } : { x: 0, y: 24 });
      take(go, (room.w - wide) / 2, line, foot);
    } else {
      born.current = false;
      const back = () => { p.value = still ? withTiming(0, FADE, (end) => { if (end) scheduleOnRN(gone); }) : withSpring(0, LEAVE, (end) => { if (end) scheduleOnRN(gone); }); };
      if (still || low) back(); else again(back);
    }
  }, [open, there, known]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!there || !open || !web || born.current) return;
    const lead = actions.findIndex((a) => a.first);
    const el = panel.current as HTMLElement | null;
    const go = lead >= 0 ? foot.current?.querySelectorAll('[role=button],button')[lead] : el?.querySelector('input,textarea') ?? el;
    if (before.current) before.current.take(go);
    else go?.focus({ preventScroll: true });
    // Opened again while it was still on its way out counts as well: it takes the focus once more.
  }, [there, open]); // eslint-disable-line react-hooks/exhaustive-deps
  useHeldPage(there && !inside && !loose.current);
  // Whoever had the focus gets it back, unless it already went somewhere else. Open from the start nobody had it, so it goes to the button it opens from.
  useEffect(() => {
    if (!web || !there) return;
    return () => {
      if (!(before.current ?? { lost }).lost()) return;
      if (before.current) before.current.give(); else ((from?.current as HTMLElement | null)?.querySelector?.('button,[role=button]') as HTMLElement | null)?.focus({ preventScroll: true });
    };
  }, [there]);
  useAside(stage, there && !inside, open);
  useLayoutEffect(() => {
    if (!web || !there || !inside || !open) return;
    const root = stage.current as HTMLElement, rest = (Array.from(root.parentElement?.children ?? []) as HTMLElement[]).filter((x) => x !== root && !x.hasAttribute('inert'));
    rest.forEach((x) => x.setAttribute('inert', ''));
    return () => rest.forEach((x) => x.removeAttribute('inert'));
  }, [there, open, inside]);

  const dim = dimOf(t, 0.42), shade = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, p.value)) * dim }));
  const size = (k: 'head' | 'body' | 'foot') => (n: number, w?: number) => setPart((o) => (Math.abs(o[k] - n) < 0.5 && (w === undefined || Math.abs(o.wide - w) < 0.5) ? o : { ...o, [k]: n, wide: w ?? o.wide }));
  const names = useTurn(title, title, panel, !there), steps = useTurn(children, React.isValidElement(children) ? children.key : null, panel, !there);
  // Two short words fit next to each other. Longer ones go on top of each other, the main one first.
  const half = wide < 340 ? 11 : 15, pile = actions.length > 2 || (actions.length > 1 && actions.some((a) => a.label.length > half));
  if (!there) return null;

  const layer = (
    <View ref={stage} style={[StyleSheet.absoluteFill, MEASURED, low && CUT]} pointerEvents={open ? 'auto' : 'none'} onLayout={inside ? (e) => { const { width: w, height } = e.nativeEvent.layout; setOwn((o) => (o.w === w && o.h === height ? o : { w, h: height })); } : undefined} {...escapes(stage, out)}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: t.shade }, shade]} />
      <Around testID={within(testID, 'outside')} onPress={must ? undefined : out} />
      <Shell
        ref={panel}
        testID={testID}
        accessibilityHint={accessibilityHint}
        origin={origin}
        p={p}
        rest={rest}
        round={t.corner ?? corner(t, 14)}
        low={low && !inset ? 0 : undefined}
        calm={low ? { x: 0, y: tall + edge + lift + 12 } : calm}
        whole={low}
        still={still}
        role={role as never}
        aria-modal={inside ? undefined : true}
        aria-labelledby={`${id}-t`}
        accessibilityViewIsModal
        onAccessibilityEscape={out}
        {...(web ? ({ tabIndex: -1 } as object) : {})}
      >
        {/* Inside a page it is no heading of that page. The panel is named after it all the same. */}
        <View style={s.fix} onLayout={(e) => size('head')(e.nativeEvent.layout.height, e.nativeEvent.layout.width)}>
          {names.all.map((x) => <Turn key={x.n} out={x.out} first={x.first} back={steps.back} style={x.out ? s.out : undefined}><Whole nativeID={x.out ? undefined : `${id}-t`} accessibilityRole={inside ? undefined : 'header'} maxFontSizeMultiplier={1.4} style={[s.title, { fontSize: t.titleText.size, lineHeight: Math.round(t.titleText.size * 1.3), fontWeight: t.titleText.weight }, { color: t.text, fontFamily: t.font }]}>{x.node}</Whole></Turn>)}
        </View>
        {has && (
          <View style={s.body}>
            {steps.all.map((x) => (
              <Turn key={x.n} out={x.out} first={x.first} back={steps.back} style={x.out ? s.out : s.step}>
                <Typing
                  ground={t.surface}
                  contentContainerStyle={{ paddingHorizontal: roomOf(t, 24), paddingTop: 1, paddingBottom: roomOf(t, actions.length ? 1 : 24) }}
                  scrollEnabled={more}
                  bounces={false}
                  keyboardShouldPersistTaps="handled"
                  onContentSizeChange={x.out ? undefined : (_, all) => size('body')(all)}
                  {...(web && more ? ({ tabIndex: 0, role: 'group', 'aria-label': title } as object) : {})}
                >
                  {typeof x.node === 'string' ? <Text maxFontSizeMultiplier={1.4} style={[s.text, { color: t.quiet, fontFamily: t.font }]}>{x.node}</Text> : x.node}
                </Typing>
              </Turn>
            ))}
          </View>
        )}
        {!!actions.length && (
          <View ref={foot} onLayout={(e) => size('foot')(e.nativeEvent.layout.height)} style={[s.fix, s.foot, { flexDirection: pile ? 'column-reverse' : 'row' }]}>
            {/* From one step to the next a button keeps its place. Only its words roll on. */}
            {actions.map(({ first, kind, id: name, testID: own, ...a }, i) => <View key={i} style={pile ? undefined : { flex: 1 }}><Button testID={own ?? within(testID, name ?? i)} {...a} busyLabel={a.busyLabel ?? (a.busy || a.label.length > half ? undefined : a.label)} kind={kind ?? (i === actions.length - 1 ? 'main' : 'quiet')} /></View>)}
          </View>
        )}
      </Shell>
    </View>
  );
  if (inside) return layer;
  return <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={out}><Pulls>{layer}</Pulls></Modal>;
}

const styles = roomy((r) => ({
  fix: { flexShrink: 0 },
  body: { flexShrink: 1, minHeight: 0 },
  step: { flexShrink: 1, minHeight: 0 },
  out: { position: 'absolute', left: 0, right: 0, top: 0 },
  title: { letterSpacing: -0.3, paddingHorizontal: r(24), paddingTop: r(22), paddingBottom: r(8) },
  text: { fontSize: 16, lineHeight: 23 },
  foot: { gap: r(8), padding: r(14), paddingTop: r(20), marginTop: 'auto' },
}));
