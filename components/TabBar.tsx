import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withSpring } from 'react-native-reanimated';
import { SIDE, Sign, SIGNS, useRove } from './parts';
import { Badge } from './Badge';
import { within, type Fit } from './fit';
import { countText, Mark, newOnes, type Count } from './route';
import { apart, buttonLook, buttonType, light, mix, Press, roomOf, roomy, ThemeProvider, tick, useTheme, webKeys, wordOf, type Look, type Theme } from './theme';
import { useWay } from './way';
import { grownBy, Text, useLongest } from './words';

type Item = { id: string; label: string; icon: string; /** How many are new, or `true` for a dot. */ count?: Count; /** What the number counts, read out behind it: 1 overdue. Without it they are new. */ says?: string };
type Action = { label: string; icon?: string; onPress: () => void; /** In the middle of the bar, next to it, or floating above it. */ at?: 'middle' | 'beside' | 'above'; /** Your colour, or quiet, for search. */ quiet?: boolean };
type Props = Fit & {
  label?: string;
  items: Item[];
  value: string;
  onChange: (id: string) => void;
  /** Tapped the one you are on. Scroll to the top here. */
  onAgain?: (id: string) => void;
  /** Fixed to the edge, or floating above the content. */
  shape?: 'bar' | 'floating';
  /** How the chosen one is marked. */
  mark?: 'ground' | 'line' | 'none';
  /** The chosen one in your colour: its sign, its name and the line. A colour nobody can read stays out of them. */
  tone?: 'accent';
  /** Hides the names, for instance while someone scrolls down. They are still read out. */
  small?: boolean;
  /** The one thing people do most. */
  action?: Action;
  /** Something that is running, on top of the bar. */
  strip?: React.ReactNode;
  /** Space for the home indicator: `useSafeAreaInsets().bottom`. */
  bottom?: number;
  /** Its ground. Without it, the one from your theme. */
  look?: Look;
};

/** The bar at the bottom of an app. Places on it, and room for the one action that has to be in reach. */
export function TabBar({ label, items, value, onChange, onAgain, shape = 'bar', mark = shape === 'floating' ? 'ground' : 'none', tone, small = false, action, strip, bottom = 0, look, testID }: Props) {
  const t = useTheme(look), way = useWay();
  const s = styles(t);
  // On none of these places nothing is marked.
  const at = items.findIndex((i) => i.id === value);
  const rove = useRove(items.length);
  const floats = shape === 'floating';
  // With large text the names keep 14. Where they have no room side by side they stand in two rows, or three, and a button in the middle goes next to them.
  const [all, setAll] = useState(0), big = t.grown > 1 && !small, spare = floats ? 10 : 12, [least, probes] = useLongest(items.map((i) => i.label), { ...NAME, fontSize: 14, fontFamily: t.font }, 1, () => big && !!all);
  const room = all - spare - (action && action.at !== 'above' ? 72 : 0);
  let rows = 1;
  if (big && least) while (rows < items.length && least + 4 > room / Math.ceil(items.length / rows)) rows++;
  const across = Math.ceil(items.length / rows);
  // A button in the middle needs the same number on both sides. Otherwise it goes next to the bar.
  const where = action && (action.at === 'middle' || !action.at) ? (items.length % 2 || rows > 1 ? 'beside' : 'middle') : action?.at;
  const half = items.length / 2;
  const color = tone ? colorOn(t, mark === 'ground') : t.text;
  // Everything in the bar follows the corners of your theme, up to fully round.
  const r = Math.min(30, t.radius * 1.6 + 2);
  // In a floating bar the ground of the chosen one runs along the edge. On a fixed one it stands alone.
  const inner = floats ? r - 5 : Math.min(16, t.radius);
  const edge = t.strict ? '#85858d' : thin(t);
  // Under large text the names grow as far as the longest still fits its place. Without `grow` in the theme by a fifth at most.
  const [wide, setWide] = useState(0), longest = least ? (least * 12.5) / 14 : Math.max(1, ...items.map((i) => i.label.length)) * 12.5 * 0.56, more = Math.max(least ? 1.12 : 1, Math.min(grownBy(t, 1.2), wide ? (wide - 4) / longest : 1));
  const go = (i: number) => {
    const it = items[i];
    if (i === at) return onAgain?.(it.id);
    tick();
    onChange(it.id);
  };
  const cell = (it: Item, i: number) => (
    <Press
      key={it.id}
      ref={rove.hold(i)}
      testID={within(testID, it.id)}
      inset
      give={0.06}
      radius={inner}
      veil={i === at ? 'transparent' : undefined}
      accessibilityRole="tab"
      accessibilityLabel={`${it.label}${it.count ? `, ${newOnes(t, it.count, it.says)}` : ''}`}
      accessibilityState={{ selected: i === at }}
      aria-selected={i === at}
      tabIndex={i === Math.max(0, at) ? 0 : -1}
      onFocus={() => rove.setAt(i)}
      onPress={() => go(i)}
      {...webKeys({ ArrowRight: () => rove.go(i + 1), ArrowLeft: () => rove.go(i - 1), Home: () => rove.go(0), End: () => rove.go(items.length - 1) }, false, way)}
      style={s.press}
    >
      <Place testID={within(testID, `${it.id}-count`)} it={it} on={i === at} small={small} more={more} wide={wide} color={i === at ? color : t.quiet} strong={mark === 'none'} under={i === at && mark === 'ground' ? t.muted : t.surface} />
    </Press>
  );
  const row = (list: Item[], from: number) => (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      {mark !== 'none' && where === 'middle' && <Dash at={at - from} of={list.length} mark={mark} r={inner} color={color} />}
      {list.map((it, i) => <View key={it.id} onLayout={i ? undefined : (e) => setWide(e.nativeEvent.layout.width)} style={{ flex: 1 }}>{cell(it, i + from)}</View>)}
    </View>
  );
  const bar = (
    <View
      testID={testID}
      accessibilityRole="tablist"
      accessibilityLabel={label ?? wordOf(t, 'main')}
      style={[
        s.bar,
        floats ? [s.floats, { borderRadius: r, backgroundColor: t.look === 'plain' ? 'transparent' : t.surface, boxShadow: t.look === 'plain' ? 'none' : t.look === 'outline' ? `0 0 0 ${t.lineWidth}px ${edge}` : `0 0 0 1px ${edge}, 0 4px 14px rgba(0,0,0,0.05)` }]
          : { paddingBottom: Math.max(6, bottom), backgroundColor: t.look === 'plain' ? 'transparent' : t.surface, borderTopWidth: t.look === 'plain' ? 0 : t.look === 'outline' ? t.lineWidth : 1, borderTopColor: edge },
      ]}
    >
      {where === 'middle' && action ? <>{row(items.slice(0, half), 0)}<View style={{ paddingHorizontal: roomOf(t, 6), justifyContent: 'center' }}><Act {...action} testID={within(testID, 'action')} size={48} /></View>{row(items.slice(half), half)}</> : (
        <View style={{ flex: 1, flexDirection: 'row', flexWrap: rows > 1 ? 'wrap' : 'nowrap' }}>
          {mark !== 'none' && rows === 1 && <Dash at={at} of={items.length} mark={mark} r={inner} color={color} />}
          {items.map((it, i) => (
            <View key={it.id} onLayout={i ? undefined : (e) => setWide(e.nativeEvent.layout.width)} style={rows > 1 ? { flexGrow: 1, flexBasis: `${Math.floor(100 / across)}%` } : { flex: 1 }}>
              {mark !== 'none' && rows > 1 && i === at && <Dash at={0} of={1} mark={mark} r={inner} color={color} />}
              {cell(it, i)}
            </View>
          ))}
        </View>
      )}
    </View>
  );
  return (
    <View onLayout={t.grown > 1 ? (e) => setAll(e.nativeEvent.layout.width) : undefined} style={{ gap: roomOf(t, 8), pointerEvents: 'box-none' }}>
      {probes}
      {where === 'above' && action && <View style={[s.above, { pointerEvents: 'box-none' }]}><Act {...action} testID={within(testID, 'action')} size={52} word={!small} /></View>}
      {strip && <View style={floats ? undefined : { paddingHorizontal: roomOf(t, 8) }}>{strip}</View>}
      <View style={[{ flexDirection: 'row', gap: roomOf(t, 8), alignItems: 'center' }, floats && { paddingBottom: bottom }, !floats && where === 'beside' && { backgroundColor: t.look === 'plain' ? 'transparent' : t.surface, paddingEnd: roomOf(t, 12) }]}>
        <View style={{ flex: 1 }}>{bar}</View>
        {where === 'beside' && action && <Act {...action} testID={within(testID, 'action')} size={floats ? (small ? 54 : 60) : 48} />}
      </View>
    </View>
  );
}

/** The edge of the bar, out of your text colour, so there is one at night too. */
const thin = (t: Theme) => (t.look === 'outline' ? t.line ?? `${t.text}29` : `${t.text}${light(t.surface) < 0.2 ? '21' : '14'}`);

/** Your colour as far as it can be read there, and else the one of the words. On the ground of the chosen one it takes some of the text. */
const colorOn = (t: Theme, ground: boolean) => { let ink = t.accent; if (apart(ink, t.surface) < 4.5) return t.text; if (ground) for (let k = 0.05; k < 1 && apart(ink, t.muted) < 4.5; k += 0.05) ink = mix(t.text, t.accent, k); return ink; };

function Dash({ at, of, mark, r, color }: { at: number; of: number; mark: 'ground' | 'line'; r: number; color: string }) {
  const t = useTheme();
  return <Mark at={at} of={of} inner={mark === 'line' ? { width: 24, height: 2.5, borderRadius: 2, marginTop: -6, backgroundColor: color } : { width: '100%', height: '100%', borderRadius: r, backgroundColor: t.muted }} />;
}

const NAME = { fontSize: 12.5, lineHeight: 16, fontWeight: '500' } as const;
/** So much lower than on a button, or the number would stand on the edge of the bar. */
const LOW = 3;
function Place({ testID, it, on, small, more, wide, color, strong, under }: { /** Of the number. */ testID?: string; it: Item; on: boolean; small: boolean; /** How much larger the name is. */ more: number; /** The room for each place. */ wide: number; color: string; strong: boolean; under: string }) {
  const t = useTheme();
  const s = styles(t);
  const p = useDerivedValue(() => withSpring(small ? 0 : 1, t.spring));
  const name = useAnimatedStyle(() => ({ height: Math.max(0, p.value * 16 * more), opacity: Math.max(0, p.value * 2 - 1) }));
  // The number stands beside the sign and not on it. Only where it is narrow a long one comes in, and cuts itself free.
  const last = useRef(it.count);
  if (it.count) last.current = it.count;
  const point = last.current === true, long = point || !last.current ? 1 : countText(t, last.current).length;
  const best = point ? 7.5 : long > 2 ? 15 : 12, air = wide ? Math.min(best, Math.max(5, wide / 2 - 15 - (long - 1) * 4)) : best;
  return (
    <View style={{ alignItems: 'center', gap: 2 }}>
      {/* The name of the place says the number already. */}
      <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ paddingTop: LOW }}>
        <Badge testID={testID} count={it.count ?? 0} on={air < best ? under : 'transparent'}><View style={{ marginTop: -LOW, paddingHorizontal: air }}><Bold on={on && strong}><Sign d={it.icon} size={24} color={color} /></Bold></View></Badge>
      </View>
      <Animated.View style={[{ overflow: 'hidden' }, name]}><Text numberOfLines={1} maxFontSizeMultiplier={1} style={[s.name, more > 1 && { fontSize: 12.5 * more, lineHeight: 16 * more }, { color, fontFamily: t.font }]}>{it.label}</Text></Animated.View>
    </View>
  );
}

/** The sign gets a heavier line where nothing else says that you are here. */
function Bold({ on, children }: { on: boolean; children: React.ReactElement }) {
  const t = useTheme();
  return on ? <ThemeProvider theme={{ ...t, stroke: Math.min(t.stroke + 0.55, Math.max(t.stroke, 2.7)) }}>{children}</ThemeProvider> : children;
}

function Act({ testID, label, icon = SIGNS.plus, onPress, size, word, quiet }: Action & { testID?: string; size: number; word?: boolean }) {
  const t = useTheme();
  const main = buttonLook(t);
  const p = useDerivedValue(() => withSpring(word ? 1 : 0, t.spring));
  const name = useAnimatedStyle(() => ({ maxWidth: Math.max(0, p.value) * 160 * t.grown, opacity: Math.max(0, p.value * 2 - 1), [SIDE.marginStart]: Math.max(0, p.value) * 4, [SIDE.marginEnd]: Math.max(0, p.value) * 6 }) as object);
  const ink = quiet ? t.text : main.ink;
  const radius = Math.min(size / 2, t.radius * 1.6 + 2);
  return (
    <Press testID={testID} give={0.05} radius={radius} accessibilityRole="button" accessibilityLabel={label ?? wordOf(t, 'main')} onPress={() => { tick(); onPress(); }} style={[{ height: size, minWidth: size, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: (size - 24) / 2 }, quiet ? { backgroundColor: t.surface, boxShadow: `0 0 0 ${t.look === 'outline' ? t.lineWidth : 1}px ${thin(t)}, 0 4px 14px rgba(0,0,0,${t.look === 'outline' ? 0 : 0.05})` } : main.face]}>
      <Sign d={icon} size={24} color={ink} />
      {word !== undefined && <Animated.View style={[{ overflow: 'hidden' }, name]}><Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ ...buttonType(t, false, main.weight), color: ink, fontFamily: t.font }}>{label}</Text></Animated.View>}
    </Press>
  );
}

const styles = roomy((r, h) => ({
  bar: { flexDirection: 'row', paddingTop: r(6), paddingHorizontal: r(6) },
  floats: { padding: r(5), paddingTop: r(5), paddingHorizontal: r(5) },
  press: { minHeight: h(48), alignItems: 'center', justifyContent: 'center' },
  name: NAME,
  above: { alignItems: 'flex-end', paddingEnd: r(16), paddingBottom: 4 },
}));
