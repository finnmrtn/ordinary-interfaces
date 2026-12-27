import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { within, type Fit } from './fit';
import { Sign } from './parts';
import { ground, light, Press, roomOf, tallOf, tick, useTheme, webKeys, type Look, type Theme } from './theme';
import { AnimatedText, Text } from './words';

type Props = Fit & { items: string[]; /** For test ids by word: `['day', 'week']` gives `span-day`. Without them, the place in the list. */ ids?: string[]; value: number; onChange: (index: number) => void; label?: string; /** One sign for each item, a path on a 24 grid. */ icons?: string[]; /** Signs only. The words are still read out. */ bare?: boolean; /** The chosen word is heavier as well. The room for it is always there, so nothing moves. */ strong?: boolean; small?: boolean; /** Its ground. Without it, the one from your theme. */ look?: Look; disabled?: boolean };
const SIDE = 10;
/** Half the room beside a word. Tight or airy, as your theme says. */
const sideOf = (t: Theme) => roomOf(t, SIDE);

/** One of a few, all in view. The cells are equal until a word needs more room, then the others give some. */
export function Segmented({ items, ids, value, onChange, label, icons, bare = false, strong = false, small = false, look, disabled = false, testID }: Props) {
  const t = useTheme(look);
  const [width, setWidth] = useState(0);
  const [words, setWords] = useState<Record<string, number>>({});
  const side = sideOf(t), type = small ? 15 : 16, end = items.length - 1;
  const only = (i: number) => bare && !!icons?.[i];
  const { cells, tight } = share(side * 2, width - 8, items.map((x, i) => side * 2 + (icons?.[i] ? (small ? 18 : 20) + (only(i) ? 0 : 6) : 0) + (only(i) ? 0 : words[x] ?? 0)), items.map((x, i) => !only(i) && /\s/.test(x.trim())));
  const lefts = cells.map((_, i) => cells.slice(0, i).reduce((sum, w) => sum + w, 0));
  const x = useSharedValue(value);
  const from = useSharedValue(0);
  const press = useSharedValue(0);

  useEffect(() => {
    x.value = withSpring(value, t.bounce);
  }, [value, x, t.bounce]);

  // A drag ends on top of an item. That must not count as pressing it.
  const dragged = useRef(false);
  const drag = (on: boolean) => {
    dragged.current = on;
  };
  const faces = useRef<({ focus?: () => void } | null)[]>([]);
  // Arrow keys move the choice and the focus with it, as in any radio group.
  const go = (i: number) => {
    const next = (i + items.length) % items.length;
    choose(next);
    faces.current[next]?.focus?.();
  };
  const choose = (i: number) => {
    if (disabled || i === value) return;
    tick();
    onChange(i);
  };

  // The thumb can be dragged as well as tapped. It lands on the nearest item.
  const pan = Gesture.Pan()
    .enabled(!disabled)
    .activeOffsetX([-6, 6])
    .failOffsetY([-12, 12])
    .onBegin(() => scheduleOnRN(drag, false))
    .onStart(() => {
      from.value = along(lefts, Math.min(end, Math.max(0, x.value)));
      press.value = withSpring(1, t.spring);
      scheduleOnRN(drag, true);
    })
    .onUpdate((e) => {
      x.value = where(lefts, from.value + e.translationX);
    })
    .onEnd(() => {
      const next = Math.round(x.value);
      x.value = withSpring(next, t.bounce);
      scheduleOnRN(choose, next);
    })
    .onFinalize(() => {
      press.value = withSpring(0, t.bounce);
    });

  // At the first and last item there is a wall. The thumb gives way against it, it never leaves the track.
  const thumb = useAnimatedStyle(() => {
    const at = Math.min(end, Math.max(0, x.value));
    const over = Math.min(0.12, Math.abs(x.value - at)), wide = along(cells, at);
    return {
      width: wide * (1 - over),
      transform: [{ translateX: along(lefts, at) + (x.value > end ? over : 0) * wide }, { scale: 1 - press.value * 0.04 }],
    };
  });

  const inner = Math.max(4, t.radius - 4);
  // The thumb is the nearest thing, so it is the lightest. At night the surface is darker than the track.
  const face = t.look !== 'filled' ? t.muted : light(t.surface) < light(t.muted) ? `${t.text}2b` : t.surface;
  return (
    <GestureDetector gesture={pan}>
      <View
        testID={testID}
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[s.track, { minHeight: tallOf(t, small ? 40 : 'button'), ...ground(t), borderRadius: t.radius }]}
      >
        <Animated.View style={[s.thumb, t.look === 'filled' && !disabled ? s.lifted : undefined, { backgroundColor: face, borderRadius: inner, opacity: disabled ? 0.6 : 1 }, thumb]} />
        {items.map((item, i) => (
          <View key={i} style={cells[i] ? { width: cells[i] } : { flex: 1 }}>
            <Press
              ref={(el) => {
                faces.current[i] = el as { focus?: () => void } | null;
              }}
              testID={within(testID, ids?.[i] ?? i)}
              inset
              hitSlop={small ? { top: 6, bottom: 6 } : undefined}
              radius={inner}
              veil={i === value ? 'transparent' : undefined}
              disabled={disabled}
              tabIndex={i === value ? 0 : -1}
              accessibilityRole="radio"
              accessibilityLabel={item}
              accessibilityState={{ checked: i === value, disabled }}
              aria-checked={i === value}
              onPress={() => !dragged.current && choose(i)}
              {...webKeys({ ' ': () => choose(i), ArrowRight: () => go(value + 1), ArrowDown: () => go(value + 1), ArrowLeft: () => go(value - 1), ArrowUp: () => go(value - 1) }, false)}
              style={s.item}
            >
              <Label x={x} i={i} text={item} icon={icons?.[i]} bare={only(i)} heavy={strong && i === value} room={strong && !tight ? words[item] : undefined} small={small} tight={tight} asleep={disabled} />
            </Press>
          </View>
        ))}
        {/* Every word once more, unseen and on one line. That tells how much room it would like. */}
        <View aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={s.unseen}>
          {[...new Set(items)].map((item) => <View key={item} style={s.probe}><Text numberOfLines={1} maxFontSizeMultiplier={1.4} onLayout={(e) => { const w = Math.ceil(e.nativeEvent.layout.width); setWords((m) => (m[item] === w ? m : { ...m, [item]: w })); }} style={{ fontSize: type, fontWeight: strong ? '600' : '500', fontFamily: t.font }}>{item}</Text></View>)}
        </View>
      </View>
    </GestureDetector>
  );
}

/** Equal cells while everything fits. Then the long ones take what they need. When even that is too much, those with several words go on two lines. */
function share(around: number, room: number, need: number[], wraps: boolean[]): { cells: number[]; tight: boolean } {
  if (room <= 0 || !need.length) return { cells: need.map(() => 0), tight: false };
  const sum = need.reduce((a, b) => a + b, 0);
  if (sum > room) {
    const least = need.map((w, i) => (wraps[i] ? around + (w - around) * 0.6 : w)), low = least.reduce((a, b) => a + b, 0);
    if (low >= room) return { cells: least.map((w) => (w / low) * room), tight: true };
    return { cells: least.map((w, i) => w + ((need[i] - w) / (sum - low)) * (room - low)), tight: true };
  }
  let open = need.map((_, i) => i), left = room;
  const cells = need.map(() => 0);
  for (;;) {
    const each = left / open.length, big = open.filter((i) => need[i] > each);
    if (!big.length) {
      open.forEach((i) => { cells[i] = each; });
      return { cells, tight: false };
    }
    big.forEach((i) => { cells[i] = need[i]; left -= need[i]; });
    open = open.filter((i) => !big.includes(i));
  }
}
/** The value between two entries of a list, for a thumb that stands between two cells. */
function along(list: number[], at: number) {
  'worklet';
  const i = Math.max(0, Math.min(list.length - 2, Math.floor(at)));
  return list.length < 2 ? list[0] ?? 0 : list[i] + (list[i + 1] - list[i]) * (at - i);
}
/** The other way round: which place is this many points from the left? */
function where(lefts: number[], px: number) {
  'worklet';
  if (px <= 0) return 0;
  for (let i = 1; i < lefts.length; i++) if (px < lefts[i]) return i - 1 + (px - lefts[i - 1]) / (lefts[i] - lefts[i - 1]);
  return lefts.length - 1;
}

function Label({ x, i, text, icon, bare, heavy, room, small, tight, asleep }: { x: SharedValue<number>; i: number; text: string; icon?: string; bare: boolean; heavy: boolean; /** As wide as the heavy word is, so the sign beside it stays where it is. */ room?: number; small: boolean; tight: boolean; asleep: boolean }) {
  const t = useTheme();
  const on = asleep ? t.quiet : t.text;
  const style = useAnimatedStyle(() => ({
    color: interpolateColor(Math.min(1, Math.abs(x.value - i)), [0, 1], [on, t.quiet]),
  }));
  const sign = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, Math.abs(x.value - i)) * 0.35 }));
  const size = tight ? 14 : small ? 15 : 16;
  return (
    <View style={[s.label, { paddingHorizontal: sideOf(t) - 2 }, asleep && { opacity: 0.78 }]}>
      {icon && <Animated.View style={sign}><Sign d={icon} size={small ? 18 : 20} color={on} /></Animated.View>}
      {!bare && <AnimatedText maxFontSizeMultiplier={1.4} numberOfLines={tight ? 2 : 1} style={[s.text, { fontFamily: t.font, fontSize: size, lineHeight: tight ? 17 : 20 }, heavy && { fontWeight: '600' }, !!room && { minWidth: room }, style]}>{text}</AnimatedText>}
    </View>
  );
}

const s = StyleSheet.create({
  track: { flexDirection: 'row', padding: 4 },
  thumb: { position: 'absolute', left: 4, top: 4, bottom: 4 },
  lifted: { boxShadow: '0 1px 3px rgba(0,0,0,0.14)' },
  item: { width: '100%', flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 0 },
  label: { maxWidth: '100%', flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' },
  text: { flexShrink: 1, fontWeight: '500', textAlign: 'center' },
  unseen: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, overflow: 'hidden', opacity: 0, pointerEvents: 'none' },
  probe: { position: 'absolute', left: 0, top: 0, width: 2000, flexDirection: 'row' },
});
