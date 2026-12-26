import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Sign, SIGNS } from './parts';
import { ground, onColor, Press, useTheme, type Look } from './theme';

type Props = { open?: boolean; /** One line that says what is going on. */ title: string; note?: string; tone?: 'info' | 'good' | 'wait' | 'bad'; action?: { label: string; onPress: () => void }; /** Gives it a cross. Remember that it was closed, and it stays closed. */ onClose?: () => void; look?: Look };
const SIGN = { info: 'M12 11.500v5M12 7.500v.1', good: SIGNS.check, wait: 'M12 7v6M12 16.500v.1', bad: 'M12 7v6M12 16.500v.1' };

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
  return (
    <Animated.View style={[{ overflow: 'hidden' }, room]}>
      {there && (
        <View onLayout={(e) => setTall(e.nativeEvent.layout.height)} role={(tone === 'bad' ? 'alert' : 'status') as never} style={[s.box, tall ? s.free : null, { borderRadius: t.radius }, ground(t)]}>
          <View aria-hidden style={[s.sign, { backgroundColor: paint }]}><Sign d={SIGN[tone]} size={18} color={tone === 'info' ? t.surface : tone === 'good' ? '#ffffff' : onColor(paint)} /></View>
          <View style={{ flex: 1, paddingTop: 2 }}>
            <Text maxFontSizeMultiplier={1.4} style={[words, { fontWeight: '500' }]}>{title}</Text>
            {!!note && <Text maxFontSizeMultiplier={1.4} style={[words, { fontSize: 15 }]}>{note}</Text>}
            {!!action && <Press inset radius={8} hitSlop={8} accessibilityRole="button" accessibilityLabel={action.label} onPress={action.onPress} style={s.act}><Text maxFontSizeMultiplier={1.4} style={[words, { fontWeight: '600' }]}>{action.label}</Text><Sign d={SIGNS.right} size={18} color={t.text} /></Press>}
          </View>
          {!!onClose && <Press inset radius={12} accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={s.close}><Sign d={SIGNS.cross} size={18} color={t.text} /></Press>}
        </View>
      )}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  box: { flexDirection: 'row', gap: 12, padding: 14 },
  free: { position: 'absolute', left: 0, right: 0, top: 0 },
  sign: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  act: { alignSelf: 'flex-start', minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6 },
  close: { width: 40, height: 40, margin: -7, alignItems: 'center', justifyContent: 'center' },
});
