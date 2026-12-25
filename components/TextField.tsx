import React, { useImperativeHandle } from 'react';
import { Platform, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { CharacterCount } from './CharacterCount';
import { Shell, useField, type FieldProps } from './field';
import { Sign, SIGNS } from './parts';
import { Press, useTheme } from './theme';

/** What people write. It picks the keyboard, the autofill and the capital letters. */
export type Kind = 'text' | 'name' | 'email' | 'phone' | 'number' | 'amount' | 'web' | 'street' | 'zip' | 'search';
const KIND: Record<Kind, TextInputProps> = {
  text: {},
  name: { autoComplete: 'name', autoCapitalize: 'words', autoCorrect: false },
  email: { inputMode: 'email', autoComplete: 'email', autoCapitalize: 'none', autoCorrect: false, spellCheck: false },
  phone: { inputMode: 'tel', autoComplete: 'tel' },
  number: { inputMode: 'numeric' },
  amount: { inputMode: 'decimal' },
  web: { inputMode: 'url', autoComplete: 'url', autoCapitalize: 'none', autoCorrect: false, spellCheck: false },
  street: { autoComplete: 'street-address', autoCapitalize: 'words' },
  zip: { autoComplete: 'postal-code', autoCapitalize: 'characters', autoCorrect: false },
  search: { inputMode: 'search', autoCorrect: false },
};

type Props = FieldProps & {
  kind?: Kind;
  /** A path on a 24 grid, in front. */
  icon?: string;
  /** Words that belong to the text but are not typed, such as € or kg. */
  before?: string;
  after?: string;
  /** A cross that empties it, while there is something in it. */
  clear?: boolean;
  /** Counts near the end. It never cuts off what someone pastes. */
  max?: number;
  /** Anything else on the right. */
  end?: React.ReactNode;
  /** Someone came in, or left. */
  onEnter?: () => void;
  onLeave?: () => void;
  /** For everything the input itself can do. */
  input?: TextInputProps;
  ref?: React.Ref<{ focus: () => void }>;
};

/** A line to write in. Its name stays readable, and the line below is always there, so nothing jumps. */
export function TextField({ kind = 'text', icon, before, after, clear, max, end, input, ref, onEnter, onLeave, ...p }: Props) {
  const t = useTheme(p.look);
  const f = useField(p);
  useImperativeHandle(ref, () => f.input.current, [f.input]);
  const text = { color: t.text, fontFamily: t.font };
  const part = (x: string) => <Text aria-hidden maxFontSizeMultiplier={1.4} style={[s.part, { color: t.quiet, fontFamily: t.font }]}>{x}</Text>;
  // Inside the box the name uses the place of the placeholder, so that one waits for the focus.
  const hold = p.place === 'inside' && !f.focus ? undefined : p.placeholder;
  const showParts = p.place !== 'inside' || f.focus || !!p.value;
  return (
    <Shell
      {...p}
      f={f}
      filled={!!p.value}
      start={icon ? <Sign d={icon} size={20} color={t.quiet} /> : undefined}
      foot={max ? <CharacterCount value={p.value} max={max} /> : undefined}
      end={clear || end ? (
        <>
          {clear && !!p.value && !p.disabled && (
            <Press inset radius={22} accessibilityRole="button" accessibilityLabel={`Clear ${p.label}`} onPress={() => { p.onChange(''); f.input.current?.focus(); }} style={s.clear}>
              <View style={[s.cross, { backgroundColor: t.look === 'filled' ? 'rgba(0,0,0,0.09)' : t.muted }]}><Sign d={SIGNS.cross} size={14} color={t.text} /></View>
            </Press>
          )}
          {end}
        </>
      ) : undefined}
    >
      <View style={s.line}>
        {!!before && showParts && part(before)}
        <TextInput
          ref={f.input}
          value={p.value}
          onChangeText={p.onChange}
          placeholder={hold}
          placeholderTextColor={t.quiet}
          accessibilityLabel={`${p.label}${p.optional ? `, ${typeof p.optional === 'string' ? p.optional : 'optional'}` : ''}${after ? `, ${after}` : ''}`}
          maxFontSizeMultiplier={1.4}
          selectionColor={Platform.OS === 'web' ? undefined : t.accent}
          {...KIND[kind]}
          {...f.wires}
          onFocus={() => { f.wires.onFocus(); onEnter?.(); }}
          onBlur={() => { f.wires.onBlur(); onLeave?.(); }}
          {...input}
          style={[s.input, text, { height: p.place === 'inside' ? 34 : p.small ? 42 : 50 }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
        />
        {!!after && showParts && part(after)}
      </View>
    </Shell>
  );
}

const s = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  input: { flex: 1, minWidth: 0, padding: 0, fontSize: 16, fontWeight: '400' },
  part: { fontSize: 16 },
  clear: { width: 44, height: 44, marginRight: -10, alignItems: 'center', justifyContent: 'center' },
  cross: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
