import React, { useEffect, useId, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Button } from './Button';
import { Around, corner, floats, useLeave } from './popup';
import { useTheme } from './theme';

export type DialogAction = { label: string; onPress: () => void; kind?: 'main' | 'quiet' | 'danger'; busy?: boolean; busyLabel?: string; disabled?: boolean; /** Has the focus when it opens. */ first?: boolean };
type Props = {
  open: boolean;
  /** Escape, a press outside, Android's back. */
  onClose: () => void;
  title: string;
  /** A text is set for you. Long content scrolls, the title and the buttons stay. */
  children?: React.ReactNode;
  /** At most two or three. The one people came for goes last. */
  actions?: DialogAction[];
  /** In the middle, or at the bottom where a thumb is. */
  place?: 'middle' | 'bottom';
  width?: number;
  /** Has to be answered. A press outside does nothing. */
  must?: boolean;
  role?: 'dialog' | 'alertdialog';
};
const web = Platform.OS === 'web';
const NONE = { head: -1, body: -1, foot: -1 };
// Where the last press was. The dialog comes from that side.
let spot: { x: number; y: number } | null = null;
if (web && typeof document !== 'undefined') document.addEventListener('pointerdown', (e) => { spot = { x: e.clientX, y: e.clientY }; }, true);

/** A question over the screen. Focus goes in, stays in and comes back to where it was. */
export function Dialog({ open, onClose, title, children, actions = [], place = 'middle', width = 400, must, role = 'dialog' }: Props) {
  const t = useTheme();
  const win = useWindowDimensions();
  const id = useId().replace(/:/g, '');
  const { there, p } = useLeave(open);
  const panel = useRef<any>(null), foot = useRef<any>(null);
  const [from, setFrom] = useState({ x: 0, y: 0 });
  // How tall its parts are: the title, what is in between, the buttons.
  const [part, setPart] = useState(NONE);
  const [y, setY] = useState(0);
  useEffect(() => { if (open) setFrom(spot ? { x: (spot.x - win.width / 2) * 0.08, y: (spot.y - win.height / 2) * 0.08 } : { x: 0, y: 24 }); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!there || !web) return;
    const lead = actions.findIndex((a) => a.first);
    const el = panel.current as HTMLElement | null;
    const go = lead >= 0 ? foot.current?.querySelectorAll('[role=button],button')[lead] : el?.querySelector('input,textarea') ?? el;
    go?.focus({ preventScroll: true });
    // The page behind stays where it is, and does not get wider when its scroll bar goes.
    const { style, clientWidth } = document.documentElement, old = [style.overflow, style.paddingRight];
    style.paddingRight = `${window.innerWidth - clientWidth}px`;
    style.overflow = 'hidden';
    return () => { [style.overflow, style.paddingRight] = old; };
  }, [there]); // eslint-disable-line react-hooks/exhaustive-deps

  const shade = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value) * 0.42 }));
  const low = place === 'bottom';
  const box = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 1.6), transform: [{ translateX: low ? 0 : from.x * (1 - p.value) }, { translateY: low ? 60 * (1 - p.value) : from.y * (1 - p.value) }, { scale: low ? 1 : 0.95 + p.value * 0.05 }] }));

  // It is as tall as what it holds and grows or shrinks with it. The buttons ride on its lower edge.
  const most = win.height - (low ? 24 : 48), has = !!children && typeof children !== 'boolean';
  const known = part.head >= 0 && (!has || part.body >= 0) && (!actions.length || part.foot >= 0);
  const full = part.head + (has ? part.body : 0) + (actions.length ? part.foot : 0), tall = Math.min(full, most), more = full > most + 1;
  const h = useSharedValue(0);
  useEffect(() => { if (!there) { h.value = 0; setPart(NONE); setY(0); } }, [there, h]);
  useEffect(() => { if (there && known) h.value = h.value ? withSpring(tall, t.spring) : tall; }, [there, known, tall, h, t.spring]);
  const grow = useAnimatedStyle(() => ({ height: h.value || undefined }));
  const size = (k: keyof typeof part) => (n: number) => setPart((o) => (Math.abs(o[k] - n) < 0.5 ? o : { ...o, [k]: n }));
  const line = (at: 'top' | 'bottom', on: boolean) => <View aria-hidden style={[s.line, { [at]: 0, backgroundColor: `${t.text}14`, opacity: on ? 1 : 0 }]} />;
  // Two short words fit next to each other. Longer ones go on top of each other, the main one first.
  const pile = actions.length > 2 || (actions.length > 1 && actions.some((a) => a.label.length > 15));
  if (!there) return null;
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={() => { if (!must) onClose(); }}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#111113' }, shade]} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[s.stage, { justifyContent: low ? 'flex-end' : 'center' }]}>
        <Around onPress={must ? undefined : onClose} />
        <Animated.View
          ref={panel}
          role={role as never}
          aria-modal
          aria-labelledby={`${id}-t`}
          accessibilityViewIsModal
          onAccessibilityEscape={onClose}
          {...(web ? ({ tabIndex: -1 } as object) : {})}
          style={[s.panel, floats(t), { width: Math.min(width, win.width - 24), maxHeight: most, borderRadius: corner(t, 14), pointerEvents: open ? 'auto' : 'none' }, box, grow]}
        >
          <View style={s.fix} onLayout={(e) => size('head')(e.nativeEvent.layout.height)}>
            <Text nativeID={`${id}-t`} accessibilityRole="header" maxFontSizeMultiplier={1.4} style={[s.title, { color: t.text, fontFamily: t.font }]}>{title}</Text>
          </View>
          {has && (
            <View style={s.body}>
              <ScrollView
                style={{ flexGrow: 0, flexShrink: 1 }}
                contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 1, paddingBottom: actions.length ? 1 : 24 }}
                scrollEnabled={more}
                bounces={false}
                keyboardShouldPersistTaps="handled"
                scrollEventThrottle={32}
                onScroll={(e) => setY(e.nativeEvent.contentOffset.y)}
                onContentSizeChange={(_, all) => size('body')(all)}
                {...(web && more ? ({ tabIndex: 0, role: 'group', 'aria-label': title } as object) : {})}
              >
                {typeof children === 'string' ? <Text maxFontSizeMultiplier={1.4} style={[s.text, { color: t.quiet, fontFamily: t.font }]}>{children}</Text> : children}
              </ScrollView>
              {line('top', more && y > 1)}
              {line('bottom', more && y < full - most - 1)}
            </View>
          )}
          {!!actions.length && (
            <View ref={foot} onLayout={(e) => size('foot')(e.nativeEvent.layout.height)} style={[s.fix, s.foot, { flexDirection: pile ? 'column-reverse' : 'row' }]}>
              {actions.map(({ first, kind, ...a }, i) => <View key={i} style={pile ? undefined : { flex: 1 }}><Button {...a} kind={kind ?? (i === actions.length - 1 ? 'main' : 'quiet')} /></View>)}
            </View>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  stage: { flex: 1, alignItems: 'center', padding: 12 },
  panel: { overflow: 'hidden', outlineWidth: 0 },
  fix: { flexShrink: 0 },
  body: { flexShrink: 1, minHeight: 0 },
  line: { position: 'absolute', left: 0, right: 0, height: 1, pointerEvents: 'none' },
  title: { fontSize: 20, lineHeight: 26, fontWeight: '600', letterSpacing: -0.3, paddingHorizontal: 24, paddingTop: 22, paddingBottom: 8 },
  text: { fontSize: 16, lineHeight: 23 },
  foot: { gap: 8, padding: 14, paddingTop: 20, marginTop: 'auto' },
});
