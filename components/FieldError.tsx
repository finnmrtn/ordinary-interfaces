import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { penOf, useTheme } from './theme';

type Props = { /** What is wrong and how to fix it. Empty while all is well. */ children?: string; /** Shown while nothing is wrong. */ hint?: string; /** Keep this many lines free, so nothing below moves. */ lines?: number; /** A sign in front of the reason. */ sign?: boolean; nativeID?: string };

/** A small solid sign. At this size a ring and a mark in it would run into each other. */
function Alert() {
  const t = useTheme();
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={10} fill={t.danger} />
      <Path d="M12 7v5.500M12 16.600h.010" stroke={t.surface} strokeWidth={Math.min(2.8, Math.max(2.4, penOf(t, 16)))} strokeLinecap={t.ends === 'sharp' ? 'square' : 'round'} />
    </Svg>
  );
}

/** The line under a field. The hint makes room for the reason, and the reason is read out once. */
export function FieldError({ children, hint, lines = 1, sign = true, nativeID }: Props) {
  const t = useTheme();
  const text = children || hint || '';
  // Whatever was there when the page came does not need an entrance.
  const [first] = useState(text);
  const [moved, setMoved] = useState(false);
  if (!moved && text !== first) setMoved(true);
  return (
    <View nativeID={nativeID} accessibilityLiveRegion={children ? 'polite' : 'none'} style={{ minHeight: lines * 20, flexShrink: 1 }}>
      {!!text && (
        <Animated.View key={text} entering={moved ? FadeInDown.duration(180).withInitialValues({ transform: [{ translateY: -5 }] }) : undefined} exiting={FadeOut.duration(60)} style={s.row}>
          {!!children && sign && <View aria-hidden style={s.sign}><Alert /></View>}
          <Text maxFontSizeMultiplier={1.4} style={[s.text, { color: children ? t.danger : t.quiet, fontFamily: t.font }]}>{text}</Text>
        </Animated.View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  sign: { height: 20, marginLeft: -1, justifyContent: 'center' },
  text: { flexShrink: 1, fontSize: 14, lineHeight: 20 },
});
