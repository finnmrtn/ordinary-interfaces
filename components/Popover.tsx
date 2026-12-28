import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import type { Fit } from './fit';
import { floats, Popup, Trigger, useOpener } from './popup';
import { tick, useTheme } from './theme';
import { Text } from './words';

type Props = Fit & { /** What it is about, and the words on the button. */ label: string; /** What is picked in it. The button says this instead, and changes while people pick. */ value?: string; small?: boolean; /** Your own button. */ button?: (show: () => void, open: boolean) => React.ReactNode; /** What is in it. A text is set for you. */ children: React.ReactNode | ((close: () => void) => React.ReactNode); width?: number; side?: 'bottom' | 'top'; align?: 'start' | 'center' | 'end'; /** Without a button: what is in it always stands there, where you put it. */ fixed?: boolean };

/** More about something, right next to it. It comes out of what you pressed, goes back into it, and turns to where there is room. */
export function Popover({ label, value, small, button, children, width = 280, side, align = 'center', fixed, testID, accessibilityHint }: Props) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const anchor = useOpener(open, 'dialog');
  const hides = useSharedValue(0), away = useAnimatedStyle(() => ({ opacity: 1 - hides.value }));
  const show = () => { tick(); setOpen(true); };
  const what = typeof children === 'function' ? children(() => setOpen(false)) : children;
  const inside = typeof what === 'string' ? <Text maxFontSizeMultiplier={1.4} style={{ fontSize: 16, lineHeight: 23, color: t.text, fontFamily: t.font }}>{what}</Text> : what;
  if (fixed) return <View testID={testID} role="group" aria-label={label} style={[floats(t), { width, maxWidth: '100%', borderRadius: t.radius, padding: PAD }]}>{inside}</View>;
  const face = (press: () => void, on: boolean) => (button ? button(press, on) : <Trigger testID={testID} accessibilityHint={accessibilityHint} label={value ?? label} small={small} arrow={value !== undefined} open={on} onPress={press} />);
  return (
    <View style={s.around}>
      <View ref={anchor} collapsable={false} style={{ flexShrink: 1 }}>
        <Animated.View style={away}>{face(show, open)}</Animated.View>
        <Popup testID={testID} open={open} onClose={() => setOpen(false)} anchor={anchor} label={label} width={width} side={side} align={align} pad={PAD} hides={hides} from={face(nop, open)}>
          {inside}
        </Popup>
      </View>
    </View>
  );
}
const nop = () => {}, PAD = 16;

const s = StyleSheet.create({
  // As wide as its button in a column, in the middle of a row.
  around: { flexDirection: 'row' },
});
