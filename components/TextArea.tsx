import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { CharacterCount } from './CharacterCount';
import { Shell, useField, type FieldProps } from './field';
import { useTheme } from './theme';

type Props = FieldProps & { /** Lines it has when empty. */ from?: number; /** Lines it grows to. Then the text scrolls inside. */ to?: number; /** Counts near the end. It never cuts off what someone pastes. */ max?: number; input?: TextInputProps };

const LINE = 23;

/** Grows with what you write. The first line never moves, and the line you are on stays in view. */
export function TextArea({ from = 3, to = 8, max, input, ...p }: Props) {
  const t = useTheme(p.look);
  const f = useField(p);
  // A hidden copy of the text says how high it is. An input can not say that when it gets shorter.
  const [text, setText] = useState(0);
  const [line, setLine] = useState(LINE);
  const want = Math.min(to * line, Math.max(from * line, text));
  const h = useSharedValue(want);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Growing has to be there at once, or the line you write in is cut off. Shrinking may take its time.
    h.value = !ready || want > h.value ? want : withTiming(want, { duration: 180 });
    if (text) setReady(true);
  }, [want, h, ready, text]);
  const size = useAnimatedStyle(() => ({ height: h.value }));
  const face = { color: t.text, fontFamily: t.font };
  return (
    <Shell {...p} f={f} filled={!!p.value} tall foot={max ? <CharacterCount value={p.value} max={max} /> : undefined}>
      <View style={s.pad}>
        <View aria-hidden style={s.ghost}>
          <Text maxFontSizeMultiplier={1.4} onLayout={(e) => setText(e.nativeEvent.layout.height)} style={[s.text, face]}>{`${p.value}\u200b`}</Text>
          <Text maxFontSizeMultiplier={1.4} onLayout={(e) => setLine(e.nativeEvent.layout.height)} style={[s.text, face, s.one]}>A</Text>
        </View>
        <Animated.View style={size}>
          <TextInput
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
            style={[s.text, s.input, face, Platform.OS === 'web' ? ({ outlineStyle: 'none', overflowY: text > to * line ? 'auto' : 'hidden', resize: 'none', scrollbarWidth: 'thin' } as object) : null]}
          />
        </Animated.View>
      </View>
    </Shell>
  );
}

const s = StyleSheet.create({
  pad: { paddingVertical: 5, marginBottom: 6 },
  text: { fontSize: 16, lineHeight: LINE, fontWeight: '400', ...(Platform.OS === 'web' ? ({ whiteSpace: 'pre-wrap', wordBreak: 'break-word' } as object) : {}) },
  input: { flex: 1, padding: 0, margin: 0 },
  ghost: { position: 'absolute', left: 0, right: 0, top: 0, opacity: 0, pointerEvents: 'none', height: 0, overflow: 'hidden' },
  one: { position: 'absolute' },
});
