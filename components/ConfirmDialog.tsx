import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Dialog } from './Dialog';
import { FieldError } from './FieldError';
import { within, type Fit } from './fit';
import { TextField } from './TextField';
import { roomOf, tick, useTheme, useTwice } from './theme';
import { Text } from './words';

type Props = Fit & {
  open: boolean;
  onClose: () => void;
  /** Once, when it is really gone. */
  onClosed?: () => void;
  /** It has to be answered: only the two buttons close it. A press outside, Escape and Android's back do nothing. Without it all of them mean no. */
  must?: boolean;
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
  /** What it says when it did not work: a line of yours, or what your server said. A function gets the error, as in `(e) => e.message`. Too long for people to read, and the plain line stands there instead. */
  failed?: string | ((error: any) => string | undefined);
  /** For what can never come back: people type this word first. */
  word?: string;
  /** Off for a question where nothing is lost. */
  danger?: boolean;
  place?: 'middle' | 'bottom';
  /** What stays free on both sides of it on a small screen. At the bottom, below it as well. */
  inset?: number;
  /** The button it grows out of, or a view around it. A browser finds the one that was pressed by itself. */
  from?: React.RefObject<any>;
  /** Stays in the view it stands in, as its last child. */
  inside?: boolean;
  /** It always has a window of its own, over tab bars and headers, unless it is `inside`. You may say it, as on a Sheet. */
  over?: true;
};

const FAILED = 'That did not work. Nothing was changed.', LONGEST = 140;

/** Asks before something is gone. The safe answer has the focus, so Enter by mistake costs nothing. */
export function ConfirmDialog({ open, onClose, onClosed, must, title, note, confirm, busy, keep = 'Keep it', onConfirm, failed = FAILED, word, danger = true, place, inset, from, inside, testID, accessibilityHint }: Props) {
  const t = useTheme();
  const [state, setState] = useState<'ask' | 'busy' | 'failed'>('ask');
  const [typed, setTyped] = useState(''), [why, setWhy] = useState<string | undefined>();
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  // Once is once, also with two quick presses of Enter.
  const works = useRef(false), twice = useTwice();
  useEffect(() => { works.current = false; if (open) { setState('ask'); setTyped(''); } }, [open]);
  const right = !word || typed.trim().toLowerCase() === word.toLowerCase();
  const go = async (press?: unknown) => {
    if (works.current || twice(press)) return;
    try {
      const work = onConfirm();
      if (!work) return onClose();
      works.current = true;
      setState('busy');
      await work;
      if (here.current) { tick('done'); onClose(); }
    } catch (e) {
      works.current = false;
      if (!here.current) return;
      let x: unknown;
      // Without a connection there may be nothing to read. Then the plain line says it.
      try { x = typeof failed === 'function' && failed(e ?? new Error()); } catch {}
      tick('limit');
      setWhy(typeof x === 'string' && x.length <= LONGEST ? x : undefined);
      setState('failed');
    }
  };
  const working = state === 'busy';
  return (
    <Dialog
      testID={testID}
      accessibilityHint={accessibilityHint}
      open={open}
      onClosed={onClosed}
      onClose={() => { if (!working && !must) onClose(); }}
      must={must || working}
      role="alertdialog"
      title={title}
      place={place}
      inset={inset}
      from={from}
      inside={inside}
      width={380}
      actions={[
        { id: 'keep', label: keep, onPress: onClose, disabled: working, first: !word },
        { id: 'confirm', label: confirm, kind: danger ? 'danger' : 'main', busy: working, busyLabel: busy, disabled: !right, onPress: go },
      ]}
    >
      <View style={{ gap: roomOf(t, word ? 16 : 0) }}>
        {!!note && <Text maxFontSizeMultiplier={1.4} style={{ fontSize: 16, lineHeight: 23, color: t.quiet, fontFamily: t.font }}>{note}</Text>}
        {!!word && <View style={{ gap: roomOf(t, 8) }}><Text aria-hidden maxFontSizeMultiplier={1.4} style={{ fontSize: 14, lineHeight: 19, color: t.quiet, fontFamily: t.font }}>Type “{word}” to go on</Text><TextField place="hidden" label={`Type ${word} to go on`} lines={0} value={typed} onChange={setTyped} disabled={working} input={{ testID: within(testID, 'word'), autoCapitalize: 'none', autoCorrect: false, onSubmitEditing: (e) => right && go(e) }} /></View>}
        {state === 'failed' && <View style={{ paddingTop: roomOf(t, note || word ? 12 : 0) }}><FieldError testID={within(testID, 'error')} lines={1}>{(typeof failed === 'string' ? failed : why) || FAILED}</FieldError></View>}
      </View>
    </Dialog>
  );
}
