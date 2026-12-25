import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { Sign } from './parts';
import { useTheme } from './theme';

type Props = { /** What is wrong and how to fix it. Empty while all is well. */ children?: string; /** Shown while nothing is wrong. */ hint?: string; /** Keep this many lines free, so nothing below moves. */ lines?: number; /** A sign in front of the reason. */ sign?: boolean; nativeID?: string };

const ALERT = 'M12 8v4.500M12 16h.010M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 1 0 0-17';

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
          {!!children && sign && <View aria-hidden style={s.sign}><Sign d={ALERT} size={16} color={t.danger} /></View>}
          <Text maxFontSizeMultiplier={1.4} style={[s.text, { color: children ? t.danger : t.quiet, fontFamily: t.font }]}>{text}</Text>
        </Animated.View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  sign: { height: 20, justifyContent: 'center' },
  text: { flexShrink: 1, fontSize: 14, lineHeight: 20 },
});
