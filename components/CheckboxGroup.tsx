import React, { useRef } from 'react';
import { View } from 'react-native';
import { Checkbox } from './Checkbox';
import { useTheme } from './theme';

type Item = { id: string; label: string; note?: string; disabled?: boolean };
type Props = { label: string; items: Item[]; value: string[]; onChange: (ids: string[]) => void; /** The line on top that ticks them all. */ all?: string };

/** Tick them all at once and they follow one after the other. */
export function CheckboxGroup({ label, items, value, onChange, all }: Props) {
  const t = useTheme();
  // Only a press on the top line makes a wave. A single tick answers at once.
  const wave = useRef(false);
  const free = items.filter((i) => !i.disabled).map((i) => i.id);
  const have = free.filter((id) => value.includes(id)).length;
  const keep = value.filter((id) => !free.includes(id));
  return (
    <View role="group" accessibilityLabel={label}>
      {all && (
        <Checkbox
          label={all}
          value={have === 0 ? false : have === free.length ? true : 'mixed'}
          onChange={() => {
            wave.current = true;
            onChange(have === free.length ? keep : [...keep, ...free]);
          }}
        />
      )}
      <View style={all ? { marginLeft: 11, paddingLeft: 25, borderLeftWidth: 1.5, borderLeftColor: t.muted } : undefined}>
        {items.map((it, i) => (
          <Checkbox
            key={it.id}
            {...it}
            wait={wave.current ? i * 45 : 0}
            value={value.includes(it.id)}
            onChange={(on) => {
              wave.current = false;
              onChange(on ? [...value, it.id] : value.filter((id) => id !== it.id));
            }}
          />
        ))}
      </View>
    </View>
  );
}
