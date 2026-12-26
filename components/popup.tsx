import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { Drawn, Sign, SIGNS } from './parts';
import { light, Press, tick, useTheme, type Theme } from './theme';

const web = Platform.OS === 'web';
/** What floats stands out by a thin ring and hardly any shadow. In the dark the ring is light. */
export const floats = (t: Theme) => ({ backgroundColor: t.surface, boxShadow: light(t.surface) < 0.2 ? '0 0 0 1px rgba(255,255,255,0.12), 0 8px 24px rgba(0,0,0,0.3)' : '0 0 0 1px rgba(0,0,0,0.07), 0 6px 20px rgba(0,0,0,0.07)' });

/** The corner of a panel around things that have the corners of your theme: theirs, and the gap between them. */
export const corner = (t: Theme, gap: number) => Math.min(t.radius, 24) + Math.min(gap, t.radius);
/** Shortcuts are only worth their room where there is a keyboard. */
export const keyed = () => web && typeof matchMedia !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches;
/** Room at the sides of a row. Very round corners need a little more. */
export const rimOf = (t: Theme) => Math.max(12, Math.min(20, Math.round(t.radius * 0.72)) - 6);
/** What a marked row stands on. Red words do not go on the grey, so theirs is a breath of their own colour. */
export const marked = (t: Theme, danger?: boolean) => (danger ? `${t.danger}12` : t.muted);

/** Keeps a layer until it has left. It can be called back halfway. */
export function useLeave(open: boolean, ready = true) {
  const t = useTheme();
  const [there, setThere] = useState(open);
  const was = useRef<any>(null);
  if (open && !there) { if (web) was.current = document.activeElement; setThere(true); }
  const p = useSharedValue(0);
  // Whoever had the focus gets it back, unless it already went somewhere else.
  useEffect(() => {
    if (!web || !there) return;
    return () => { if (document.activeElement === document.body) was.current?.focus?.({ preventScroll: true }); };
  }, [there]);
  useEffect(() => {
    if (open) { if (ready) p.value = withSpring(1, t.spring); return; }
    p.value = withTiming(0, { duration: 120 });
    const id = setTimeout(() => setThere(false), 130);
    return () => clearTimeout(id);
  }, [open, ready, p, t.spring]);
  return { there, p };
}

/** Everything around a layer. In a browser it is no stop for the Tab key. */
export const Around = ({ onPress }: { onPress?: () => void }) => web
  ? <View aria-hidden style={StyleSheet.absoluteFill} {...({ onClick: onPress } as object)} />
  : <Pressable style={StyleSheet.absoluteFill} accessible={!!onPress} accessibilityRole="button" accessibilityLabel="Close" onPress={onPress} />;

type Spot = { x: number; y: number; w: number; h: number };
type PopupProps = {
  open: boolean;
  onClose: () => void;
  /** What it belongs to. */
  anchor: React.RefObject<any>;
  label: string;
  children: React.ReactNode;
  role?: 'dialog' | 'none';
  side?: 'bottom' | 'top';
  align?: 'start' | 'center' | 'end';
  width?: number;
  /** At least as wide as what it belongs to. */
  match?: boolean;
  /** Lies over what it belongs to, with this point of the content on its middle. */
  over?: number;
  pad?: number;
  /** Stays open and in place when the page behind it moves. */
  still?: boolean;
  /** Between the page and the panel, such as the thing it belongs to. It gets how far the panel is open. */
  behind?: (p: SharedValue<number>) => React.ReactNode;
};
const EDGE = 10, GAP = 6;

/**
 * One floating panel for everything that opens next to something. It goes where there is room, follows
 * when the page scrolls, closes on Escape and outside, and gives the focus back. When its content
 * changes size it grows, and stays where it is attached.
 */
export function Popup({ open, onClose, anchor, label, children, role = 'dialog', side = 'bottom', align = 'start', width, match, over, pad = 6, still, behind }: PopupProps) {
  const t = useTheme();
  const win = useWindowDimensions();
  const [at, setAt] = useState<Spot | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [flat, setFlat] = useState(0);
  const ready = !!at && !!size && !!flat;
  const { there, p } = useLeave(open, ready);
  const h = useSharedValue(0);
  const scroll = useRef<any>(null);
  const shut = useRef(onClose);
  shut.current = onClose;

  const look = useCallback(() => anchor.current?.measureInWindow?.((x: number, y: number, w: number, hh: number) => {
    if (y + hh < 0 || y > win.height) shut.current();
    else setAt((o) => (o && o.x === x && o.y === y && o.w === w && o.h === hh ? o : { x, y, w, h: hh }));
  }), [anchor, win.height]);
  useLayoutEffect(() => {
    if (!open) return;
    look();
    if (!web || still) return;
    window.addEventListener('scroll', look, true);
    return () => window.removeEventListener('scroll', look, true);
  }, [open, look, win.width, still]);
  useEffect(() => { if (!there) { setSize(null); setAt(null); setFlat(0); h.value = 0; } }, [there, h]);

  // Where there is room.
  const a = at ?? { x: 0, y: 0, w: 0, h: 0 }, full = size?.h ?? 0;
  const below = win.height - a.y - a.h - GAP - EDGE, above = a.y - GAP - EDGE;
  const fits = side === 'top' ? above >= full || above > below : full > below && above > below;
  // Once it is open it stays on its side, also when its content gets longer or shorter.
  const kept = useRef<boolean | null>(null);
  if (!open || !ready) kept.current = null;
  else if (kept.current === null) kept.current = fits;
  const up = over === undefined && (kept.current ?? fits);
  const most = over === undefined ? Math.max(96, up ? above : below) : Math.min(420, win.height - 2 * EDGE);
  const tall = Math.min(full, most);
  const mid = a.y + a.h / 2;
  const top = over === undefined ? a.y + a.h + GAP : Math.max(EDGE, Math.min(mid - over, win.height - EDGE - tall));
  const from = over === undefined ? 0 : Math.max(0, Math.min(top + over - mid, full - tall));
  const w = flat || width || 0;
  const wish = align === 'start' ? a.x : align === 'end' ? a.x + a.w - w : a.x + a.w / 2 - w / 2;
  const left = Math.max(EDGE, Math.min(wish, win.width - EDGE - w));
  useEffect(() => {
    if (!tall) return;
    h.value = h.value ? withSpring(tall, t.spring) : tall;
  }, [tall, h, t.spring]);
  useEffect(() => { if (ready && from) scroll.current?.scrollTo({ y: from, animated: false }); /* once, when it opens */ }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const origin = `${Math.round(Math.max(0, Math.min(w, a.x + a.w / 2 - left)))}px ${over !== undefined ? `${Math.round(over - from)}px` : up ? '100%' : '0%'}`;
  const bottom = a.y - GAP;
  const box = useAnimatedStyle(() => ({
    height: h.value || undefined,
    top: up ? bottom - h.value : top,
    opacity: Math.min(1, p.value * 1.5),
    transform: [{ scale: 0.94 + p.value * 0.06 }],
  }));
  if (!there) return null;
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      {behind?.(p)}
      <Around onPress={onClose} />
      <Animated.View
        role={role === 'none' ? undefined : role}
        aria-label={role === 'none' ? undefined : label}
        accessibilityViewIsModal
        onAccessibilityEscape={onClose}
        onLayout={(e) => { const x = e.nativeEvent.layout.width; setFlat((o) => (Math.abs(o - x) < 0.5 ? o : x)); }}
        style={[s.panel, floats(t), { left, width, minWidth: match ? a.w : 180, maxWidth: Math.min(win.width - 2 * EDGE, 380), borderRadius: t.radius, transformOrigin: origin as never, pointerEvents: open ? 'auto' : 'none' }, box]}
      >
        <ScrollView ref={scroll} bounces={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} scrollEnabled={full > most} contentContainerStyle={{ padding: pad }} onContentSizeChange={(cw, ch) => setSize({ w: cw, h: ch })}>
          {children}
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

/** Says on the button itself that something opens from it, whichever button it is. */
export function useOpener(open: boolean, kind: 'menu' | 'dialog' | 'listbox') {
  const ref = useRef<any>(null);
  useEffect(() => {
    const b = web ? (ref.current as HTMLElement | null)?.querySelector('[role=button],button') : null;
    b?.setAttribute('aria-haspopup', kind);
    b?.setAttribute('aria-expanded', String(open));
  });
  return ref;
}

export type Row = { id: string; label: string; note?: string; icon?: string; /** On the right, such as keys. */ end?: string; /** Goes one step deeper. */ deeper?: boolean; on?: boolean; /** One of several. */ one?: boolean; danger?: boolean; disabled?: boolean; /** A title above it, where a new group starts. */ group?: string; /** A thin line above it. */ line?: boolean };
/** For a finger that slides over the rows without having pressed one. */
export type Hand = { over: (x: number, y: number) => void; /** Takes the row under it. False when there is none. */ drop: () => boolean };
type RowsProps = { hand?: React.RefObject<Hand | null>; /** The rows come one after another, fast. */ stagger?: boolean;  rows: Row[]; label: string; role: 'menu' | 'listbox'; start?: number; onPick: (row: Row) => void; onDeeper?: (row: Row) => void; onBack?: () => void; /** Leaves room for ticks. */ ticks?: boolean; /** Tells where the middle of the first marked row is. */ onMark?: (y: number) => void };

/** The list in every popup. Arrows, Home, End, and typing the first letters of what you want. */
export function Rows({ rows, label, role, start = -1, onPick, onDeeper, onBack, ticks, onMark, hand, stagger }: RowsProps) {
  const t = useTheme();
  const id = useId().replace(/:/g, '');
  const box = useRef<any>(null), cells = useRef<any[]>([]);
  const [at, setAt] = useState(start);
  const word = useRef({ text: '', when: 0 });
  useEffect(() => { if (web) box.current?.focus({ preventScroll: true }); }, []);
  const go = (i: number) => { if (i < 0) return; setAt(i); if (web) cells.current[i]?.scrollIntoView?.({ block: 'nearest' }); };
  const under = useRef(-1), spots = useRef<{ when: number; all: ({ x: number; y: number; w: number; h: number } | undefined)[] }>({ when: 0, all: [] });
  if (hand) hand.current = {
    over: (x, y) => {
      if (Date.now() - spots.current.when > 150) {
        spots.current.when = Date.now();
        cells.current.slice(0, rows.length).forEach((c, i) => c?.measureInWindow((a: number, b: number, w: number, h: number) => { spots.current.all[i] = { x: a, y: b, w, h }; }));
      }
      const i = spots.current.all.findIndex((r, n) => !!r && !rows[n]?.disabled && x >= r.x && x <= r.x + r.w && y >= r.y && y < r.y + r.h);
      if (i === under.current) return;
      under.current = i;
      if (i >= 0) tick('step');
      setAt(i);
    },
    drop: () => { const r = rows[under.current]; under.current = -1; if (r) onPick(r); return !!r; },
  };
  const next = (i: number, by: number) => {
    for (let n = 0, k = i; n < rows.length; n++) { k = (k + by + rows.length) % rows.length; if (!rows[k].disabled) return k; }
    return -1;
  };
  const key = (e: any) => {
    const k: string = e.key, row = rows[at];
    const run = ({
      ArrowDown: () => go(next(at, 1)),
      ArrowUp: () => go(next(at < 0 ? 0 : at, -1)),
      Home: () => go(next(-1, 1)),
      End: () => go(next(0, -1)),
      Enter: () => row && onPick(row),
      ' ': () => { if (word.current.text && Date.now() - word.current.when < 700) type(' '); else if (row) onPick(row); },
      ArrowRight: () => { if (row?.deeper) onDeeper?.(row); },
      ArrowLeft: () => onBack?.(),
      Backspace: () => onBack?.(),
      Tab: () => {},
    } as Record<string, () => void>)[k];
    if (run) { e.preventDefault(); e.stopPropagation(); run(); }
    else if (k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); type(k); }
  };
  const type = (k: string) => {
    const w = word.current, fresh = Date.now() - w.when > 700;
    w.text = (fresh ? '' : w.text) + k.toLowerCase();
    w.when = Date.now();
    // The same letter again goes to the next one with that letter.
    const same = [...w.text].every((c) => c === w.text[0]), find = same ? w.text[0] : w.text;
    for (let n = 0; n < rows.length; n++) {
      const i = (Math.max(0, at) + (same ? 1 : 0) + n + rows.length) % rows.length;
      if (!rows[i].disabled && rows[i].label.toLowerCase().startsWith(find)) return go(i);
    }
  };
  const words = { fontFamily: t.font, fontSize: 16 };
  const signs = rows.some((r) => r.icon), rim = rimOf(t);
  return (
    <View ref={box} role={role as never} aria-label={label} style={{ outlineWidth: 0 }} {...(web ? ({ tabIndex: 0, onKeyDown: key, 'aria-activedescendant': at >= 0 ? `${id}-${at}` : undefined } as object) : {})}>
      {rows.map((r, i) => (
        <Come key={r.id} wait={stagger ? i * 22 : -1}>
        <View role="presentation" onPointerMove={() => { if (at !== i) setAt(i); }} onLayout={r.on && onMark ? (e) => onMark(e.nativeEvent.layout.y + e.nativeEvent.layout.height - (r.note ? 36 : 22)) : undefined}>
          {r.line && !!i && <View role="separator" style={[s.line, { marginHorizontal: rim, backgroundColor: `${t.text}14` }]} />}
          {!!r.group && <Text aria-hidden={web} maxFontSizeMultiplier={1.4} style={[s.group, { paddingHorizontal: rim, color: t.quiet, fontFamily: t.font, paddingTop: i ? 12 : 6 }]}>{r.group}</Text>}
          <Press
            ref={(el: any) => { cells.current[i] = el; }}
            nativeID={`${id}-${i}`}
            inset
            tabIndex={-1}
            radius={Math.max(4, t.radius - 6)}
            veil="transparent"
            disabled={r.disabled}
            accessibilityRole={(role === 'listbox' ? 'option' : r.on === undefined ? 'menuitem' : r.one ? 'menuitemradio' : 'menuitemcheckbox') as never}
            accessibilityLabel={`${r.label}${r.note ? `, ${r.note}` : ''}`}
            accessibilityState={{ disabled: r.disabled, selected: role === 'listbox' ? !!r.on : undefined, checked: role === 'menu' ? r.on : undefined }}
            {...(web ? ({ 'aria-selected': role === 'listbox' ? !!r.on : undefined, 'aria-checked': role === 'menu' ? r.on : undefined, 'aria-haspopup': r.deeper ? 'menu' : undefined } as object) : {})}
            onHoverOut={() => role === 'menu' && setAt((x) => (x === i ? -1 : x))}
            onPress={() => (r.deeper ? onDeeper?.(r) : onPick(r))}
            style={[s.row, { paddingHorizontal: rim, opacity: r.disabled ? 0.5 : 1, backgroundColor: i === at ? marked(t, r.danger) : 'transparent' }]}
          >
            {signs && <View style={{ width: 20 }}>{!!r.icon && <Sign d={r.icon} size={20} color={r.danger ? t.danger : t.text} />}</View>}
            <View style={{ flexGrow: 1, flexShrink: 1 }}>
              <Text maxFontSizeMultiplier={1.4} style={[words, { fontWeight: '500', color: r.danger ? t.danger : t.text }]}>{r.label}</Text>
              {!!r.note && <Text maxFontSizeMultiplier={1.4} style={{ fontSize: 14, lineHeight: 19, color: r.disabled ? t.text : t.quiet, fontFamily: t.font }}>{r.note}</Text>}
            </View>
            {!!r.end && <Text aria-hidden numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ fontSize: 14, color: t.quiet, fontFamily: t.font, paddingLeft: 12 }}>{r.end}</Text>}
            {r.deeper && <Sign d="M9.500 6.500L15 12l-5.500 5.500" size={18} color={t.quiet} />}
            {(ticks ? role === 'listbox' || r.on !== undefined : false) && <View style={{ width: 22 }}><Drawn d={SIGNS.check} on={!!r.on} size={22} color={t.text} /></View>}
          </Press>
        </View>
        </Come>
      ))}
    </View>
  );
}

function Come({ wait, children }: { wait: number; children: React.ReactNode }) {
  const t = useTheme();
  const v = useSharedValue(wait < 0 ? 1 : 0);
  useEffect(() => { if (wait >= 0) v.value = withDelay(wait, withSpring(1, t.spring)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, v.value), transform: [{ translateY: (1 - v.value) * -8 }] }));
  return wait < 0 ? <>{children}</> : <Animated.View role="presentation" style={style}>{children}</Animated.View>;
}

const s = StyleSheet.create({
  panel: { position: 'absolute', overflow: 'hidden' },
  row: { minHeight: 44, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: { height: 1, marginVertical: 6 },
  group: { fontSize: 14, paddingBottom: 4 },
});
