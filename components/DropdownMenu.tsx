import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Button } from './Button';
import { Sign, SIGNS } from './parts';
import { keyed, Popup, rimOf, Rows, useOpener, type Row } from './popup';
import { Press, tick, useTheme } from './theme';

export type MenuItem = { label: string; note?: string; icon?: string; /** Shown on the right, where there is a keyboard. You listen for them yourself. */ keys?: string; /** On or off, with a tick. The menu stays open. */ on?: boolean; /** One of several, so the tick moves and the menu closes. */ one?: boolean; danger?: boolean; disabled?: boolean; group?: string; /** A thin line above it. */ line?: boolean; /** One level deeper. It opens in the same place. */ items?: MenuItem[]; onPress?: () => void };
type Props = { items: MenuItem[]; /** What the menu is, and the words on the button. */ label: string; /** Your own button. */ children?: (show: () => void, open: boolean) => React.ReactNode; align?: 'start' | 'center' | 'end'; side?: 'bottom' | 'top'; width?: number };

/** A button with a list of actions. What lies deeper opens in place, so there is no second panel to aim for. */
export function DropdownMenu({ items, label, children, align = 'start', side, width }: Props) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const [path, setPath] = useState<number[]>([]);
  const [way, setWay] = useState(0);
  const [came, setCame] = useState(-1);
  const anchor = useOpener(open, 'menu');
  let list = items, title = '';
  for (const i of path) { title = list[i]?.label ?? ''; list = list[i]?.items ?? []; }
  const show = () => { tick(); setPath([]); setWay(0); setCame(-1); setOpen(true); };
  const down = (r: Row) => { tick('step'); setWay(1); setCame(0); setPath([...path, +r.id]); };
  const back = () => { if (!path.length) return; tick('step'); setWay(-1); setCame(path[path.length - 1]); setPath(path.slice(0, -1)); };
  const pick = (r: Row) => {
    const it = list[+r.id];
    if (it.items) return down(r);
    tick();
    if (it.on === undefined || it.one) setOpen(false);
    it.onPress?.();
  };
  return (
    <View style={s.around}>
      <View ref={anchor} collapsable={false} style={{ flexShrink: 1 }}>
        {children ? children(show, open) : <Button kind="quiet" label={label} end={SIGNS.down} onPress={show} />}
        <Popup open={open} onClose={() => setOpen(false)} anchor={anchor} label={label} role="none" align={align} side={side} width={width}>
          <Come key={path.join('.')} way={way}>
            {!!path.length && (
              <Press inset radius={Math.max(4, t.radius - 6)} tabIndex={-1} accessibilityRole="button" accessibilityLabel={`Back from ${title}`} onPress={back} style={[s.back, { paddingLeft: rimOf(t) - 7, paddingRight: rimOf(t) }]}>
                <Sign d="M14.500 6.500L9 12l5.500 5.500" size={20} color={t.quiet} />
                <Text maxFontSizeMultiplier={1.4} style={{ flexShrink: 1, fontSize: 14, color: t.quiet, fontFamily: t.font }}>{title}</Text>
              </Press>
            )}
            <Rows role="menu" label={title || label} start={came} ticks={list.some((i) => i.on !== undefined)} rows={list.map((i, n) => ({ ...i, id: String(n), end: keyed() ? i.keys : undefined, deeper: !!i.items }))} onPick={pick} onDeeper={down} onBack={back} />
          </Come>
        </Popup>
      </View>
    </View>
  );
}

function Come({ way, children }: { way: number; children: React.ReactNode }) {
  const t = useTheme();
  const x = useSharedValue(way ? 1 : 0);
  useEffect(() => { x.value = withSpring(0, t.spring); }, [x, t.spring]);
  const style = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, Math.abs(x.value)) * 0.9, transform: [{ translateX: x.value * way * 22 }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

const s = StyleSheet.create({
  // As wide as its button in a column, in the middle of a row.
  around: { flexDirection: 'row' },
  back: { minHeight: 44, flexDirection: 'row', justifyContent: 'flex-start', alignItems: 'center', gap: 4 },
});
