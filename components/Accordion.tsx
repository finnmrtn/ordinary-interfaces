import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Sign, SIGNS } from './parts';
import { card, Press, tick, useTheme } from './theme';

type Item = { title: string; body: string };
type Props = { items: Item[]; initial?: number | null; /** Let several stay open. */ many?: boolean; /** Cards with air between, the same with only an outline, or one list with fine lines. Without it, what fits your theme. */ look?: 'cards' | 'outline' | 'lines'; /** What turns on the right. */ mark?: 'cross' | 'arrow' };

export function Accordion({ items, initial = 0, many = false, look: said, mark = 'cross' }: Props) {
  const theme = useTheme();
  const look = said ?? ({ filled: 'cards', outline: 'outline', plain: 'lines' } as const)[theme.look];
  const [open, setOpen] = useState<number[]>(initial === null ? [] : [initial]);
  useEffect(() => {
    if (!many) setOpen((o) => o.slice(-1));
  }, [many]);
  return (
    <View style={{ gap: look === 'lines' ? 0 : 6 }}>
      {items.map((item, i) => (
        <Row
          key={i}
          item={item}
          open={open.includes(i)}
          look={look}
          last={i === items.length - 1}
          mark={mark}
          onPress={() => {
            tick();
            setOpen(open.includes(i) ? open.filter((x) => x !== i) : many ? [...open, i] : [i]);
          }}
        />
      ))}
    </View>
  );
}

function Row({ item, open, look, last, mark, onPress }: { item: Item; open: boolean; look: 'cards' | 'outline' | 'lines'; last: boolean; mark: 'cross' | 'arrow'; onPress: () => void }) {
  const t = useTheme(look === 'cards' ? 'filled' : 'outline');
  const line = look === 'lines';
  const [height, setHeight] = useState(0);
  const p = useSharedValue(open ? 1 : 0);

  useEffect(() => {
    p.value = withSpring(open ? 1 : 0, t.spring);
  }, [open, p, t.spring]);

  // The text stays where it is. Only the edge below it moves.
  const body = useAnimatedStyle(() => ({ height: Math.max(0, p.value * height), opacity: p.value }));
  const bar = useAnimatedStyle(() => ({ transform: [{ rotate: `${90 - p.value * 90}deg` }] }));

  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${p.value * 180}deg` }] }));

  return (
    <View style={[s.row, line ? { borderBottomWidth: last ? 0 : 1, borderColor: 'rgba(0,0,0,0.1)' } : { ...card(t), borderRadius: t.radius }]}>
      <Press inset radius={line ? Math.min(t.radius, 12) : t.radius} accessibilityRole="button" accessibilityState={{ expanded: open }} aria-expanded={open} onPress={onPress} style={s.head}>
        <Text style={[s.title, { color: t.text, fontFamily: t.font }]}>{item.title}</Text>
        {mark === 'arrow' ? <Animated.View style={turn}><Sign d={SIGNS.down} size={22} color={t.text} /></Animated.View> : <View style={s.icon}>
          <View style={[s.bar, { height: t.stroke, backgroundColor: t.text }]} />
          <Animated.View style={[s.bar, { height: t.stroke, backgroundColor: t.text }, bar]} />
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
        <View style={s.body} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
          <Text style={[s.text, { color: t.quiet, fontFamily: t.font }]}>{item.body}</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  row: { overflow: 'hidden' },
  head: { minHeight: 52, paddingVertical: 14, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { flexShrink: 1, fontSize: 16, fontWeight: '500' },
  icon: { width: 14, height: 14, justifyContent: 'center' },
  bar: { position: 'absolute', width: 14, height: 1.75, borderRadius: 1 },
  body: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 18, paddingBottom: 18 },
  text: { fontSize: 15, lineHeight: 22 },
});
