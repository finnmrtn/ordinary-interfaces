import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from './Button';
import { Popup, useOpener } from './popup';
import { tick, useTheme } from './theme';

type Props = { /** What it is about, and the words on the button. */ label: string; /** Your own button. */ button?: (show: () => void, open: boolean) => React.ReactNode; /** What is in it. A text is set for you. */ children: React.ReactNode | ((close: () => void) => React.ReactNode); width?: number; side?: 'bottom' | 'top'; align?: 'start' | 'center' | 'end' };

/** More about something, right next to it. It grows out of what you pressed and turns to where there is room. */
export function Popover({ label, button, children, width = 280, side, align = 'center' }: Props) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const anchor = useOpener(open, 'dialog');
  const show = () => { tick(); setOpen(true); };
  const what = typeof children === 'function' ? children(() => setOpen(false)) : children;
  return (
    <View style={s.around}>
      <View ref={anchor} collapsable={false} style={{ flexShrink: 1 }}>
        {button ? button(show, open) : <Button kind="quiet" label={label} onPress={show} />}
        <Popup open={open} onClose={() => setOpen(false)} anchor={anchor} label={label} width={width} side={side} align={align} pad={16}>
          {typeof what === 'string' ? <Text maxFontSizeMultiplier={1.4} style={{ fontSize: 16, lineHeight: 23, color: t.text, fontFamily: t.font }}>{what}</Text> : what}
        </Popup>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  // As wide as its button in a column, in the middle of a row.
  around: { flexDirection: 'row' },
});
