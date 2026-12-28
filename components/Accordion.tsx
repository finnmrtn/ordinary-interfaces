import React, { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useReducedMotion } from './calm';
import { within, type Fit } from './fit';
import { Sign, SIGNS } from './parts';
import { card, penOf, Press, roomOf, roomy, rowType, tick, useTheme } from './theme';
import { Text, Whole } from './words';

type Item = { /** What stays the same when the list or the words change, so an open one stays open. Without it, that is the title. In a test id it stands in place of the number. */ id?: string; title: string; body: string };
type Props = Fit & { items: Item[]; /** The one that is open at the start. `null` for none. */ initial?: number | null; /** Someone opened or closed one: a place to count or to load. When another one closes for it, that is told first. Nothing is said for the one that is open at the start. */ onOpen?: (index: number, open: boolean) => void; /** Let several stay open. */ many?: boolean; /** Cards with air between, the same with only an outline, or one list with fine lines. Without it, what fits your theme. */ look?: 'cards' | 'outline' | 'lines'; /** What turns on the right. */ mark?: 'cross' | 'arrow' };

/** What tells one from the others: its id, or its title. The second one with the same title is the second. */
const namesOf = (items: Item[]) => { const seen = new Map<string, number>(); return items.map((x) => { const name = x.id ?? x.title, n = (seen.get(name) ?? 0) + 1; seen.set(name, n); return n > 1 ? `${name}/${n}` : name; }); };

export function Accordion({ items, initial = 0, onOpen, many = false, look: said, mark = 'cross', testID }: Props) {
  const theme = useTheme();
  const look = said ?? ({ filled: 'cards', outline: 'outline', plain: 'lines' } as const)[theme.look];
  const names = namesOf(items), next = useRef(0);
  const start = () => { const keys = names.map(() => next.current++); return { names, keys, open: initial === null || keys[initial] === undefined ? [] : [keys[initial]] }; };
  const [held, setList] = useState(start);
  let list = held;
  // The list is another one. What was open stays open wherever it stands now. With nothing left of the old list it starts anew.
  if (list.names.join('\n') !== names.join('\n')) {
    const was = list, long = names.length === was.names.length;
    // Without an id, one that stands in the same place with other words is still the same: Filters (2), Filters (3).
    const same = (i: number) => long && !items[i].id && !names.includes(was.names[i]);
    if (names.some((x) => was.names.includes(x)) || (names.length === 1 && same(0))) {
      const keys = names.map((x, i) => was.keys[was.names.indexOf(x)] ?? (same(i) ? was.keys[i] : next.current++));
      list = { names, keys, open: was.open.filter((x) => keys.includes(x)) };
    } else list = start();
    setList(list);
  }
  const { keys, open } = list, setOpen = (to: (open: number[]) => number[]) => setList((l) => ({ ...l, open: to(l.open) }));
  useEffect(() => {
    if (!many) setOpen((o) => (o.length > 1 ? o.slice(-1) : o));
  }, [many]);
  return (
    <View testID={testID} style={{ gap: roomOf(theme, look === 'lines' ? 0 : 6) }}>
      {items.map((item, i) => (
        <Row
          key={keys[i]}
          testID={within(testID, item.id ?? i)}
          item={item}
          open={open.includes(keys[i])}
          look={look}
          last={i === items.length - 1}
          mark={mark}
          onPress={() => {
            const me = keys[i], on = !open.includes(me);
            tick();
            setOpen(() => (!on ? open.filter((x) => x !== me) : many ? [...open, me] : [me]));
            if (on && !many) open.forEach((x) => onOpen?.(keys.indexOf(x), false));
            onOpen?.(i, on);
          }}
        />
      ))}
    </View>
  );
}

function Row({ testID, item, open, look, last, mark, onPress }: { testID?: string; item: Item; open: boolean; look: 'cards' | 'outline' | 'lines'; last: boolean; mark: 'cross' | 'arrow'; onPress: () => void }) {
  const t = useTheme(look === 'cards' ? 'filled' : 'outline');
  const s = styles(t);
  const line = look === 'lines';
  // Very round corners need more room at the sides. In a list of lines the words start where everything else starts.
  const r = Math.min(t.radius, 26), pad = roomOf(t, line ? 12 : Math.max(16, Math.min(Math.round(r * 0.75), 20)));
  const [height, setHeight] = useState(0), was = useRef(open);
  const p = useSharedValue(open ? 1 : 0), down = useSharedValue(0), calm = useReducedMotion(), seen = useSharedValue(1);

  useEffect(() => {
    p.value = withSpring(open ? 1 : 0, t.spring);
    // With less movement the room is there at once and the text fades in.
    if (calm && was.current !== open) { seen.value = open ? 0 : 1; seen.value = withTiming(1, { duration: 160, reduceMotion: ReduceMotion.Never }); }
    was.current = open;
  }, [open, p, calm, seen, t.spring]);

  // The text stays where it is. Only the edge below it moves.
  const body = useAnimatedStyle(() => ({ height: height ? Math.max(0, p.value * height) : open ? undefined : 0, opacity: seen.value * Math.min(1, Math.max(0, p.value * 1.25 - 0.2)) }));
  // Under a finger the mark already starts to turn. Let go somewhere else and it turns back.
  const lean = useDerivedValue(() => p.value + down.value * (open ? -0.12 : 0.12));
  const bar = useAnimatedStyle(() => ({ transform: [{ rotate: `${90 - lean.value * 90}deg` }] }));
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${lean.value * 180}deg` }] }));

  return (
    <View style={line ? { borderBottomWidth: last ? 0 : 1, borderColor: `${t.text}14` } : [s.row, { borderRadius: r }, card(t)]}>
      <Press testID={testID} inset radius={line ? Math.min(t.radius, 12) : r} accessibilityRole="button" accessibilityState={{ expanded: open }} aria-expanded={open} onPress={onPress} onPressIn={() => { down.value = withTiming(1, { duration: 90 }); }} onPressOut={() => { down.value = withSpring(0, t.spring); }} style={[s.head, { paddingHorizontal: pad }, line && s.wider]}>
        <Whole style={[s.title, rowType(t, 22), { color: t.text, fontFamily: t.font }]}>{item.title}</Whole>
        {mark === 'arrow' ? <Animated.View style={[s.mark, turn, line && s.flush]}><Sign d={SIGNS.down} size={22} color={t.text} /></Animated.View> : <View style={[s.mark, s.icon, t.rowText.size !== 16 && { height: rowType(t, 22).lineHeight * t.grown }]}>
          <View style={[s.bar, { height: penOf(t, 22, SIGNS.plus, undefined, 22), backgroundColor: t.text }]} />
          <Animated.View style={[s.bar, { height: penOf(t, 22, SIGNS.plus, undefined, 22), backgroundColor: t.text }, bar]} />
        </View>}
      </Press>
      <Animated.View
        style={[{ overflow: 'hidden' }, body]}
        // Closed answers are out of the tab order too, links inside them included.
        {...(Platform.OS === 'web' ? { inert: !open } : {})}
        aria-hidden={!open}
        accessibilityElementsHidden={!open}
        importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      >
        <View style={[s.body, !!height && s.free, { paddingHorizontal: line ? 0 : pad }]} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
          <Text testID={within(testID, 'body')} style={[s.text, { color: t.quiet, fontFamily: t.font }]}>{item.body}</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = roomy((r, h, g) => ({
  row: { overflow: 'hidden' },
  head: { minHeight: h(52), paddingVertical: r(15), flexDirection: 'row', justifyContent: 'space-between' },
  mark: { marginStart: r(16) },
  // The veil reaches out to both sides, the words do not.
  wider: { marginHorizontal: -r(12) },
  title: { flexShrink: 1 },
  // An arrow leaves air in its box. Without this it stops short of the line above it.
  flush: { marginEnd: -5 },
  // As tall as a line of text, so the mark sits on the first line of a long question.
  icon: { width: 14, height: 22 + g(22), justifyContent: 'center' },
  bar: { position: 'absolute', width: 14, height: 1.75, borderRadius: 1 },
  body: { paddingBottom: r(18) },
  free: { position: 'absolute', left: 0, right: 0, top: 0 },
  text: { fontSize: 15, lineHeight: 22 },
}));
