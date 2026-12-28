import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, useColorScheme, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle, Path } from 'react-native-svg';
import { useReducedMotion } from './calm';
import { within, type Fit } from './fit';
import { Inked, useRove } from './parts';
import { apart, ground, hem, light as lightOf, onColor, penOf, Press, roomOf, tallOf, tick, useTheme, webKeys, wordOf, type Look, type Theme, type ThemeValues } from './theme';
import { clearTimeout } from './web';
import { MEASURED, useWay } from './way';
import { Text, Whole } from './words';

export type ThemeChoice = 'light' | 'dark' | 'auto';
export type Scheme = 'light' | 'dark';
export type Accent = { id: string; /** Its name, read out. */ label: string; color: string };

type Props = Fit & {
  /** Keep it wherever your app keeps its settings. */
  value: ThemeChoice;
  onChange: (value: ThemeChoice) => void;
  /** The name of the group, read out. */
  label?: string;
  /** Three small screens, three words in one line, or one button that goes round them. */
  kind?: 'pictures' | 'words' | 'button';
  /** What your app changes in its theme by day and by night. Without them the other side is worked out from the theme around it. */
  light?: ThemeValues;
  dark?: ThemeValues;
  /** A row of colours below the pictures. */
  accents?: Accent[];
  accent?: string;
  onAccent?: (id: string) => void;
  /** Its ground. Without it, the one from your theme. */
  look?: Look;
};

/**
 * Light or dark, for what somebody chose. On `auto` it follows the phone, also while the app is open.
 * The keyboard and the questions of the system go along when you hand it to `Appearance.setColorScheme` as well. Give that
 * `unspecified` on auto, or it goes on saying what was chosen before.
 */
export function useScheme(choice: ThemeChoice): Scheme {
  const phone = useColorScheme();
  return choice === 'auto' ? (phone === 'dark' ? 'dark' : 'light') : choice;
}

const ALL: ThemeChoice[] = ['light', 'dark', 'auto'];
const WORD = { light: 'lightLook', dark: 'darkLook', auto: 'autoLook' } as const;
// What stands in for the side of your theme that nobody has handed over.
const DAY = { surface: '#ffffff', text: '#232322', quiet: '#65625e' };
const NIGHT = { surface: '#1d1d1f', text: '#f4f4f3', quiet: '#a6a6ae' };

/** The app by day and by night, with everything that is the same in both. */
function sidesOf(t: Theme, own: { light?: ThemeValues; dark?: ThemeValues }, accent?: string): Record<Scheme, Theme> {
  const make = (side: Scheme) => {
    const here = (lightOf(t.surface) < 0.2 ? 'dark' : 'light') === side, all = { ...t, ...(here ? null : side === 'dark' ? NIGHT : DAY), ...own[side], ...(accent ? { accent } : null) } as Theme;
    // A colour that is as dark as the night, or as light as the day, turns into that of the words.
    if (apart(all.accent, all.surface) < 1.35) all.accent = all.text;
    all.onAccent = accent || !own[side]?.onAccent ? onColor(all.accent, all.strict) : all.onAccent;
    return all;
  };
  return { light: make('light'), dark: make('dark') };
}

/** Light, dark, or as the phone has it. Inside a `ThemeSpread` the new colour runs out of what was pressed. */
export function ThemePicker({ value, onChange, label: own, kind = 'pictures', light, dark, accents, accent, onAccent, look, testID, accessibilityHint }: Props) {
  const t = useTheme(look), label = own ?? wordOf(t, 'looks'), way = useWay(), phone = useScheme('auto'), spread = useContext(Spread);
  const chosen = accents?.find((x) => x.id === accent)?.color, page = spread?.page;
  const sides = useMemo(() => {
    const two = sidesOf(t, { light, dark }, chosen);
    return page ? { light: { ...two.light, surface: page.light }, dark: { ...two.dark, surface: page.dark } } : two;
  }, [t, light, dark, chosen, page]);
  // The new colour needs a moment until it is everywhere. What was asked for stands here at once.
  const [asked, ask] = useState<{ want: ThemeChoice; /** Where the colour runs out of. */ from: ThemeChoice } | null>(null), now = asked?.want ?? value, [held, press] = useState<ThemeChoice | null>(null);
  const boxes = useRef<Partial<Record<ThemeChoice, Placed | null>>>({}), rove = useRove(ALL.length);
  const want = useRef(value), say = useRef(onChange);
  say.current = onChange;
  const schemeOf = (x: ThemeChoice) => (x === 'auto' ? phone : x);
  const round = kind === 'pictures' ? Math.min(20, Math.round(t.radius * 0.86)) : Math.min(22, t.radius);

  const choose = (next: ThemeChoice) => {
    if (next === now) return;
    tick();
    want.current = next;
    const to = schemeOf(next), box = boxes.current[kind === 'button' ? 'auto' : next];
    if (asked) {
      // This colour is on its way already. When it is there, it asks what is wanted by then.
      if (to === schemeOf(asked.want)) return ask({ ...asked, want: next });
      // Turned round before the app has changed: the colour goes back into where it came from.
      spread?.back();
      ask(null);
      if (next !== value) onChange(next);
      return;
    }
    if (!spread || !box || to === schemeOf(now)) { onChange(next); return; }
    ask({ want: next, from: next });
    spread.start({ box, color: sides[to].surface, round, then: () => { ask(null); say.current(want.current); } });
  };
  const go = (to: number) => choose(ALL[rove.go(to)]), here = ALL.indexOf(now);
  const keys = (x: ThemeChoice) => webKeys({ ' ': () => choose(x), ArrowRight: () => go(here + 1), ArrowDown: () => go(here + 1), ArrowLeft: () => go(here - 1), ArrowUp: () => go(here - 1), Home: () => go(0), End: () => go(ALL.length - 1) }, false, way);
  const radio = (x: ThemeChoice, i: number) => ({
    ref: rove.hold(i), testID: within(testID, x), tabIndex: (x === now ? 0 : -1) as 0 | -1, accessibilityRole: 'radio' as const, accessibilityLabel: wordOf(t, WORD[x]),
    accessibilityState: { checked: x === now }, 'aria-checked': x === now, onPress: () => choose(x), ...keys(x),
  });
  /** What was pressed takes the new colours first, and the page gets them from there. */
  const then = sides[schemeOf(now)];
  const dip = (x: ThemeChoice, on: boolean, style: StyleProp<ViewStyle>, face: React.ReactNode) => <Dip place={(el) => { boxes.current[x] = el; }} on={on} color={then.surface} style={[{ borderRadius: round }, style]}>{face}</Dip>;

  if (kind === 'button') {
    const size = tallOf(t, 'button'), disc = (color: string) => <Disc of={now} size={24} color={color} />;
    return (
      <Press testID={testID} accessibilityHint={accessibilityHint} accessibilityRole="button" accessibilityLabel={`${label}, ${wordOf(t, WORD[now])}`} give={0.06} radius={round} reach onPress={() => choose(ALL[(here + 1) % ALL.length])} style={[s.one, { width: size, height: size }, ground(t)]}>
        {disc(t.text)}
        {dip('auto', !!asked, s.one, disc(then.text))}
      </Press>
    );
  }
  // While the new colour is on its way nothing is marked. The mark stands around the new one when the page comes back.
  const at = asked ? -1 : here;
  const colours = accents && onAccent && <Accents all={accents} value={accent} onChange={onAccent} testID={within(testID, 'accent')} />;
  if (kind === 'words') {
    // With no ground around them the words stand in one line with what is above and below.
    const side = roomOf(t, 14), plain = t.look === 'plain', word = [s.word, { paddingHorizontal: side, gap: roomOf(t, 7) }];
    // Only the third word needs a sign: half and half. Three of them would look like something to tick.
    const face = (x: ThemeChoice, color: string) => <>{x === 'auto' && <Disc of="auto" size={16} color={color} />}<Name color={color}>{wordOf(t, WORD[x])}</Name></>;
    return (
      <View style={{ gap: roomOf(t, 16) }}>
        <Marked testID={testID} at={at} label={label} round={round} soft={plain} gap={roomOf(t, 4)} style={{ flexWrap: 'wrap', marginHorizontal: plain ? -side : 0 }}>
          {ALL.map((x, i) => (
            <Press key={x} {...radio(x, i)} radius={round} reach style={[word, { minHeight: tallOf(t, 44) }]}>
              {face(x, x === now ? t.text : t.quiet)}
              {dip(x, x === asked?.from, word, face(x, then.text))}
            </Press>
          ))}
        </Marked>
        {colours}
      </View>
    );
  }
  const gap = 5;
  return (
    <View style={{ gap: roomOf(t, 22) }}>
      <Marked testID={testID} at={at} label={label} round={round + gap} out={gap} tall={(w) => w * TALL} gap={roomOf(t, 16)} style={{ padding: gap }}>
        {ALL.map((x, i) => (
          <Press key={x} {...radio(x, i)} radius={round} veil="transparent" onPressIn={() => press(x)} onPressOut={() => press(null)} style={[s.choice, { gap: roomOf(t, 12) }]}>
            <View ref={(el) => { boxes.current[x] = el; }} collapsable={false} style={[s.screen, { borderRadius: round }]}><Screen of={x} on={x === now} held={x === held} sides={sides} phone={phone} round={round} /></View>
            <Name color={x === now ? t.text : t.quiet}>{wordOf(t, WORD[x])}</Name>
          </Press>
        ))}
      </Marked>
      {colours}
    </View>
  );
}

function Name({ color, children }: { color: string; children: string }) {
  const t = useTheme();
  return <Whole as={Inked} numberOfLines={1} maxFontSizeMultiplier={1.4} style={[s.name, { color, fontFamily: t.font }]}>{children}</Whole>;
}

/** A word or a button in the colours that come. It lies over the old one until the page has them too. */
function Dip({ place, on, color, style, children }: { /** Where it stands, for the page. */ place: (el: Placed | null) => void; on: boolean; color: string; style: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const v = useSharedValue(0), last = useRef(color), [there, stay] = useState(on);
  if (on) last.current = color;
  if (on && !there) stay(true);
  useEffect(() => { v.value = withTiming(on ? 1 : 0, { ...SOFT, duration: on ? 80 : 180 }, (yes) => { if (yes && !on) scheduleOnRN(stay, false); }); }, [on, v]);
  const look = useAnimatedStyle(() => ({ opacity: v.value }));
  return <View ref={place} aria-hidden collapsable={false} style={[StyleSheet.absoluteFill, s.off]}>{there && <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: last.current }, style, look]}>{children}</Animated.View>}</View>;
}

type Box = { x: number; y: number; w: number; h: number };
type MarkedProps = { at: number; label: string; round: number; /** A soft ground behind what is chosen, where there are no lines. */ soft?: boolean; /** How far the ring stands off. */ out?: number; /** How high the thing with the ring is, when there is a name below it. */ tall?: (wide: number) => number; gap: number; testID?: string; style?: StyleProp<ViewStyle>; children: React.ReactElement[] };
/** A radio group with one dark ring for all of it. The ring goes to what was chosen. */
function Marked({ at, label, round, soft, out = 0, tall, gap, testID, style, children }: MarkedProps) {
  const t = useTheme(), way = useWay();
  const [boxes, setBoxes] = useState<(Box | undefined)[]>([]), b = boxes[at];
  const x = useSharedValue(0), y = useSharedValue(0), w = useSharedValue(0), h = useSharedValue(0), seen = useSharedValue(0);
  useEffect(() => {
    if (!b) { seen.value = withTiming(0, { duration: 140 }); return; }
    const first = seen.value === 0;
    for (const [v, to] of [[x, b.x], [y, b.y], [w, b.w], [h, b.h]] as const) v.value = first ? to : withSpring(to, t.spring);
    seen.value = 1;
  }, [b?.x, b?.y, b?.w, b?.h, x, y, w, h, seen, t.spring]); // eslint-disable-line react-hooks/exhaustive-deps
  const frame = useAnimatedStyle(() => ({ opacity: seen.value, width: w.value + out * 2, height: h.value + out * 2, transform: [{ translateX: x.value - out }, { translateY: y.value - out }] }), [out]);
  return (
    <View testID={testID} accessibilityRole="radiogroup" accessibilityLabel={label} style={[s.group, { gap }, style]}>
      {/* Behind them, so on its way it never crosses what stands in them. */}
      <View aria-hidden style={[StyleSheet.absoluteFill, MEASURED, s.off]}><Animated.View style={[s.ring, { borderRadius: round }, soft ? { backgroundColor: t.muted } : hem(t.text, 2), frame]} /></View>
      {children.map((child, i) => (
        <View key={`${way}${child.key}`} style={tall ? s.cell : undefined} onLayout={(e) => { const n = e.nativeEvent.layout, is = { x: n.x, y: n.y, w: n.width, h: tall?.(n.width) ?? n.height }; setBoxes((l) => { const o = l[i]; if (o && o.x === is.x && o.y === is.y && o.w === is.w && o.h === is.h) return l; const c = [...l]; c[i] = is; return c; }); }}>{child}</View>
      ))}
    </View>
  );
}

/** How high a small screen is for its width. */
const TALL = 1.26;
/** It is drawn this wide and shown as wide as there is room. */
const WIDE = 108;
const SOFT = { reduceMotion: ReduceMotion.Never, duration: 160 };
// The same by day and by night, so a picture does not change while everything around it does.
const EDGE = '#80808047';

/** A small screen in your own colours, corners and letters. The one that is chosen is awake: its switch is on. */
function Screen({ of, on, held, sides, phone, round }: { of: ThemeChoice; on: boolean; /** A finger is on it. */ held: boolean; sides: Record<Scheme, Theme>; phone: Scheme; round: number }) {
  const calm = useReducedMotion(), way = useWay(), both = of === 'auto';
  /** Where the night begins, from 0 to 1. */
  const line = useSharedValue(0.5), wide = useSharedValue(WIDE), wake = useSharedValue(on ? 1 : 0), give = useSharedValue(0), was = useRef({ on, phone });
  useEffect(() => { give.value = withTiming(held ? 1 : 0, { duration: held ? 90 : 220 }); }, [held, give]);
  useEffect(() => {
    const { on: before, phone: old } = was.current;
    was.current = { on, phone };
    wake.value = calm ? withTiming(on ? 1 : 0, SOFT) : withSpring(on ? 1 : 0, { duration: 620, dampingRatio: 0.72 });
    // What the phone has now comes over all of it for a moment, then the two share it again.
    if (both && !calm && on && (!before || old !== phone)) line.value = withSequence(withTiming(phone === 'dark' ? 0 : 1, { duration: 260, easing: Easing.inOut(Easing.quad) }), withDelay(90, withSpring(0.5, { duration: 640, dampingRatio: 0.8 })));
  }, [on, phone, both, calm, wake, line]);
  // A window at the far edge that gets wider. What is in it stands at the same edge, so it stays where it is. In whole points:
  // half of one lets the day shine through along the line.
  const window = useAnimatedStyle(() => ({ width: wide.value - Math.round(line.value * wide.value) })), whole = useAnimatedStyle(() => ({ width: wide.value })), edge = way > 0 ? s.right : s.left;
  return (
    <View aria-hidden onLayout={(e) => { wide.value = e.nativeEvent.layout.width; }} style={[StyleSheet.absoluteFill, { borderRadius: round, overflow: 'hidden' }]}>
      <Scene c={sides[of === 'dark' ? 'dark' : 'light']} {...{ wake, give, wide }} />
      {both && <Animated.View style={[s.window, edge, window]}><Animated.View style={[s.window, edge, whole]}><Scene c={sides.dark} {...{ wake, give, wide }} /></Animated.View></Animated.View>}
      <View style={[StyleSheet.absoluteFill, { borderRadius: round, ...hem(EDGE, 1) }]} />
    </View>
  );
}

/** What is on it gives under a finger. Its edge does not, since the colour may run out from there. */
function Scene({ c, wake, give, wide }: { c: Theme; wake: SharedValue<number>; give: SharedValue<number>; wide: SharedValue<number> }) {
  const soft = useAnimatedStyle(() => ({ transform: [{ scale: (wide.value / WIDE) * (1 - give.value * 0.05) }] }));
  const bar = { height: 5, borderRadius: c.ends === 'sharp' ? 1 : 2.5 };
  return (
    <View style={[StyleSheet.absoluteFill, s.middle, { backgroundColor: c.surface }]}><Animated.View style={[s.scene, soft]}>
      <Text held maxFontSizeMultiplier={1} style={[s.letters, { color: c.text, fontFamily: c.font }]}>Aa</Text>
      <Row wake={wake} i={0}><View style={[bar, { width: '42%', backgroundColor: c.text }]} /><Tiny c={c} wake={wake} /></Row>
      <Row wake={wake} i={1}><View style={[bar, { width: '62%', backgroundColor: `${c.quiet}73` }]} /></Row>
      <View style={[s.main, { borderRadius: Math.min(11, c.radius * 0.46), backgroundColor: c.accent }]} />
    </Animated.View></View>
  );
}
/** The lines of a screen settle one after the other when it wakes. */
function Row({ wake, i, children }: { wake: SharedValue<number>; i: number; children: React.ReactNode }) {
  const far = useReducedMotion() ? 0 : 2.5 + i * 1.5;
  const look = useAnimatedStyle(() => ({ transform: [{ translateY: Math.sin(Math.min(1, Math.max(0, wake.value * 1.5 - i * 0.16)) * Math.PI) * far }] }), [wake, i, far]);
  return <Animated.View style={[s.row, look]}>{children}</Animated.View>;
}
function Tiny({ c, wake }: { c: Theme; wake: SharedValue<number> }) {
  const way = useWay(), full = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, wake.value)) })), knob = useAnimatedStyle(() => ({ transform: [{ translateX: way * 10 * wake.value }] }));
  return (
    <View style={[s.tiny, { backgroundColor: `${c.text}40` }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 7, backgroundColor: c.accent }, full]} />
      <Animated.View style={[s.knob, { backgroundColor: apart('#ffffff', c.accent) < 1.7 ? c.onAccent : '#ffffff' }, knob]} />
    </View>
  );
}

const Fill = Animated.createAnimatedComponent(Path), R = 8.5;
const PHASE = { light: 1, auto: 0, dark: -1 };
/** Empty by day, full by night, half of each on auto. The edge of the dark moves from one to the other. */
function Disc({ of, size, color }: { of: ThemeChoice; size: number; color: string }) {
  const t = useTheme(), k = useSharedValue(PHASE[of]);
  useEffect(() => { k.value = withSpring(PHASE[of], { ...t.spring, dampingRatio: 1 }); }, [of, k, t.spring]);
  const fill = useAnimatedProps(() => { const x = Math.max(-1, Math.min(1, k.value)); return { d: `M12 ${12 - R}A${R} ${R} 0 0 1 12 ${12 + R}A${Math.max(0.01, Math.abs(x) * R)} ${R} 0 0 ${x > 0 ? 0 : 1} 12 ${12 - R}Z` }; });
  return (
    <Svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Fill animatedProps={fill} fill={color} />
      <Circle cx={12} cy={12} r={R} stroke={color} strokeWidth={penOf(t, size)} />
    </Svg>
  );
}

function Accents({ all, value, onChange, testID }: { all: Accent[]; value?: string; onChange: (id: string) => void; testID?: string }) {
  const t = useTheme(), way = useWay(), at = all.findIndex((x) => x.id === value), rove = useRove(all.length);
  const choose = (i: number) => { if (i === at) return; tick(); onChange(all[i].id); };
  const go = (to: number) => choose(rove.go(to));
  return (
    <Marked testID={testID} at={at} label={wordOf(t, 'accent')} round={SPOT / 2 + 4} out={4} gap={roomOf(t, 18)} style={{ flexWrap: 'wrap', paddingHorizontal: 4 }}>
      {all.map((x, i) => (
        <Press key={x.id} ref={rove.hold(i)} testID={within(testID, x.id)} radius={SPOT / 2} reach give={0.08} tabIndex={i === Math.max(0, at) ? 0 : -1} accessibilityRole="radio" accessibilityLabel={x.label} accessibilityState={{ checked: i === at }} aria-checked={i === at} onPress={() => choose(i)} {...webKeys({ ' ': () => choose(i), ArrowRight: () => go(i + 1), ArrowDown: () => go(i + 1), ArrowLeft: () => go(i - 1), ArrowUp: () => go(i - 1), Home: () => go(0), End: () => go(all.length - 1) }, false, way)} style={[s.spot, { backgroundColor: x.color, ...(apart(x.color, t.surface) < 1.35 ? hem(`${t.text}66`, 1) : null) }]} />
      ))}
    </Marked>
  );
}
const SPOT = 28;

/** Something that can say where it stands. */
type Placed = { measureInWindow: (say: (x: number, y: number, w: number, h: number) => void) => void };
type Ask = { /** Where it starts. */ box: Placed; color: string; /** The corners of what was pressed. */ round: number; /** The app may change now, nobody sees it. */ then: () => void };
type Run = Omit<Ask, 'box'> & { id: number; at: Box; /** How far it has to go until everything is covered. */ far: number; /** Somebody has thought again. */ back?: boolean };
type Page = Record<Scheme, string>;
/** The frame lies a little over the edge of what was pressed. Both have the same colour, and nothing of the old one looks out between them. */
const LAP = 1;
const Spread = createContext<{ start: (ask: Ask) => void; back: () => void; page?: Page } | null>(null);

type SpreadProps = Fit & { children: React.ReactNode; /** The colour of your page, where that is not the `surface` of your theme. */ page?: Page };
/**
 * Put it around the app, inside the ThemeProvider. When a ThemePicker in it is pressed, the new ground runs out of the
 * picture until it covers everything. Only then the app changes, behind it, and comes through. So nothing is ever half
 * day and half night, and the moment in which every screen draws itself anew is not seen. It is one plain view that gets
 * larger: no picture of the screen is taken, and nothing in the app is there twice. A `Modal` of the system is a window of
 * its own: a picker in there needs one in there too.
 */
export function ThemeSpread({ children, page, testID }: SpreadProps) {
  const root = useRef<Placed>(null), ids = useRef(0), [runs, set] = useState<Run[]>([]);
  const start = useCallback(({ box, ...ask }: Ask) => {
    root.current?.measureInWindow((rx, ry, rw, rh) => box.measureInWindow((bx, by, bw, bh) => {
      const round = Math.max(0, ask.round - LAP), at = { x: bx - rx + LAP, y: by - ry + LAP, w: bw - LAP * 2, h: bh - LAP * 2 };
      // Up to the corner that is furthest away. The shape keeps its round corners while it grows, so it is measured from their middle.
      const dx = Math.max(at.x, rw - at.x - at.w) + round, dy = Math.max(at.y, rh - at.y - at.h) + round;
      set((l) => [...l, { ...ask, round, id: ids.current++, at, far: Math.hypot(dx, dy) - round + 2 }]);
    }));
  }, []);
  const back = useCallback(() => set((l) => l.map((x) => ({ ...x, back: true }))), []);
  return (
    <Spread.Provider value={useMemo(() => ({ start, back, page }), [start, back, page?.light, page?.dark]) /* eslint-disable-line react-hooks/exhaustive-deps */}>
      <View ref={root as React.Ref<any>} testID={testID} collapsable={false} style={s.spread}>
        {children}
        {runs.map((run) => <Wave key={run.id} run={run} gone={() => set((l) => l.filter((x) => x.id !== run.id))} />)}
      </View>
    </Spread.Provider>
  );
}

/**
 * One colour on its way: a frame around what was pressed. Its line gets wider until there is nothing else. Then the app
 * changes behind it, and the colour lifts: by now it is the ground of the page, so only what stands on it comes through.
 */
function Wave({ run, gone }: { run: Run; gone: () => void }) {
  const t = useTheme(), calm = useReducedMotion(), { at, far, round, color, back } = run;
  const front = useSharedValue(calm ? far : 0), seen = useSharedValue(calm ? 0 : 1), [turned, setTurned] = useState(false), day = useRef(t.surface), off = useRef(back);
  off.current = back;
  const turn = () => { if (off.current) return; setTurned(true); run.then(); };
  const leave = (yes?: boolean) => { 'worklet'; if (yes) scheduleOnRN(gone); };
  useEffect(() => {
    const end = (yes?: boolean) => { 'worklet'; if (yes) scheduleOnRN(turn); };
    // It runs out of the screen, so it does not slow down at the end.
    if (calm) seen.value = withTiming(1, SOFT, end);
    else front.value = withTiming(far, { duration: 340, easing: Easing.bezier(0.45, 0, 0.75, 0.8) }, end);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!back || turned) return;
    if (calm) seen.value = withTiming(0, SOFT, leave);
    else front.value = withTiming(0, { duration: 220, easing: Easing.out(Easing.quad) }, leave);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [back]);
  const fresh = t.surface !== day.current;
  useEffect(() => {
    if (!turned) return;
    // The app has the new colours: once they are drawn as well, it may be seen. One that does not change must not stay behind a wall.
    const id = setTimeout(() => { seen.value = withTiming(0, { ...SOFT, duration: 240 }, leave); }, fresh ? 34 : 400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turned, fresh]);
  // In whole points, or a browser cuts the line down to them and a gap opens around what was pressed.
  const look = useAnimatedStyle(() => { const k = Math.round(front.value); return { opacity: seen.value, left: at.x - k, top: at.y - k, width: at.w + k * 2, height: at.h + k * 2, borderRadius: round + k, borderWidth: k }; });
  const through = turned || back;
  return <View aria-hidden style={[StyleSheet.absoluteFill, MEASURED, { pointerEvents: through ? 'none' : 'box-none' }]}><Animated.View style={[{ position: 'absolute', borderColor: color, pointerEvents: through ? 'none' : 'auto' }, look]} /></View>;
}

const s = StyleSheet.create({
  // As large as the room it is given, or as what is in it.
  spread: { flexGrow: 1, flexShrink: 1, overflow: 'hidden' },
  one: { alignItems: 'center', justifyContent: 'center' },
  group: { flexDirection: 'row' },
  cell: { flex: 1, maxWidth: 132 },
  off: { pointerEvents: 'none' },
  ring: { position: 'absolute', left: 0, top: 0 },
  choice: { alignItems: 'center' },
  screen: { width: '100%', aspectRatio: 1 / TALL },
  name: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
  word: { flexDirection: 'row', alignItems: 'center' },
  window: { position: 'absolute', top: 0, bottom: 0, overflow: 'hidden' },
  left: { left: 0 },
  right: { right: 0 },
  // In the middle, so the scale leaves it there.
  middle: { alignItems: 'center', justifyContent: 'center' },
  scene: { width: WIDE, height: WIDE * TALL, flexShrink: 0, padding: 12, gap: 11 },
  letters: { fontSize: 23, lineHeight: 28, fontWeight: '600' },
  row: { minHeight: 5, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tiny: { width: 24, height: 14, borderRadius: 7, padding: 2 },
  knob: { width: 10, height: 10, borderRadius: 5 },
  main: { height: 24, marginTop: 'auto' },
  spot: { width: SPOT, height: SPOT, borderRadius: SPOT / 2 },
});
