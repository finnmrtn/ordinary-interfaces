import React, { useRef } from 'react';
import { View } from 'react-native';
import { Checkbox } from './Checkbox';
import { within, type Fit } from './fit';
import { ground, roomOf, useTheme, type Look } from './theme';

type Item = { id: string; label: string; note?: string; disabled?: boolean };
type Props = Fit & { /** Read out, not drawn. Write your own heading above when people should see one. */ label: string; items: Item[]; value: string[]; onChange: (ids: string[]) => void; /** The line on top that ticks them all. */ all?: string; /** The boxes after the words. */ end?: boolean; /** The boxes in the middle of their lines, also where there is a note. */ middle?: boolean; /** A thin line between the rows. */ lines?: boolean; /** One ground under all of them. They stand free without it. */ look?: Look };

/** Tick them all at once and they follow one after the other. */
export function CheckboxGroup({ label, items, value, onChange, all, end, middle, lines, look = 'plain', testID }: Props) {
  const t = useTheme();
  // Only a press on the top line makes a wave. A single tick answers at once.
  const wave = useRef(false);
  const free = items.filter((i) => !i.disabled).map((i) => i.id);
  const full = free.length > 0 && free.every((id) => value.includes(id));
  const keep = value.filter((id) => !free.includes(id));
  const block = look !== 'plain';
  return (
    <View testID={testID} role="group" accessibilityLabel={label} style={block && [ground({ ...t, look }), { borderRadius: t.radius, paddingVertical: roomOf(t, 6), paddingHorizontal: roomOf(t, Math.max(16, Math.min(Math.round(t.radius * 0.72), 22))) }]}>
      {!!all && (
        <View style={{ paddingBottom: roomOf(t, 6), marginBottom: roomOf(t, 6), borderBottomWidth: 1, borderBottomColor: (lines && t.line) || `${t.text}14` }}>
          <Checkbox
            testID={within(testID, 'all')}
            label={all}
            end={end}
            middle={middle}
            // What is fixed counts too: with one of them on it is never "none".
            value={full ? true : items.some((i) => value.includes(i.id)) ? 'mixed' : false}
            onChange={() => {
              wave.current = true;
              onChange(full ? keep : [...keep, ...free]);
            }}
          />
        </View>
      )}
      {items.map((it, i) => {
        const box = (
          <Checkbox
            key={it.id}
            testID={within(testID, it.id)}
            {...it}
            end={end}
            middle={middle}
            wait={wave.current ? i * 45 : 0}
            value={value.includes(it.id)}
            onChange={(on) => {
              wave.current = false;
              onChange(on ? [...value, it.id] : value.filter((id) => id !== it.id));
            }}
          />
        );
        return lines && i < items.length - 1 ? <View key={it.id} style={{ borderBottomWidth: 1, borderBottomColor: t.line ?? `${t.text}14` }}>{box}</View> : box;
      })}
    </View>
  );
}
