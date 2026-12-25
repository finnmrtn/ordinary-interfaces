import React, { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { type FieldProps } from './field';
import { SwapSign } from './parts';
import { TextField } from './TextField';
import { Press, tick, useTheme } from './theme';

type Props = FieldProps & {
  /** A new one, or the one people already have. Password managers need to know. */
  fresh?: boolean;
  /** A word or an eye on the right. */
  toggle?: 'word' | 'eye';
  words?: [show: string, hide: string];
  /** Your rules for passwords that a phone makes up, in Apple's format. */
  rules?: string;
  icon?: string;
};

const EYE = 'M3 12s3.300-6 9-6 9 6 9 6-3.300 6-9 6-9-6-9-6zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 1 0 0-5';
const SHUT = 'M4 10.500c1.800 2.700 4.600 4.200 8 4.200s6.200-1.500 8-4.200M12 14.700V18M6.800 13.200 5 16M17.200 13.200 19 16';

/** Shows and hides what you typed. The cursor stays where it was. */
export function PasswordField({ fresh, toggle = 'word', words = ['Show', 'Hide'], rules, ...p }: Props) {
  const t = useTheme(p.look);
  const [open, setOpen] = useState(false);
  const field = useRef<any>(null);
  const at = useRef({ start: 0, end: 0 });
  // iOS empties a hidden field on the first key after it was hidden. This remembers that it is about to.
  const shut = useRef(false);
  const flip = () => {
    tick();
    const el = Platform.OS === 'web' ? field.current : null;
    const had = el && document.activeElement === el;
    if (el) at.current = { start: el.selectionStart ?? p.value.length, end: el.selectionEnd ?? p.value.length };
    shut.current = open && Platform.OS === 'ios';
    setOpen(!open);
    // Changing the kind of an input throws the cursor to the start. It goes back before anyone sees it.
    if (el) requestAnimationFrame(() => { if (had) el.focus(); el.setSelectionRange?.(at.current.start, at.current.end); });
  };
  const change = (x: string) => {
    const lost = shut.current && x.length === 1 && p.value.length > 1;
    shut.current = false;
    p.onChange(lost ? p.value + x : x);
  };
  const label = `${words[open ? 1 : 0]} ${p.label}`;
  return (
    <TextField
      {...p}
      ref={field}
      onChange={change}
      input={{
        secureTextEntry: !open,
        autoComplete: fresh ? 'new-password' : 'current-password',
        textContentType: fresh ? 'newPassword' : 'password',
        passwordRules: rules,
        autoCapitalize: 'none',
        autoCorrect: false,
        spellCheck: false,
      }}
      end={
        // Pressing it with a mouse must not take the cursor out of the field.
        <View {...(Platform.OS === 'web' ? ({ onMouseDown: (e: any) => e.preventDefault() } as object) : {})}>
          <Press inset radius={Math.max(4, t.radius - 6)} accessibilityRole="button" accessibilityLabel={label} disabled={p.disabled} onPress={flip} style={[s.press, toggle === 'eye' ? { width: 44 } : { minWidth: 52 }]}>
            {toggle === 'eye' ? <SwapSign d={open ? SHUT : EYE} size={22} color={t.text} /> : (
              <View>
                {/* Both words lie on top of each other, so the button keeps its width. */}
                {words.map((w, i) => <Text key={w} numberOfLines={1} maxFontSizeMultiplier={1.3} aria-hidden style={[s.word, { color: t.text, fontFamily: t.font, opacity: (i === 1) === open ? 1 : 0 }, i === 1 && s.over]}>{w}</Text>)}
              </View>
            )}
          </Press>
        </View>
      }
    />
  );
}

const s = StyleSheet.create({
  press: { height: 40, marginRight: -8, alignItems: 'center', justifyContent: 'center' },
  word: { fontSize: 15, fontWeight: '500', textAlign: 'center' },
  over: { position: 'absolute', left: -20, right: -20 },
});
