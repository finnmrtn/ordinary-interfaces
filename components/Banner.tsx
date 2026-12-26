import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Sign, SIGNS } from './parts';
import { ground, onColor, Press, useTheme, type Look } from './theme';

type Props = { open?: boolean; /** One line that says what is going on. */ title: string; note?: string; tone?: 'info' | 'good' | 'wait' | 'bad'; action?: { label: string; onPress: () => void }; /** Gives it a cross. Remember that it was closed, and it stays closed. */ onClose?: () => void; look?: Look };
const BANG = 'M12 6v7M12 17.500v.1';
// Flat ends draw nothing on a dot this short, so there it gets a length of its own.
const FLAT = 'M12 4.800v8.200M12 15.600v3.600';
const SIGN = { info: 'M12 11v7M12 6.500v.1', good: SIGNS.check, wait: BANG, bad: BANG }, SHARP = { info: 'M12 11v8.200M12 4.800v3.600', good: SIGNS.check, wait: FLAT, bad: FLAT };

/** One important line above the rest. It makes room for itself and gives it back, so the page never jumps. */
export function Banner({ open = true, title, note, tone = 'info', action, onClose, look }: Props) {
  const t = useTheme(look);
  const [tall, setTall] = useState(0);
  const [there, setThere] = useState(open);
  if (open && !there) setThere(true);
  const [first] = useState(open);
  const h = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    h.value = open ? withSpring(1, t.spring) : withTiming(0, { duration: 200 });
    if (open) return;
    const id = setTimeout(() => setThere(false), 210);
    return () => clearTimeout(id);
  }, [open, h, t.spring]);
  const room = useAnimatedStyle(() => ({ height: tall ? Math.max(0, h.value) * tall : first ? undefined : 0, opacity: Math.min(1, Math.max(0, h.value * 2 - 0.6)) }));
  const paint = { info: t.text, good: t.good, wait: '#f4b000', bad: t.danger }[tone];
  const words = { color: t.text, fontFamily: t.font, fontSize: 16, lineHeight: 22 };
  // Very round corners need more room, so the sign does not slip into the bend.
  const bare = t.look === 'plain', r = Math.min(t.radius, 24), pad = bare ? 0 : Math.max(14, Math.min(Math.round(r * 0.7), 16));
  return (
    <Animated.View style={[{ overflow: 'hidden' }, room]}>
      {there && (
        <View onLayout={(e) => setTall(e.nativeEvent.layout.height)} role={(tone === 'bad' ? 'alert' : 'status') as never} style={[s.box, tall ? s.free : null, { borderRadius: r, paddingHorizontal: pad, paddingVertical: bare ? (onClose ? 11 : 4) : 14 }, ground(t)]}>
          <View aria-hidden style={[s.sign, { backgroundColor: paint }]}><Sign d={(t.ends === 'sharp' ? SHARP : SIGN)[tone]} size={16} color={tone === 'info' ? t.surface : onColor(paint)} /></View>
          <View style={{ flex: 1 }}>
            <Text maxFontSizeMultiplier={1.4} style={[words, { fontWeight: '500' }]}>{title}</Text>
            {!!note && <Text maxFontSizeMultiplier={1.4} style={[words, { fontSize: 14, lineHeight: 20, marginTop: 1, color: t.look === 'filled' ? t.text : t.quiet }]}>{note}</Text>}
            {!!action && <View style={s.row}><Press give={0.03} radius={Math.min(t.radius, 14)} hitSlop={4} accessibilityRole="button" accessibilityLabel={action.label} onPress={action.onPress} style={[s.act, { backgroundColor: t.look === 'filled' ? t.surface : t.muted }]}><Text maxFontSizeMultiplier={1.4} style={[words, { fontSize: 15, fontWeight: '500' }]}>{action.label}</Text></Press></View>}
          </View>
          {!!onClose && <Press radius={Math.min(t.radius, 14)} hitSlop={{ top: 6, bottom: 6, left: 14, right: 6 }} accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={s.close}><Sign d={SIGNS.cross} size={20} color={t.text} /></Press>}
        </View>
      )}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  box: { flexDirection: 'row', gap: 10 },
  free: { position: 'absolute', left: 0, right: 0, top: 0 },
  // As tall as one line of the title, so both sit on the same middle.
  sign: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', marginTop: 10 },
  act: { minHeight: 36, paddingHorizontal: 14, paddingVertical: 6, justifyContent: 'center' },
  close: { width: 32, height: 32, margin: -5, alignItems: 'center', justifyContent: 'center' },
});
