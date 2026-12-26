import React from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withSpring } from 'react-native-reanimated';
import { Sign, SIGNS, useRove } from './parts';
import { countText, Mark, type Count } from './route';
import { buttonLook, light, Press, roomOf, roomy, ThemeProvider, tick, useTheme, webKeys, type Look, type Theme } from './theme';

type Item = { id: string; label: string; icon: string; /** How many are new, or `true` for a dot. */ count?: Count };
type Action = { label: string; icon?: string; onPress: () => void; /** In the middle of the bar, next to it, or floating above it. */ at?: 'middle' | 'beside' | 'above'; /** Your colour, or quiet, for search. */ quiet?: boolean };
type Props = {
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
export function TabBar({ label = 'Main', items, value, onChange, onAgain, shape = 'bar', mark = shape === 'floating' ? 'ground' : 'none', small = false, action, strip, bottom = 0, look }: Props) {
  const t = useTheme(look);
  const s = styles(t);
  const at = Math.max(0, items.findIndex((i) => i.id === value));
  const rove = useRove(items.length);
  const floats = shape === 'floating';
  // A button in the middle needs the same number on both sides. Otherwise it goes next to the bar.
  const where = action && (action.at === 'middle' || !action.at) ? (items.length % 2 ? 'beside' : 'middle') : action?.at;
  const half = items.length / 2;
  // Everything in the bar follows the corners of your theme, up to fully round.
  const r = Math.min(30, t.radius * 1.6 + 2);
  // In a floating bar the ground of the chosen one runs along the edge. On a fixed one it stands alone.
  const inner = floats ? r - 5 : Math.min(16, t.radius);
  const edge = t.strict ? '#85858d' : thin(t);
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
      inset
      give={0.06}
      radius={inner}
      veil={i === at ? 'transparent' : undefined}
      accessibilityRole="tab"
      accessibilityLabel={`${it.label}${it.count ? (it.count === true ? ', new' : `, ${it.count} new`) : ''}`}
      accessibilityState={{ selected: i === at }}
      aria-selected={i === at}
      tabIndex={i === at ? 0 : -1}
      onFocus={() => rove.setAt(i)}
      onPress={() => go(i)}
      {...webKeys({ ArrowRight: () => rove.go(i + 1), ArrowLeft: () => rove.go(i - 1), Home: () => rove.go(0), End: () => rove.go(items.length - 1) }, false)}
      style={s.press}
    >
      <Place it={it} on={i === at} small={small} strong={mark === 'none'} under={i === at && mark === 'ground' ? t.muted : t.surface} />
    </Press>
  );
  const row = (list: Item[], from: number) => (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      {mark !== 'none' && at >= from && at < from + list.length && where === 'middle' && <Dash at={at - from} of={list.length} mark={mark} r={inner} />}
      {list.map((it, i) => <View key={it.id} style={{ flex: 1 }}>{cell(it, i + from)}</View>)}
    </View>
  );
  const bar = (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={[
        s.bar,
        floats ? [s.floats, { borderRadius: r, backgroundColor: t.look === 'plain' ? 'transparent' : t.surface, boxShadow: t.look === 'plain' ? 'none' : t.look === 'outline' ? `0 0 0 1.5px ${edge}` : `0 0 0 1px ${edge}, 0 4px 14px rgba(0,0,0,0.05)` }]
          : { paddingBottom: Math.max(6, bottom), backgroundColor: t.look === 'plain' ? 'transparent' : t.surface, borderTopWidth: t.look === 'plain' ? 0 : t.look === 'outline' ? 1.5 : 1, borderTopColor: edge },
      ]}
    >
      {where === 'middle' && action ? <>{row(items.slice(0, half), 0)}<View style={{ paddingHorizontal: roomOf(t, 6), justifyContent: 'center' }}><Act {...action} size={48} /></View>{row(items.slice(half), half)}</> : (
        <View style={{ flex: 1, flexDirection: 'row' }}>
          {mark !== 'none' && <Dash at={at} of={items.length} mark={mark} r={inner} />}
          {items.map((it, i) => <View key={it.id} style={{ flex: 1 }}>{cell(it, i)}</View>)}
        </View>
      )}
    </View>
  );
  return (
    <View style={{ gap: roomOf(t, 8), pointerEvents: 'box-none' }}>
      {where === 'above' && action && <View style={[s.above, { pointerEvents: 'box-none' }]}><Act {...action} size={52} word={!small} /></View>}
      {strip && <View style={floats ? undefined : { paddingHorizontal: roomOf(t, 8) }}>{strip}</View>}
      <View style={[{ flexDirection: 'row', gap: roomOf(t, 8), alignItems: 'center' }, floats && { paddingBottom: bottom }, !floats && where === 'beside' && { backgroundColor: t.look === 'plain' ? 'transparent' : t.surface, paddingRight: roomOf(t, 12) }]}>
        <View style={{ flex: 1 }}>{bar}</View>
        {where === 'beside' && action && <Act {...action} size={floats ? (small ? 54 : 60) : 48} />}
      </View>
    </View>
  );
}

/** The edge of the bar, out of your text colour, so there is one at night too. */
const thin = (t: Theme) => `${t.text}${t.look === 'outline' ? '29' : light(t.surface) < 0.2 ? '21' : '14'}`;

function Dash({ at, of, mark, r }: { at: number; of: number; mark: 'ground' | 'line'; r: number }) {
  const t = useTheme();
  return <Mark at={at} of={of} inner={mark === 'line' ? { width: 24, height: 2.5, borderRadius: 2, marginTop: -6, backgroundColor: t.text } : { width: '100%', height: '100%', borderRadius: r, backgroundColor: t.muted }} />;
}

function Place({ it, on, small, strong, under }: { it: Item; on: boolean; small: boolean; strong: boolean; under: string }) {
  const t = useTheme();
  const s = styles(t);
  const p = useDerivedValue(() => withSpring(small ? 0 : 1, t.spring));
  const name = useAnimatedStyle(() => ({ height: Math.max(0, p.value * 16), opacity: Math.max(0, p.value * 2 - 1) }));
  const color = on ? t.text : t.quiet;
  const text = it.count ? countText(it.count) : null;
  return (
    <View style={{ alignItems: 'center', gap: 2 }}>
      <View>
        <Bold on={on && strong}><Sign d={it.icon} size={24} color={color} /></Bold>
        {text !== null && <View style={[s.count, { backgroundColor: t.danger, borderColor: under }, !text && s.dot]}>{!!text && <Text maxFontSizeMultiplier={1} style={[s.num, { color: t.onDanger, fontFamily: t.font }]}>{text}</Text>}</View>}
      </View>
      <Animated.View style={[{ overflow: 'hidden' }, name]}><Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[s.name, { color, fontFamily: t.font }]}>{it.label}</Text></Animated.View>
    </View>
  );
}

/** The sign gets a heavier line where nothing else says that you are here. */
function Bold({ on, children }: { on: boolean; children: React.ReactElement }) {
  const t = useTheme();
  return on ? <ThemeProvider theme={{ ...t, stroke: Math.min(t.stroke + 0.55, Math.max(t.stroke, 2.7)) }}>{children}</ThemeProvider> : children;
}

function Act({ label, icon = SIGNS.plus, onPress, size, word, quiet }: Action & { size: number; word?: boolean }) {
  const t = useTheme();
  const main = buttonLook(t);
  const p = useDerivedValue(() => withSpring(word ? 1 : 0, t.spring));
  const name = useAnimatedStyle(() => ({ maxWidth: Math.max(0, p.value) * 160, opacity: Math.max(0, p.value * 2 - 1), marginLeft: Math.max(0, p.value) * 4, marginRight: Math.max(0, p.value) * 6 }));
  const ink = quiet ? t.text : main.ink;
  const radius = Math.min(size / 2, t.radius * 1.6 + 2);
  return (
    <Press give={0.05} radius={radius} accessibilityRole="button" accessibilityLabel={label} onPress={() => { tick(); onPress(); }} style={[{ height: size, minWidth: size, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: (size - 24) / 2 }, quiet ? { backgroundColor: t.surface, boxShadow: `0 0 0 ${t.look === 'outline' ? 1.5 : 1}px ${thin(t)}, 0 4px 14px rgba(0,0,0,${t.look === 'outline' ? 0 : 0.05})` } : main.face]}>
      <Sign d={icon} size={24} color={ink} />
      {word !== undefined && <Animated.View style={[{ overflow: 'hidden' }, name]}><Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ fontSize: 16, fontWeight: main.weight, color: ink, fontFamily: t.font }}>{label}</Text></Animated.View>}
    </Press>
  );
}

const styles = roomy((r, h) => ({
  bar: { flexDirection: 'row', paddingTop: r(6), paddingHorizontal: r(6) },
  floats: { padding: r(5), paddingTop: r(5), paddingHorizontal: r(5) },
  press: { minHeight: h(48), alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 12.5, lineHeight: 16, fontWeight: '500' },
  count: { position: 'absolute', left: 13, top: -6, minWidth: 20, height: 20, borderRadius: 10, borderWidth: 1.5, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  dot: { minWidth: 11, width: 11, height: 11, left: 15, top: -2, paddingHorizontal: 0 },
  num: { fontSize: 12.5, lineHeight: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
  above: { alignItems: 'flex-end', paddingRight: r(16), paddingBottom: 4 },
}));
