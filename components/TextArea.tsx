import React, { useState } from 'react';
import { Platform, Text, TextInput, View, type TextInputProps } from 'react-native';
import { CharacterCount } from './CharacterCount';
import { Shell, useField, useFieldTheme, type FieldProps } from './field';
import { roomy } from './theme';
import { Room } from './FieldError';

type Props = FieldProps & { /** Lines it has when empty. */ from?: number; /** Lines it grows to. Then the text scrolls inside. */ to?: number; /** Counts near the end. It never cuts off what someone pastes. */ max?: number; input?: TextInputProps };

const LINE = 23;

/** Grows with what you write. The first line never moves, and the line you are on stays in view. */
export function TextArea({ from = 3, to = 8, max, input, ...p }: Props) {
  const t = useFieldTheme(p.look, p.disabled);
  const s = styles(t);
  const f = useField(p);
  // A hidden copy of the text says how high it is. An input can not say that when it gets shorter.
  const [text, setText] = useState(0);
  const [line, setLine] = useState(LINE);
  const want = Math.min(to * line, Math.max(from * line, text));
  const face = { color: t.text, fontFamily: t.font };
  // Where the browser can do it, the line grows by itself in the same moment. Else it follows the copy.
  const air = p.place === 'inside' ? 10 : 20;
  const high = { fieldSizing: 'content', width: '100%', height: 'auto', minHeight: want + air, maxHeight: to * line + air, flexGrow: 0, flexShrink: 0, flexBasis: 'auto' };
  return (
    <Shell {...p} f={f} filled={!!p.value} tall foot={max ? <CharacterCount value={p.value} max={max} /> : undefined}>
      <View style={s.pad}>
        <View aria-hidden style={s.ghost}>
          <Text maxFontSizeMultiplier={1.4} onLayout={(e) => setText(e.nativeEvent.layout.height)} style={[s.text, face]}>{`${p.value}\u200b`}</Text>
          <Text maxFontSizeMultiplier={1.4} onLayout={(e) => setLine(e.nativeEvent.layout.height)} style={[s.text, face, s.one]}>A</Text>
        </View>
        {/* The line you write in is there at once, or it would be cut off. The box around it follows. */}
        <Room still={!f.focus} style={{ height: want }}>
          <View style={[s.reach, p.place === 'inside' && s.under]}><TextInput
            ref={f.input}
            multiline
            value={p.value}
            onChangeText={p.onChange}
            placeholder={p.place === 'inside' && !f.focus ? undefined : p.placeholder}
            placeholderTextColor={t.quiet}
            accessibilityLabel={`${p.label}${p.optional ? `, ${typeof p.optional === 'string' ? p.optional : 'optional'}` : ''}`}
            maxFontSizeMultiplier={1.4}
            scrollEnabled={text > to * line}
            textAlignVertical="top"
            {...f.wires}
            onSubmitEditing={undefined}
            submitBehavior="newline"
            returnKeyType="default"
            {...input}
            style={[s.text, s.input, p.place === 'inside' && { paddingTop: 0 }, face, Platform.OS === 'web' ? ({ ...high, outlineStyle: 'none', overflowY: text > to * line ? 'auto' : 'hidden', resize: 'none', scrollbarWidth: 'thin' } as object) : null]}
          /></View>
        </Room>
      </View>
    </Shell>
  );
}

const styles = roomy((r) => ({
  // A new line comes out from behind the edge while the box grows, and never lies on it.
  pad: { paddingTop: r(5), paddingBottom: r(6), ...(Platform.OS === 'web' ? ({ clipPath: 'inset(-7px -10px)' } as object) : {}) },
  text: { fontSize: 16, lineHeight: LINE, fontWeight: '400', ...(Platform.OS === 'web' ? ({ whiteSpace: 'pre-wrap', wordBreak: 'break-word' } as object) : {}) },
  // The line reaches into the air around it, so a finger always lands on it and long text scrolls up to the edge.
  reach: { position: 'absolute', left: 0, right: 0, top: -10, bottom: -10 },
  under: { top: 0 },
  input: { flex: 1, paddingHorizontal: 0, paddingTop: r(10), paddingBottom: r(10), margin: 0 },
  ghost: { position: 'absolute', left: 0, right: 0, top: 0, opacity: 0, pointerEvents: 'none', height: 0, overflow: 'hidden' },
  one: { position: 'absolute' },
}));
