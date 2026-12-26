import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSeen } from './glance';
import { Sign, Spin, SwapText } from './parts';
import { buttonLook, ground, light, Press, roomOf, roomy, useTheme, type Theme } from './theme';

type Props = { label: string; onPress: () => void; /** A path on a 24 grid. */ icon?: string; /** A sign after the words, for where it leads. */ end?: string; /** How loud it is. One main button a screen, `danger` for what cannot be undone. */ kind?: 'main' | 'quiet' | 'line' | 'plain' | 'danger'; /** Short for kind="quiet". */ quiet?: boolean; small?: boolean; busy?: boolean; /** What it says meanwhile, with light running through it. With an icon, the ring takes its place. Without words there is only a ring. */ busyLabel?: string; disabled?: boolean };

const bare = (x: string) => x.replace(/[\d.,]/g, '');
/** Words that change roll over, so the button you pressed says what became of it. Until then they are plain text, which may take two lines. A price that counts along does not roll. */
function Words({ label, style }: { label: string; style: object }) {
  const [said, say] = useState(label), rolls = useRef(false), [, still] = useState(0);
  if (label !== said) rolls.current = label.length < 24 && said.length < 24 && bare(label) !== bare(said);
  useLayoutEffect(() => {
    say(label);
    if (!rolls.current) return;
    const id = setTimeout(() => { rolls.current = false; still((n) => n + 1); }, 500);
    return () => clearTimeout(id);
  }, [label]);
  return rolls.current ? <SwapText style={{ ...style, ...LINE }}>{said}</SwapText> : <Text maxFontSizeMultiplier={1.4} style={[{ textWrap: 'balance' } as object, style]}>{label}</Text>;
}
// The one that leaves may be longer than the one that comes. It is not cut for that.
const LINE = (Platform.OS === 'web' ? { overflow: 'visible', maxWidth: 'none' } : {}) as object;
/** For half a second after a change two texts are on their way. */
function useRolling(x: string) {
  const was = useRef(x), on = useRef(false), [, again] = useState(0);
  if (was.current !== x) { was.current = x; on.current = true; }
  useLayoutEffect(() => {
    if (!on.current) return;
    const id = setTimeout(() => { on.current = false; again((n) => n + 1); }, 500);
    return () => clearTimeout(id);
  }, [x]);
  return on.current;
}

/** The room on both sides of the words. */
const sideOf = (t: Theme, small?: boolean) => roomOf(t, small ? Math.max(14, Math.min(17, t.radius * 0.6)) : Math.max(20, Math.min(25, t.radius * 0.9)));
/** How far to pull a small button outwards so it stands in line with the words around it. Only in a style where buttons have no ground: there is nothing else to see. */
export const flush = (t: Theme, end = false) => (t.look === 'plain' ? -(sideOf(t, true) - (end ? 4 : 0)) : 0);

/** The plain one. Everything special has its own component. */
export function Button({ label, onPress, icon, end, quiet, kind = quiet ? 'quiet' : 'main', small, busy, busyLabel, disabled }: Props) {
  const t = useTheme();
  const calm = { ink: t.text, weight: '500' as const };
  const loud = kind === 'main' || kind === 'danger';
  const awake = {
    main: () => buttonLook(t),
    quiet: () => ({ ...calm, face: ground(t) }),
    line: () => ({ ...calm, face: ground({ ...t, look: 'outline' }) }),
    plain: () => ({ ...calm, face: { backgroundColor: 'transparent' } }),
    danger: () => buttonLook({ ...t, accent: t.danger, onAccent: t.onDanger }),
  }[kind]();
  // Asleep it has no colour at all. So the moment it can be used, the colour says it.
  const { ink, face, weight } = disabled ? { ...awake, ink: t.quiet, face: !loud ? awake.face : t.button === 'line' ? ground({ ...t, look: 'outline' }) : { backgroundColor: t.muted } } : awake;
  // Words that need two lines cannot roll. The ring stands in for them, and what it does is still read out.
  const says = busyLabel && Math.max(label.length, busyLabel.length) < 32 ? busyLabel : undefined;
  const at = useSharedValue(busy ? 1 : 0), [box, seen] = useSeen(!!busy), turns = busy && seen, rolling = useRolling(busy && says ? says : label);
  useEffect(() => {
    at.value = withTiming(busy ? 1 : 0, { duration: busy ? 160 : 110 });
  }, [busy, at]);
  const words = useAnimatedStyle(() => ({ opacity: says ? 1 : 1 - at.value }), [says]);
  const away = useAnimatedStyle(() => ({ opacity: 1 - at.value, transform: [{ scale: 1 - at.value * 0.3 }] }));
  const ring = useAnimatedStyle(() => ({ opacity: at.value, transform: [{ scale: 0.7 + at.value * 0.3 }] }));
  const size = small ? 18 : 20;
  const text = { color: ink, fontSize: small ? 15 : 16, fontWeight: weight };
  // Round ends eat into the room beside the words.
  const side = sideOf(t, small), s = styles(t);
  return (
    <Press
      ref={box}
      give={small ? 0.04 : 0.02}
      radius={small && t.radius > 10 ? Math.min(18, t.radius * 0.78) : t.radius}
      hitSlop={small ? 4 : undefined}
      veil={!loud || t.button !== 'solid' || disabled ? undefined : 'rgba(255,255,255,0.12)'}
      accessibilityRole="button"
      accessibilityLabel={busy && busyLabel ? busyLabel : label}
      accessibilityState={{ disabled, busy }}
      aria-busy={busy}
      disabled={disabled}
      onPress={() => !busy && onPress()}
      style={[s.box, small ? s.small : s.big, { paddingLeft: icon ? side - 4 : side, paddingRight: end ? side - 4 : side }, face]}
    >
      {/* The words keep their place while it works, so the button never changes size. */}
      <Animated.View style={[s.row, disabled && { opacity: 0.8 }, words]}>
        {icon && (
          <View>
            <Animated.View style={away}><Sign d={icon} size={size} color={ink} /></Animated.View>
            {turns && says && <Animated.View style={[s.over, ring]}><Spin color={ink} size={size} /></Animated.View>}
          </View>
        )}
        {says ? <SwapText busy={turns && !icon} low={light(ink) > 0.5 ? 0.82 : 0.68} down={!busy} hold={[label, says]} style={rolling ? { ...text, ...LINE } : text}>{busy ? says : label}</SwapText> : <Words label={label} style={{ flexShrink: 1, lineHeight: small ? 20 : 21, textAlign: 'center', fontFamily: t.font, ...text } as object} />}
        {end && <Animated.View style={away}><Sign d={end} size={size} color={ink} /></Animated.View>}
      </Animated.View>
      {turns && !says && <Animated.View style={[s.over, ring]}><Spin color={ink} size={small ? 18 : 22} /></Animated.View>}
    </Press>
  );
}

const styles = roomy((r, h) => ({
  box: { alignItems: 'center', justifyContent: 'center' },
  big: { minHeight: h(48), paddingVertical: r(10) },
  small: { minHeight: h(36), minWidth: 44, paddingVertical: r(6) },
  row: { flexDirection: 'row', alignItems: 'center', gap: r(8) },
  over: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
}));
