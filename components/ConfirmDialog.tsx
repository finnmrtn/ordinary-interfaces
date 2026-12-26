import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Dialog } from './Dialog';
import { FieldError } from './FieldError';
import { TextField } from './TextField';
import { tick, useTheme } from './theme';

type Props = {
  open: boolean;
  onClose: () => void;
  /** Name the thing: Delete “Sunday bread”? */
  title: string;
  /** What is gone afterwards, and what stays. */
  note?: string;
  /** What happens, in words. Not Yes, not OK. */
  confirm: string;
  /** What the button says while it works. */
  busy?: string;
  keep?: string;
  /** May take its time. It closes when it is done, and stays when it fails. */
  onConfirm: () => void | Promise<unknown>;
  failed?: string;
  /** For what can never come back: people type this word first. */
  word?: string;
  /** Off for a question where nothing is lost. */
  danger?: boolean;
  place?: 'middle' | 'bottom';
};

/** Asks before something is gone. The safe answer has the focus, so Enter by mistake costs nothing. */
export function ConfirmDialog({ open, onClose, title, note, confirm, busy, keep = 'Keep it', onConfirm, failed = 'That did not work. Nothing was changed.', word, danger = true, place }: Props) {
  const t = useTheme();
  const [state, setState] = useState<'ask' | 'busy' | 'failed'>('ask');
  const [typed, setTyped] = useState('');
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  useEffect(() => { if (open) { setState('ask'); setTyped(''); } }, [open]);
  const right = !word || typed.trim().toLowerCase() === word.toLowerCase();
  const go = async () => {
    const work = onConfirm();
    if (!work) return onClose();
    setState('busy');
    try { await work; if (here.current) { tick('done'); onClose(); } } catch { if (here.current) { tick('limit'); setState('failed'); } }
  };
  const working = state === 'busy';
  return (
    <Dialog
      open={open}
      onClose={() => { if (!working) onClose(); }}
      must={working}
      role="alertdialog"
      title={title}
      place={place}
      width={380}
      actions={[
        { label: keep, onPress: onClose, disabled: working, first: !word },
        { label: confirm, kind: danger ? 'danger' : 'main', busy: working, busyLabel: busy, disabled: !right, onPress: go },
      ]}
    >
      <View style={{ gap: word ? 16 : 0 }}>
        {!!note && <Text maxFontSizeMultiplier={1.4} style={{ fontSize: 16, lineHeight: 23, color: t.quiet, fontFamily: t.font }}>{note}</Text>}
        {!!word && <TextField label={`Type ${word} to go on`} lines={0} value={typed} onChange={setTyped} disabled={working} input={{ autoCapitalize: 'none', autoCorrect: false, onSubmitEditing: () => right && go() }} />}
        {state === 'failed' && <View style={{ paddingTop: note || word ? 12 : 0 }}><FieldError lines={1}>{failed}</FieldError></View>}
      </View>
    </Dialog>
  );
}
