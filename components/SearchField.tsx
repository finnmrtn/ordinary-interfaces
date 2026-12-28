import React, { useEffect, useId, useRef, useState } from 'react';
import { StyleSheet, View, type TextInputProps } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useReducedMotion } from './calm';
import { AIR, highOf, insetOf, join, useFieldTheme, useHandle, type FieldProps, type FieldRef } from './field';
import { fade } from './FieldError';
import { within } from './fit';
import { useSeen } from './glance';
import { Sign } from './parts';
import { TextField } from './TextField';
import { kindOf, penOf, Press, roomOf, roomy, tick, useTheme, wordOf } from './theme';
import { MEASURED, useWay } from './way';
import { Text, Whole } from './words';

export type Found = { id: string; label: string; note?: string };
type Words = { /** What the cross is called. Without it, Clear and the label. */ clear?: string; cancel: string; recent: string; none: (text: string) => string; failed: string; again: string; count: (n: number) => string };
type Props = Pick<FieldProps, 'label' | 'placeholder' | 'look' | 'small' | 'place' | 'disabled' | 'testID' | 'accessibilityHint'> & {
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
  /** Your own words for this one. All others come from the `words` of your theme. */
  words?: Partial<Words>;
  /** For everything the input itself can do. */
  input?: TextInputProps;
  ref?: React.Ref<FieldRef>;
};
const CLOCK = 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16M12 8v4.300l2.800 1.700';

/** Search with an answer to every moment: before, during, nothing, broken. A late answer never replaces a newer one. */
export function SearchField({ value, onChange, find, onPick, recent = [], wait = 180, stay, words, place = 'hidden', input: yours, ref, ...p }: Props) {
  const t = useFieldTheme(p.look, p.disabled), calm = useReducedMotion(), way = useWay();
  const s = styles(t);
  // Everything below starts where the words and the sign in the field start.
  const list = useId().replace(/:/g, '');
  const pad = insetOf(t) || 12, out = insetOf(t) ? 0 : -12;
  const [taken, take] = useState('');
  const w: Words = { cancel: wordOf(t, 'cancel'), recent: wordOf(t, 'lately'), none: (x) => wordOf(t, 'nothing', x), failed: wordOf(t, 'searchFailed'), again: wordOf(t, 'again'), count: (n) => (wordOf(t, 'results', '', n)), ...words };
  const [open, setOpen] = useState(false);
  const [got, setGot] = useState<{ text: string; list: Found[] } | null>(null);
  const [state, setState] = useState<'still' | 'busy' | 'failed'>('still');
  const [at, setAt] = useState(-1);
  const [round, again] = useState(0);
  const input = useRef<any>(null), id = yours?.testID ?? p.testID;
  useHandle(ref, input, () => onChange(''));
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

  // Until the first answer is there, the words from before stay. Nothing goes away for an empty panel.
  const early = !!text && !got && state !== 'failed', asked = !!text && !early;
  const rows: Found[] = asked ? got?.list ?? [] : recent.map((x) => ({ id: x, label: x }));
  const pick = (it: Found) => { tick(); if (asked) { take(it.label); onPick(it); shut(); } else { onChange(it.label); input.current?.focus(); } };
  const shut = () => { setOpen(false); setAt(-1); input.current?.blur(); };
  const key = (e: any) => {
    const k = e.nativeEvent.key;
    if (p.disabled) return;
    if (k === 'ArrowDown' || k === 'ArrowUp') { if (!rows.length) return; e.preventDefault?.(); setAt((i) => (k === 'ArrowDown' ? (i + 1) % rows.length : (i <= 0 ? rows.length : i) - 1)); }
    else if (k === 'Enter' && rows[at]) { e.preventDefault?.(); e.stopPropagation?.(); pick(rows[at]); }
    else if (k === 'Escape') { e.preventDefault?.(); e.stopPropagation?.(); if (value) onChange(''); else shut(); }
  };

  const side = useSharedValue(0);
  const [wide, setWide] = useState(0);
  useEffect(() => { side.value = calm ? withTiming(open ? 1 : 0, fade(160)) : withSpring(open ? 1 : 0, t.spring); }, [open, side, calm, t.spring]);
  // The field makes room and the word is already there, whole. It never comes in as half a word.
  const cancel = useAnimatedStyle(() => ({ width: (calm ? (open ? 1 : 0) : Math.max(0, side.value)) * (wide + 14) }));
  const word = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, side.value * 3.4 - 2.4)), transform: [{ translateX: calm ? 0 : way * (1 - side.value) * 12 }] }));
  const h = useSharedValue(0);
  const [tall, setTall] = useState(0);
  const shows = (open || (!!stay && (!text || text !== taken))) && (asked || !!recent.length);
  useEffect(() => { h.value = shows ? withSpring(tall, t.spring) : withTiming(0, { duration: 160 }); }, [shows, tall, h, t.spring]);
  const room = useAnimatedStyle(() => ({ height: Math.max(0, h.value) }));
  const line = { color: t.text, fontFamily: t.font };
  // At twice the size a long word would leave no room to write in. Then the word stays smaller.
  const [row, setRow] = useState(0), long = !!row && w.cancel.length * 9 * t.grown > row * 0.45;
  const none = !!text && !!got && !got.list.length && state !== 'failed';
  // One list turns into the next in the same place.
  const which = state === 'failed' ? 'failed' : none ? 'none' : asked ? 'found' : 'recent';
  const turn = useSharedValue(1), shown = useRef(which);
  useEffect(() => { if (shown.current === which) return; shown.current = which; turn.value = 0; turn.value = withTiming(1, fade(200)); }, [which, turn]);
  const fresh = useAnimatedStyle(() => ({ opacity: turn.value, transform: [{ translateY: calm ? 0 : (1 - turn.value) * 6 }] }));
  return (
    <View>
      <View onLayout={(e) => setRow(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <TextField
            {...p}
            // With its name hidden and no hint there would be nothing but a glass.
            placeholder={p.placeholder ?? (place === 'hidden' ? p.label : undefined)}
            ref={input}
            place={place}
            lines={0}
            kind="search"
            icon={<Lens busy={state === 'busy'} />}
            clear={w.clear ?? true}
            value={value}
            onChange={(x) => { setOpen(true); onChange(x); }}
            onEnter={() => setOpen(true)}
            input={join({ onKeyPress: key, returnKeyType: 'search', ...({ role: 'combobox', 'aria-expanded': shows && open, 'aria-controls': list, 'aria-activedescendant': rows[at] ? `${list}-${at}` : undefined, 'aria-autocomplete': 'list' } as object) }, yours)}
          />
        </View>
        <Animated.View aria-hidden={!open} style={[{ height: highOf(t, p), pointerEvents: open ? 'auto' : 'none' }, cancel]}>
          <Animated.View style={[{ position: 'absolute', end: 0, bottom: (highOf(t, p) - 44) / 2 }, word]} onLayout={(e) => setWide(e.nativeEvent.layout.width)}>
            <Press testID={open ? within(id, 'close') : undefined} inset radius={10} tabIndex={open ? 0 : -1} accessibilityRole="button" accessibilityLabel={w.cancel} onPress={() => { onChange(''); shut(); }} style={{ height: 44, justifyContent: 'center' }}>
              <Text held={long} numberOfLines={1} maxFontSizeMultiplier={1.3} style={[{ fontSize: 16, fontWeight: '500' }, line]}>{w.cancel}</Text>
            </Press>
          </Animated.View>
        </Animated.View>
      </View>
      <Animated.View style={[{ overflow: 'hidden', marginHorizontal: out }, room]}>
        <Animated.View onLayout={(e) => setTall(e.nativeEvent.layout.height)} style={[s.list, fresh]}>
          {shows && !asked && <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={{ fontSize: 14, lineHeight: 20, color: t.quiet, fontFamily: t.font, paddingHorizontal: pad, paddingBottom: 4 }}>{w.recent}</Text>}
          <View testID={shows ? within(id, 'list') : undefined} nativeID={list} role={'listbox' as never} accessibilityLabel={p.label} style={{ opacity: state === 'busy' ? 0.5 : 1 }}>
            {shows && state !== 'failed' && rows.map((r, i) => (
              <Press key={r.id} testID={within(id, r.id)} nativeID={`${list}-${i}`} inset radius={Math.max(4, Math.min(t.radius, 24) - 4)} tabIndex={-1} accessibilityRole={kindOf('option')} aria-selected={i === at} accessibilityLabel={`${r.label}${r.note ? `, ${r.note}` : ''}`} onPress={() => pick(r)} style={[s.row, { paddingHorizontal: pad, backgroundColor: i === at ? t.muted : 'transparent' }]}>
                {/* The room of the clock stays, so every name stands under the word in the field, before and after the first letter. The line for nothing found stands there as well. */}
                <View style={{ width: 20, marginStart: -AIR }}>{!asked && <Sign d={CLOCK} size={20} color={t.quiet} />}</View>
                <View style={{ flex: 1 }}>
                  <Whole says={r.label} numberOfLines={1} maxFontSizeMultiplier={1.4} style={[{ fontSize: 16, lineHeight: 21 }, line]}><Hit text={r.label} find={asked ? text : ''} /></Whole>
                  {!!r.note && <Whole numberOfLines={1} maxFontSizeMultiplier={1.4} style={{ fontSize: 14, lineHeight: 19, color: t.quiet, fontFamily: t.font }}>{r.note}</Whole>}
                </View>
              </Press>
            ))}
          </View>
          {(none || state === 'failed') && shows && (
            <View style={[s.say, { paddingEnd: pad, paddingStart: pad + 20 - AIR + s.row.gap }, t.grown > 1 && { flexWrap: 'wrap' }]}>
              <Text maxFontSizeMultiplier={1.4} style={{ flexShrink: 1, fontSize: 16, color: t.quiet, fontFamily: t.font }}>{state === 'failed' ? w.failed : w.none(got?.text ?? text)}</Text>
              {state === 'failed' && <Press testID={within(id, 'again')} inset radius={10} accessibilityRole="button" accessibilityLabel={w.again} onPress={() => again(round + 1)} style={{ height: 44, paddingHorizontal: roomOf(t, 8), marginEnd: -roomOf(t, 8), justifyContent: 'center' }}><Text style={[{ fontSize: 16, fontWeight: '600' }, line]}>{w.again}</Text></Press>}
            </View>
          )}
        </Animated.View>
      </Animated.View>
      <View accessibilityLiveRegion="polite" style={s.said}><Text style={{ fontFamily: t.font }}>{!open || !text ? '' : state === 'failed' ? w.failed : got ? (got.list.length ? w.count(got.list.length) : w.none(got.text)) : ''}</Text></View>
    </View>
  );
}

const Line = Animated.createAnimatedComponent(Path);
/** The lens itself does the waiting: its handle goes in, and its ring starts to turn. */
function Lens({ busy }: { busy: boolean }) {
  const t = useTheme(), calm = useReducedMotion();
  const s = styles(t);
  const k = useSharedValue(busy ? 1 : 0), spin = useSharedValue(0), [box, seen] = useSeen(busy);
  useEffect(() => {
    k.value = withTiming(busy ? 1 : 0, calm ? fade(160) : { duration: busy ? 260 : 200, easing: Easing.out(Easing.cubic) });
    if (!busy || calm || !seen) return;
    spin.value = 0;
    spin.value = withRepeat(withTiming(1, { duration: 800, easing: Easing.linear }), -1);
    return () => cancelAnimation(spin);
  }, [busy, k, spin, calm, seen]);
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: k.value * 0.8 }, { translateY: k.value * 0.8 }, { rotate: `${spin.value * 360 * (k.value > 0.02 ? 1 : 0)}deg` }] }));
  const handle = useAnimatedProps(() => ({ strokeDashoffset: -7 * k.value, strokeOpacity: k.value > 0.9 ? 0 : 1 }));
  const faint = useAnimatedProps(() => ({ strokeOpacity: 0.25 + 0.75 * (1 - k.value) }));
  const arc = useAnimatedProps(() => ({ strokeOpacity: k.value }));
  const line = { stroke: t.quiet, strokeWidth: penOf(t, 20), strokeLinecap: t.ends === 'sharp' ? 'butt' : 'round' } as const;
  return (
    <View ref={box} style={[{ width: 20, height: 20 }, MEASURED]}>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" style={StyleSheet.absoluteFill}><Line animatedProps={handle} d="M20 20l-4.300-4.300" {...line} strokeDasharray={[7, 7]} /></Svg>
      <Animated.View style={[s.ring, move]}>
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none"><Line animatedProps={faint} d="M12 5.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 1 0 0-13" {...line} /><Line animatedProps={arc} d="M12 5.500a6.500 6.500 0 0 1 6.500 6.500" {...line} /></Svg>
      </Animated.View>
    </View>
  );
}

/** What you typed stays dark, the rest steps back. The width never changes, so nothing jumps. */
function Hit({ text, find }: { text: string; find: string }) {
  const t = useTheme();
  const i = find ? text.toLowerCase().indexOf(find.toLowerCase()) : -1;
  if (i < 0) return <Text style={{ fontWeight: '500' }}>{text}</Text>;
  const rest = (x: string) => (x ? <Text style={{ color: t.quiet }}>{x}</Text> : null);
  return <Text style={{ fontWeight: '500' }}>{rest(text.slice(0, i))}{text.slice(i, i + find.length)}{rest(text.slice(i + find.length))}</Text>;
}

const styles = roomy((r, h) => ({
  ring: { position: 'absolute', left: -20 / 24, top: -20 / 24, width: 20, height: 20 },
  list: { position: 'absolute', left: 0, right: 0, top: 0, paddingTop: r(12) },
  row: { minHeight: h(48), paddingVertical: r(8), flexDirection: 'row', alignItems: 'center', gap: r(10) },
  say: { minHeight: h(48), flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: r(12) },
  said: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0.01 },
}));
