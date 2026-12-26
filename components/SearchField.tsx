import React, { useEffect, useId, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { AIR, insetOf, useFieldTheme, type FieldProps } from './field';
import { Sign, Spin } from './parts';
import { TextField } from './TextField';
import { Press, tick, useTheme } from './theme';

export type Found = { id: string; label: string; note?: string };
type Words = { cancel: string; recent: string; none: (text: string) => string; failed: string; again: string; count: (n: number) => string };
const WORDS: Words = { cancel: 'Cancel', recent: 'Lately', none: (x) => `Nothing for “${x}”`, failed: 'Search did not work.', again: 'Try again', count: (n) => (n === 1 ? '1 result' : `${n} results`) };
type Props = Pick<FieldProps, 'label' | 'placeholder' | 'look' | 'small' | 'place' | 'disabled'> & {
  value: string;
  onChange: (text: string) => void;
  /** Looks things up. Pass the signal on to `fetch` and old questions are dropped on the way. */
  find: (text: string, signal: AbortSignal) => Promise<Found[]> | Found[];
  onPick: (item: Found) => void;
  /** Words from before, shown while nothing is typed. */
  recent?: string[];
  /** Milliseconds without a key before it asks. */
  wait?: number;
  /** The list is there before anyone touches the field, for a page that is only for searching. */
  stay?: boolean;
  words?: Partial<Words>;
};
const LENS = 'M11 4.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 1 0 0-13M20 20l-4.300-4.300', CLOCK = 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16M12 8v4.300l2.800 1.700';

/** Search with an answer to every moment: before, during, nothing, broken. A late answer never replaces a newer one. */
export function SearchField({ value, onChange, find, onPick, recent = [], wait = 180, stay, words, place = 'hidden', ...p }: Props) {
  const t = useFieldTheme(p.look, p.disabled);
  // Everything below starts where the words and the sign in the field start.
  const list = useId().replace(/:/g, '');
  const pad = insetOf(t) || 12, out = insetOf(t) ? 0 : -12;
  const [taken, take] = useState('');
  const w = { ...WORDS, ...words };
  const [open, setOpen] = useState(false);
  const [got, setGot] = useState<{ text: string; list: Found[] } | null>(null);
  const [state, setState] = useState<'still' | 'busy' | 'failed'>('still');
  const [at, setAt] = useState(-1);
  const [round, again] = useState(0);
  const input = useRef<any>(null);
  const ask = useRef(find);
  ask.current = find;
  const text = value.trim();

  useEffect(() => {
    setAt(-1);
    if (!text) { setGot(null); setState('still'); return; }
    const stop = new AbortController();
    // Quick answers come without a sign of waiting. Only slow ones get one.
    const slow = setTimeout(() => !stop.signal.aborted && setState('busy'), wait + 260);
    const id = setTimeout(async () => {
      try {
        const list = await ask.current(text, stop.signal);
        if (!stop.signal.aborted) { setGot({ text, list }); setState('still'); }
      } catch {
        if (!stop.signal.aborted) setState('failed');
      } finally {
        clearTimeout(slow);
      }
    }, wait);
    return () => { stop.abort(); clearTimeout(id); clearTimeout(slow); };
  }, [text, round, wait]);

  const rows: Found[] = text ? got?.list ?? [] : recent.map((x) => ({ id: x, label: x }));
  const pick = (it: Found) => { tick(); if (text) { take(it.label); onPick(it); shut(); } else { onChange(it.label); input.current?.focus(); } };
  const shut = () => { setOpen(false); setAt(-1); input.current?.blur(); };
  const key = (e: any) => {
    const k = e.nativeEvent.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') { if (!rows.length) return; e.preventDefault?.(); setAt((i) => (k === 'ArrowDown' ? (i + 1) % rows.length : (i <= 0 ? rows.length : i) - 1)); }
    else if (k === 'Enter' && rows[at]) { e.preventDefault?.(); e.stopPropagation?.(); pick(rows[at]); }
    else if (k === 'Escape') { e.preventDefault?.(); e.stopPropagation?.(); if (value) onChange(''); else shut(); }
  };

  const side = useSharedValue(0);
  const [wide, setWide] = useState(0);
  useEffect(() => { side.value = withSpring(open ? 1 : 0, t.spring); }, [open, side, t.spring]);
  const cancel = useAnimatedStyle(() => ({ width: Math.max(0, side.value) * (wide + 14), opacity: Math.max(0, side.value * 2 - 1) }));
  const h = useSharedValue(0);
  const [tall, setTall] = useState(0);
  const shows = (open || (!!stay && (!text || text !== taken))) && (!!text ? !!got || state === 'failed' : !!recent.length);
  useEffect(() => { h.value = shows ? withSpring(tall, t.spring) : withTiming(0, { duration: 160 }); }, [shows, tall, h, t.spring]);
  const room = useAnimatedStyle(() => ({ height: Math.max(0, h.value) }));
  const line = { color: t.text, fontFamily: t.font };
  const none = !!text && !!got && !got.list.length && state !== 'failed';
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <TextField
            {...p}
            ref={input}
            place={place}
            lines={0}
            kind="search"
            icon={LENS}
            clear
            value={value}
            onChange={(x) => { setOpen(true); onChange(x); }}
            onEnter={() => setOpen(true)}
            end={state === 'busy' ? <Animated.View entering={FadeIn}><Spin size={18} color={t.quiet} /></Animated.View> : undefined}
            input={{ onKeyPress: key, returnKeyType: 'search', ...({ role: 'combobox', 'aria-expanded': shows && open, 'aria-controls': list, 'aria-activedescendant': rows[at] ? `${list}-${at}` : undefined, 'aria-autocomplete': 'list' } as object) }}
          />
        </View>
        <Animated.View aria-hidden={!open} style={[{ overflow: 'hidden', height: p.small ? 44 : 52, justifyContent: 'center' }, cancel]}>
          <View style={{ position: 'absolute', left: 14, bottom: p.small ? 0 : 4 }} onLayout={(e) => setWide(e.nativeEvent.layout.width)}>
            <Press inset radius={10} tabIndex={open ? 0 : -1} accessibilityRole="button" accessibilityLabel={w.cancel} onPress={() => { onChange(''); shut(); }} style={{ height: 44, justifyContent: 'center' }}>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[{ fontSize: 16, fontWeight: '500' }, line]}>{w.cancel}</Text>
            </Press>
          </View>
        </Animated.View>
      </View>
      <Animated.View style={[{ overflow: 'hidden', marginHorizontal: out }, room]}>
        <View onLayout={(e) => setTall(e.nativeEvent.layout.height)} style={s.list}>
          {shows && !text && <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={{ fontSize: 14, lineHeight: 20, color: t.quiet, fontFamily: t.font, paddingHorizontal: pad, paddingBottom: 4 }}>{w.recent}</Text>}
          <View nativeID={list} accessibilityRole={'listbox' as never} accessibilityLabel={p.label} style={{ opacity: state === 'busy' ? 0.5 : 1 }}>
            {shows && state !== 'failed' && rows.map((r, i) => (
              <Press key={r.id} nativeID={`${list}-${i}`} inset radius={Math.max(4, Math.min(t.radius, 24) - 4)} tabIndex={-1} accessibilityRole={'option' as never} aria-selected={i === at} accessibilityLabel={`${r.label}${r.note ? `, ${r.note}` : ''}`} onPress={() => pick(r)} style={[s.row, { paddingHorizontal: pad, backgroundColor: i === at ? t.muted : 'transparent' }]}>
                {!text && <View style={{ marginLeft: -AIR }}><Sign d={CLOCK} size={20} color={t.quiet} /></View>}
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[{ fontSize: 16, lineHeight: 21 }, line]}><Hit text={r.label} find={text} /></Text>
                  {!!r.note && <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={{ fontSize: 14, lineHeight: 19, color: t.quiet, fontFamily: t.font }}>{r.note}</Text>}
                </View>
              </Press>
            ))}
          </View>
          {(none || state === 'failed') && shows && (
            <View style={[s.say, { paddingHorizontal: pad }]}>
              <Text maxFontSizeMultiplier={1.4} style={{ flexShrink: 1, fontSize: 16, color: t.quiet, fontFamily: t.font }}>{state === 'failed' ? w.failed : w.none(got?.text ?? text)}</Text>
              {state === 'failed' && <Press inset radius={10} accessibilityRole="button" accessibilityLabel={w.again} onPress={() => again(round + 1)} style={{ height: 44, paddingHorizontal: 8, marginRight: -8, justifyContent: 'center' }}><Text style={[{ fontSize: 16, fontWeight: '600' }, line]}>{w.again}</Text></Press>}
            </View>
          )}
        </View>
      </Animated.View>
      <View accessibilityLiveRegion="polite" style={s.said}><Text>{!open || !text ? '' : state === 'failed' ? w.failed : got ? (got.list.length ? w.count(got.list.length) : w.none(got.text)) : ''}</Text></View>
    </View>
  );
}

/** What you typed is lighter, so the eye goes to what is still missing. */
function Hit({ text, find }: { text: string; find: string }) {
  const t = useTheme();
  const i = find ? text.toLowerCase().indexOf(find.toLowerCase()) : -1;
  if (i < 0) return <Text style={{ fontWeight: '500' }}>{text}</Text>;
  return <Text style={{ fontWeight: '500' }}>{text.slice(0, i)}<Text style={{ color: t.quiet, fontWeight: '400' }}>{text.slice(i, i + find.length)}</Text>{text.slice(i + find.length)}</Text>;
}

const s = StyleSheet.create({
  list: { position: 'absolute', left: 0, right: 0, top: 0, paddingTop: 12 },
  row: { minHeight: 48, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
  say: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  said: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0.01 },
});
