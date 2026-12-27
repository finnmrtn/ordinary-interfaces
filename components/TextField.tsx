import React from 'react';
import { Platform, StyleSheet, View, type TextInputProps } from 'react-native';
import { CharacterCount, useEnd } from './CharacterCount';
import { Come, insetOf, join, seat, Shell, useCaret, useField, useFieldTheme, useHandle, type FieldProps, type FieldRef } from './field';
import { inline, within } from './fit';
import { Sign, SIGNS } from './parts';
import { Press, wordOf } from './theme';
import { Text, TextInput } from './words';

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
  /** A path on a 24 grid, in front. Or a drawing of your own, 20 wide. */
  icon?: string | React.ReactElement;
  /** Words that belong to the text but are not typed, such as € or kg. */
  before?: string;
  after?: string;
  /** A cross that empties it, while there is something in it. Your words are what it is called: Clear and the label without them. */
  clear?: boolean | string;
  /** Counts near the end. On its own it never cuts off what someone pastes. */
  max?: number;
  /** The count is there from the start: `always` says 140 left, `of` says 0 / 140. */
  count?: 'always' | 'of';
  /** The typing ends at `max`, and what is pasted is cut there. It counts like the count does, an emoji is one. Not together with `maxLength`. */
  hard?: boolean;
  /** Anything else on the right. */
  end?: React.ReactNode;
  /** Lies on top of the line, for instance while one text turns into another. */
  over?: React.ReactNode;
  /** Someone came in, or left. */
  onEnter?: () => void;
  onLeave?: () => void;
  /** For everything the input itself can do, such as the return key. */
  input?: TextInputProps;
  ref?: React.Ref<FieldRef>;
};

/** A line to write in. Its name stays readable, and the line below is always there, so nothing jumps. */
export function TextField({ kind = 'text', icon, before, after, clear, max, count, hard, end, over, input, ref, onEnter, onLeave, ...p }: Props) {
  const t = useFieldTheme(p.look, p.disabled);
  const f = useField(p), id = input?.testID ?? p.testID;
  useHandle(ref, f.input, () => p.onChange(''));
  const caret = useCaret(f.input), type = useEnd({ max: hard ? max : undefined, value: p.value, onChange: p.onChange, input: f.input, caret });
  const text = { color: t.text, fontFamily: t.font };
  const part = (x: string) => <Text aria-hidden numberOfLines={1} maxFontSizeMultiplier={1.4} style={[s.part, { color: t.quiet, fontFamily: t.font }, p.place === 'inside' && s.low]}>{x}</Text>;
  // The round cross lies in the round end of the box, with the same gap on all sides.
  const pad = insetOf(t), pull = -11 - pad + Math.min(pad, 15);
  // Inside the box the name uses the place of the placeholder, so that one waits for the focus.
  const hold = p.place === 'inside' && !f.focus ? undefined : p.placeholder;
  const showParts = p.place !== 'inside' || f.focus || !!p.value;
  const crossed = !!p.value && !p.disabled;
  return (
    <Shell
      {...p}
      testID={id}
      f={f}
      filled={!!p.value}
      start={typeof icon === 'string' ? <Sign d={icon} size={20} color={t.quiet} /> : icon}
      foot={max ? <CharacterCount testID={within(id, 'count')} value={p.value} max={max} from={count && max} show={count === 'of' ? 'of' : 'left'} /> : undefined}
      end={clear || end ? (
        <>
          {clear && (
            <Come on={crossed} style={[s.clear, { marginRight: end ? -8 : pull }]}>
              <Press testID={within(id, 'clear')} inset radius={22} veil="transparent" touch={`${t.text}12`} give={0.08} tabIndex={crossed ? 0 : -1} accessibilityRole="button" accessibilityLabel={typeof clear === 'string' ? clear : wordOf(t, 'clear', inline(p.label))} onPress={() => { p.onChange(''); f.input.current?.focus(); }} style={s.clear}>
                <View style={[s.cross, { backgroundColor: `${t.text}1c` }]}><Sign d={SIGNS.cross} size={14} color={t.text} /></View>
              </Press>
            </Come>
          )}
          {end}
        </>
      ) : undefined}
    >
      <View style={s.line}>
        {!!before && showParts && part(before)}
        <TextInput
          ref={f.input}
          {...join({
            value: p.value,
            onChangeText: type,
            placeholder: hold,
            placeholderTextColor: t.quiet,
            accessibilityLabel: `${p.label}${p.optional ? `, ${typeof p.optional === 'string' ? p.optional : 'optional'}` : ''}${after ? `, ${after}` : ''}`,
            maxFontSizeMultiplier: 1.4,
            selectionColor: Platform.OS === 'web' ? undefined : t.accent,
            ...KIND[kind],
            ...(hard ? caret.wires : null),
            ...f.wires,
            onFocus: () => { f.wires.onFocus(); onEnter?.(); },
            onBlur: () => { f.wires.onBlur(); onLeave?.(); },
            style: [s.input, text, seat(p, t), Platform.OS === 'web' ? ({ outlineStyle: 'none', textOverflow: 'ellipsis' } as object) : null],
          }, input)}
        />
        {!!after && showParts && part(after)}
        {over}
      </View>
    </Shell>
  );
}

const s = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  input: { flex: 1, minWidth: 0, padding: 0, fontSize: 16, fontWeight: '400' },
  part: { fontSize: 16 },
  low: { marginTop: 16 },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  cross: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
