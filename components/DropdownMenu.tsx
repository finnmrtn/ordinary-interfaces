import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolateColor, ReduceMotion, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useReducedMotion } from './calm';
import { within, type Fit } from './fit';
import { pointing, Sign } from './parts';
import { floats, keyed, Popup, rimOf, Rows, Trigger, useHold, useOpener, type Hand, type Row } from './popup';
import { Press, roomy, tick, useTheme, wordOf } from './theme';
import { useWay } from './way';
import { AnimatedText } from './words';

export type MenuItem = { /** For the test id. Without it, its place: `0`, or `2-1` one level deeper. */ id?: string; label: string; note?: string; icon?: string; /** Instead of a sign, 32 wide, such as a face. */ pic?: React.ReactNode; /** Shown on the right, where there is a keyboard. You listen for them yourself. */ keys?: string; /** On or off, with a tick. The menu stays open. */ on?: boolean; /** One of several, so the tick moves and the menu closes. */ one?: boolean; danger?: boolean; disabled?: boolean; group?: string; /** A thin line above it. */ line?: boolean; /** One level deeper. It opens in the same place. */ items?: MenuItem[]; onPress?: () => void };
type Props = Fit & { items: MenuItem[]; /** What the menu is, and the words on the button. Say the picked one here and its words travel between the list and the button. */ label: string; small?: boolean; /** Your own button. */ children?: (show: () => void, open: boolean) => React.ReactNode; /** No button: the list is always there, where a page has room for it. */ fixed?: boolean; align?: 'start' | 'center' | 'end'; side?: 'bottom' | 'top'; width?: number };
type Step = { i: number; /** Where its words stood, so they find the way back. */ y: number };
type Way = { n: number; path: Step[]; way: -1 | 0 | 1; start: number; old?: Step[] };
const HEAD = 44, PAD = 6, /** How far from the side a level comes. */ SIDE = 18, nop = () => {};
const first: Way = { n: 0, path: [], way: 0, start: -1 };

/** A button that becomes a list of actions, and the list becomes the button again. What lies deeper opens in place, so there is no second panel to aim for. */
export function DropdownMenu({ items, label, small, children, fixed, align = 'start', side, width, testID, accessibilityHint }: Props) {
  const t = useTheme(), calm = useReducedMotion();
  const s = styles(t);
  const [open, setOpen] = useState(false);
  const [at, go] = useState<Way>(first);
  const [mark, setMark] = useState<number | null>(null);
  const [took, take] = useState<{ id: string; label: string; y: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const hides = useSharedValue(0);
  const anchor = useOpener(open, 'menu'), hand = useRef<Hand | null>(null);
  // Hold the button, slide down and let go on the one you want, or press twice. Both work.
  const { gesture, held } = useHold({ box: anchor, hand, ms: 260, mouse: true, onLift: () => show(), onLeave: () => setOpen(false) });
  // While it folds back it says what it said when it was pressed. Only a tick still moves.
  const said = useRef(items), told = open || fixed || took ? items : said.current;
  if (open) said.current = items;
  const inside = (path: Step[]) => path.reduce<{ list: MenuItem[]; title: string }>(({ list }, { i }) => ({ list: list[i]?.items ?? [], title: list[i]?.label ?? '' }), { list: told, title: '' });
  const show = () => { if (open) return; tick(); go(first); setMark(null); take(null); setBusy(true); setOpen(true); };
  useEffect(() => { if (open) return; const id = setTimeout(() => setBusy(false), 260); return () => clearTimeout(id); }, [open]);
  const down = (r: Row, y: number, byKey: boolean) => { tick('step'); go((o) => ({ n: o.n + 1, path: [...o.path, { i: +r.id, y }], way: 1, start: byKey ? 0 : -1, old: o.path })); };
  const back = (byKey: boolean) => { if (!at.path.length) return; tick('step'); go((o) => ({ n: o.n + 1, path: o.path.slice(0, -1), way: -1, start: byKey ? o.path[o.path.length - 1].i : -1, old: o.path })); };
  const pick = (r: Row, y = 0) => {
    const it = inside(at.path).list[+r.id];
    tick();
    if (!fixed && (it.on === undefined || it.one)) { if (it.one) take({ id: r.id, label: r.label, y }); setOpen(false); }
    it.onPress?.();
    // Always there, it goes back up by itself, once the tick has arrived.
    if (fixed && it.one && at.path.length) setTimeout(() => back(false), 260);
  };

  const level = (path: Step[], gone: boolean) => {
    const { list, title } = inside(path), from = at.way < 0 && !gone && !calm ? at.old?.[at.old.length - 1] : undefined, signs = list.some((i) => i.icon || i.pic);
    // The words that go from one level to the other are there the whole way. So they start exactly where they were, also while their level still comes from the side.
    return (
      <Level key={gone ? `o${at.n}` : at.n} way={at.way} gone={gone} calm={calm}>
        {(v) => <>
        {!!path.length && <Title testID={gone ? undefined : within(testID, 'back')} gone={gone && at.way < 0 && !calm} fade={gone ? undefined : v} from={at.way > 0 && !gone && !calm ? { y: path[path.length - 1].y + (path.length > 1 ? HEAD : 0) - HEAD / 2, x: (inside(at.old ?? []).list.some((i) => i.icon) ? 13 : -17) - SIDE } : undefined} onPress={() => back(false)}>{title}</Title>}
        <Rows
          testID={gone ? undefined : testID}
          role="menu"
          fade={gone ? undefined : v}
          hand={gone || fixed ? undefined : hand}
          rest={fixed && !at.n}
          label={title || label}
          start={gone ? -1 : at.start}
          taken={!gone && !open && took ? took.id : undefined}
          left={gone && at.way > 0 && !calm ? String(at.path[at.path.length - 1].i) : undefined}
          passed={at.way > 0 && !gone && !calm ? path[path.length - 1].y - (path.length > 1 ? 0 : HEAD) : undefined}
          comes={from && { id: String(from.i), from: HEAD / 2 - from.y - (path.length ? HEAD : 0), x: (signs ? -13 : 17) + SIDE }}
          ticks={list.some((i) => i.on !== undefined)}
          rows={list.map((i, n) => ({ ...i, id: String(n), test: i.id ?? [...path.map((x) => x.i), n].join('-'), end: keyed() ? i.keys : undefined, deeper: !!i.items }))}
          onMark={path.length ? undefined : setMark}
          onPick={pick}
          onDeeper={down}
          onBack={back}
        />
        </>}
      </Level>
    );
  };
  const levels = <View>{at.old && level(at.old, true)}{level(at.path, false)}</View>;

  // The button says what is picked, so its words are the words of that row.
  const now = items.find((i) => i.on && i.one && i.label === label), signs = items.some((i) => i.icon && !i.pic);
  const mine = took ? took.label === label : !!now && !at.path.length;
  const land = mine ? { x: PAD + rimOf(t) + (now?.pic || !signs ? 0 : 30), y: PAD + (took ? took.y : mark ?? 22), air: now?.pic ? 8 : undefined } : undefined;
  const away = useAnimatedStyle(() => ({ opacity: 1 - hides.value }));
  const face = (press: () => void, still: boolean) => (children ? children(press, open) : <Trigger testID={testID} accessibilityHint={accessibilityHint} label={label} pic={now?.pic} small={small} arrow still={still} onPress={press} />);
  if (fixed) return <Fixed testID={testID} width={width}>{levels}</Fixed>;
  return (
    <View style={s.around}>
      <GestureDetector gesture={gesture} touchAction="pan-y"><View ref={anchor} collapsable={false} style={{ flexShrink: 1 }}>
        <Animated.View style={away}>{face(show, busy)}</Animated.View>
        <Popup testID={testID} open={open} onClose={() => { if (!held.current) setOpen(false); }} anchor={anchor} label={label} role="none" align={align} side={side} width={width} pad={PAD} cover hides={hides} from={face(nop, true)} land={land} over={now && !side ? PAD + (mark ?? 22) : undefined}>
          {levels}
        </Popup>
      </View></GestureDetector>
    </View>
  );
}

const BACK = pointing('M14.500 6.500L9 12l5.500 5.500');
/** One level of the menu. The old one makes room while the next one comes. */
function Level({ way, gone, calm, children }: { way: number; gone: boolean; calm: boolean; children: (v: SharedValue<number>) => React.ReactNode }) {
  const t = useTheme(), run = useWay();
  const s = styles(t);
  const v = useSharedValue(gone || !way ? 1 : 0);
  useEffect(() => { v.value = calm ? withTiming(gone ? 0 : 1, { duration: gone ? 100 : 200, reduceMotion: ReduceMotion.Never }) : gone ? withTiming(0, { duration: 60 }) : withSpring(1, t.spring); }, [gone, calm, v, t.spring]);
  const style = useAnimatedStyle(() => ({ opacity: gone ? v.value : 1, transform: [{ translateX: calm ? 0 : run * (1 - v.value) * way * (gone ? -14 : SIDE) }] }));
  return <Animated.View aria-hidden={gone} style={[gone && s.gone, style]}>{children(v)}</Animated.View>;
}

/** The row you pressed becomes the title of what lies in it, and the way back. */
function Title({ testID, from, gone, fade, onPress, children }: { testID?: string; from?: { x: number; y: number }; gone?: boolean; /** The level it comes with, when it has nowhere to come from itself. */ fade?: SharedValue<number>; onPress: () => void; children: string }) {
  const t = useTheme(), way = useWay();
  const s = styles(t);
  const v = useSharedValue(from ? 0 : 1);
  useEffect(() => { v.value = withSpring(1, t.spring); }, [v, t.spring]);
  const fly = useAnimatedStyle(() => ({ transform: [{ translateX: way * (1 - v.value) * (from?.x ?? 0) }, { translateY: (1 - v.value) * (from?.y ?? 0) }, { scale: 1 + (1 - v.value) * 0.143 }] }));
  const ink = useAnimatedStyle(() => ({ color: interpolateColor(Math.min(1, v.value), [0, 1], [t.text, t.quiet]) }));
  const sign = useAnimatedStyle(() => ({ opacity: Math.max(0, v.value * 2 - 1) }));
  const alone = !from;
  const all = useAnimatedStyle(() => ({ opacity: alone && fade ? Math.max(0, Math.min(1, fade.value * 2 - 0.6)) : 1 }));
  return (
    <Animated.View style={all}><Press testID={testID} inset radius={Math.max(4, t.radius - 6)} tabIndex={-1} accessibilityRole="button" accessibilityLabel={wordOf(t, 'back', String(children))} onPress={onPress} style={[s.back, { paddingStart: rimOf(t) - 7, paddingEnd: rimOf(t) }, gone && { opacity: 0 }]}>
      <Animated.View style={sign}><Sign d={BACK} size={20} color={t.quiet} /></Animated.View>
      <Animated.View style={[{ flexShrink: 1, transformOrigin: (way > 0 ? '0% 50%' : '100% 50%') as never }, fly]}><AnimatedText maxFontSizeMultiplier={1.4} style={[{ fontSize: 14, fontWeight: '500', fontFamily: t.font }, ink]}>{children}</AnimatedText></Animated.View>
    </Press></Animated.View>
  );
}

/** The list without a button. It takes the height of the next level softly. */
function Fixed({ testID, width, children }: { testID?: string; width?: number; children: React.ReactNode }) {
  const t = useTheme();
  const h = useSharedValue(0);
  const high = useAnimatedStyle(() => ({ height: h.value || undefined }));
  return (
    <View testID={testID} style={[floats(t), { width, maxWidth: '100%', borderRadius: t.radius }]}>
      <Animated.View style={[{ overflow: 'hidden', borderRadius: t.radius }, high]}>
        <View onLayout={(e) => { const x = e.nativeEvent.layout.height; h.value = h.value ? withSpring(x, t.spring) : x; }} style={{ padding: PAD }}>{children}</View>
      </Animated.View>
    </View>
  );
}

const styles = roomy((r) => ({
  // As wide as its button in a column, in the middle of a row.
  around: { flexDirection: 'row' },
  gone: { position: 'absolute', left: 0, right: 0, top: 0, pointerEvents: 'none' },
  back: { minHeight: HEAD, flexDirection: 'row', justifyContent: 'flex-start', alignItems: 'center', gap: r(4) },
}));
