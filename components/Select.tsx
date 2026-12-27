import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AIR, insetOf, seat, Shell, useField, useFieldTheme, type FieldProps } from './field';
import { inline, type Fit } from './fit';
import { Popup, rimOf, Rows } from './popup';
import { Sign } from './parts';
import { Press, tick, webKeys, wordOf } from './theme';
import { Text } from './words';

type Option = { id: string; label: string; note?: string; icon?: string; disabled?: boolean; /** A title above it, where a new group starts. */ group?: string };
type Props = Fit & Omit<FieldProps, 'onChange' | 'check'> & { options: Option[]; onChange: (id: string) => void; /** What to say when nothing was picked. */ need?: string };

/** Pick one from a list. It opens with the chosen one exactly where it already stood, so your eye stays there. */
export function Select({ options, onChange, need, placeholder: hold, ...p }: Props) {
  const t = useFieldTheme(p.look, p.disabled), placeholder = hold ?? wordOf(t, 'pick');
  const f = useField({ value: p.value, error: p.error, held: p.held, disabled: p.disabled, check: (v) => !v && need });
  const [open, setOpen] = useState(false);
  const [mark, setMark] = useState<number | null>(null);
  const now = options.find((o) => o.id === p.value);
  const show = () => { if (p.disabled) return; tick(); setMark(null); setOpen(true); };
  // A form that finds this empty brings people here, and a press on the frame opens it.
  useEffect(() => { f.input.current = { focus: show }; });
  const inside = p.place === 'inside';
  // The list lies over the field so that the chosen words do not move by a single point, whatever the field looks like.
  const side = now ? 6 + rimOf(t) - insetOf(t) + (now.icon ? AIR : 0) : 0, low = now && inside ? 8 : 0;
  const anchor = { current: { measureInWindow: (go: any) => f.box.current?.measureInWindow((x: number, y: number, w: number, h: number) => go(x - side, y + low, w + side * 2, h)) } };
  return (
    <View collapsable={false}>
      <Shell {...p} f={{ ...f, focus: f.focus || open }} filled={!!now} start={now?.icon ? <Sign d={now.icon} size={20} color={t.text} /> : undefined} end={<View style={s.sign}><Sign d="M8 10l4-4 4 4M8 14l4 4 4-4" size={20} color={t.quiet} /></View>}>
        <Press
          testID={p.testID}
          veil="transparent" touch={`${t.text}12`}
          disabled={p.disabled}
          accessibilityRole="combobox"
          accessibilityLabel={`${p.label}, ${now?.label ?? inline(placeholder)}`}
          accessibilityState={{ expanded: open, disabled: p.disabled }}
          aria-expanded={open}
          aria-haspopup={'listbox' as never}
          {...(f.wrong ? ({ 'aria-invalid': true } as object) : null)}
          accessibilityHint={f.reason ?? p.accessibilityHint ?? t.words.list}
          onFocus={() => f.wires.onFocus()}
          onBlur={() => f.wires.onBlur()}
          onPress={show}
          reach
          {...webKeys({ ArrowDown: show, ArrowUp: show, Enter: show, ' ': show })}
          style={[seat(p, t), { justifyContent: 'center', outlineWidth: 0 }]}
        >
          <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[s.text, { color: now ? t.text : t.quiet, fontFamily: t.font, opacity: inside && !now ? 0 : 1 }]}>{now?.label ?? placeholder}</Text>
        </Press>
      </Shell>
      <Popup testID={p.testID} open={open} onClose={() => setOpen(false)} anchor={anchor} label={p.label} role="none" match over={now ? (mark ?? 22) + 6 : undefined}>
        <Rows testID={p.testID} role="listbox" label={p.label} ticks rows={options.map((o) => ({ ...o, on: o.id === p.value }))} start={options.findIndex((o) => o.id === p.value)} onMark={setMark} onPick={(r) => { tick(); setOpen(false); if (r.id !== p.value) onChange(r.id); }} />
      </Popup>
    </View>
  );
}

const s = StyleSheet.create({ text: { fontSize: 16 }, sign: { marginEnd: -5 } });
