import React, { useLayoutEffect, useState } from 'react';
import { Platform, View, type TextInputProps } from 'react-native';
import { CharacterCount, endOf, useEnd } from './CharacterCount';
import { join, restOf, Shell, useCaret, useField, useFieldTheme, useHandle, type FieldProps, type FieldRef } from './field';
import { within } from './fit';
import { Melt, useSoft } from './parts';
import { roomy } from './theme';
import { Room } from './FieldError';
import { type HTMLElement } from './web';
import { Text, TextInput } from './words';

type Props = FieldProps & { /** Lines it has when empty. */ from?: number; /** Lines it grows to. Then the text scrolls inside. */ to?: number; /** Counts near the end. On its own it never cuts off what someone pastes. It counts what people see, so an emoji is one, and next to it `input.maxLength` is counted the same way. */ max?: number; /** The count is there from the start: `always` says 140 left, `of` says 0 / 140. Without `max` it counts towards `input.maxLength`. */ count?: 'always' | 'of'; /** The typing ends at `max`, and what is pasted is cut there. It counts like the count does, an emoji is one. With a `maxLength` as well, the smaller of the two ends it. */ hard?: boolean; /** For everything the input itself can do. */ input?: TextInputProps; ref?: React.Ref<FieldRef> };

const LINE = 23, SOFT = 20;

/** Grows with what you write. The first line never moves, and the line you are on stays in view. */
export function TextArea({ from = 3, to = 8, max, count, hard, input: yours, ref, ...p }: Props) {
  const t = useFieldTheme(p.look, p.disabled);
  const s = styles(t);
  const { shown, stop, input } = endOf({ max, count, hard, input: yours });
  const f = useField(p), id = input?.testID ?? p.testID;
  useHandle(ref, f.input, () => p.onChange(''));
  const caret = useCaret(f.input), type = useEnd({ max: stop, value: p.value, onChange: p.onChange, input: f.input, caret });
  // A hidden copy of the text says how high it is. An input can not say that when it gets shorter.
  const [text, setText] = useState(0);
  const [line, setLine] = useState(LINE);
  const want = Math.min(to * line, Math.max(from * line, text));
  const face = { color: t.text, fontFamily: t.font };
  // Longer than the box: at both ends the lines melt away instead of being cut in half.
  const long = text > to * line + 1, [mask, soft] = useSoft(SOFT), [ends, setEnds] = useState([false, true]);
  const look = (e?: any) => {
    if (Platform.OS === 'web') { const el = f.input.current as HTMLElement | null; if (el) soft(long ? el.scrollTop : 0, long ? el.scrollHeight - el.clientHeight - el.scrollTop : 0); return; }
    if (e) { const { contentOffset: a, contentSize: b, layoutMeasurement: c } = e.nativeEvent, next = [a.y > 2, b.height - c.height - a.y > 2]; setEnds((o) => (o.join() === next.join() ? o : next)); }
  };
  useLayoutEffect(() => { look(); }, [long, text, p.value]); // eslint-disable-line react-hooks/exhaustive-deps
  // A phone has no masks. It needs to know the ground, and only the filled look has one of its own.
  const ground = Platform.OS !== 'web' && long && t.look === 'filled' ? (f.focus ? t.surface : t.muted) : undefined;
  // Where the browser can do it, the line grows by itself in the same moment. Else it follows the copy.
  const air = p.place === 'inside' ? 10 : 20;
  const high = { fieldSizing: 'content', width: '100%', height: 'auto', minHeight: want + air, maxHeight: to * line + air, flexGrow: 0, flexShrink: 0, flexBasis: 'auto' };
  return (
    <Shell {...p} testID={id} f={f} filled={!!p.value} tall foot={shown ? <CharacterCount testID={within(id, 'count')} value={p.value} max={shown} from={count && shown} show={count === 'of' ? 'of' : 'left'} /> : undefined}>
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
            {...join({
              value: p.value,
              onChangeText: type,
              placeholder: p.place === 'inside' && !f.focus ? undefined : p.placeholder,
              placeholderTextColor: t.quiet,
              accessibilityLabel: `${p.label}${p.optional ? `, ${restOf(t, p.optional)}` : ''}`,
              maxFontSizeMultiplier: 1.4,
              scrollEnabled: text > to * line,
              onScroll: look,
              textAlignVertical: 'top',
              ...(stop !== undefined ? caret.wires : null),
              ...f.wires,
              onSubmitEditing: undefined,
              submitBehavior: 'newline',
              returnKeyType: 'default',
              style: [s.text, s.input, p.place === 'inside' && { paddingTop: 0 }, face, Platform.OS === 'web' ? ({ ...high, outlineStyle: 'none', overflowY: text > to * line ? 'auto' : 'hidden', resize: 'none', scrollbarWidth: 'thin', scrollPaddingBlock: SOFT, ...mask } as object) : null],
            }, input)}
          />
            {!!ground && ends[0] && <View style={[s.end, { top: 0 }]}><Melt size={SOFT} color={ground} /></View>}
            {!!ground && ends[1] && <View style={[s.end, { bottom: 0 }]}><Melt at="bottom" size={SOFT} color={ground} /></View>}
          </View>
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
  end: { position: 'absolute', left: 0, right: 0, pointerEvents: 'none' },
}));
