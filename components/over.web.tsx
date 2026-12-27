import React, { useLayoutEffect, useRef, useState } from 'react';
import { View } from 'react-native';
// Only a browser has this one. An app for phones alone may know nothing of it, and never loads this file.
// @ts-ignore
import { createPortal } from 'react-dom';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Floor } from './reach';
import { runs, useWay } from './way';
import { document, getComputedStyle, type HTMLElement } from './web';

type Props = { /** Android's back. */ onBack: () => void; /** What it holds is on its way out. In a browser the page behind can be pressed at once. */ away?: boolean; children: React.ReactNode };

/** Where it goes: to the end of the page. Inside a Modal of the app it stays in there, because that one lets the focus go nowhere else. */
function homeOf(el: HTMLElement | null): HTMLElement {
  for (let e = el?.parentElement?.closest('[aria-modal="true"]'); e; e = e.parentElement?.closest('[aria-modal="true"]')) if (getComputedStyle(e).position === 'fixed') return e as HTMLElement;
  return document.body;
}

/**
 * A window of its own over everything, also over tab bars and headers. Here it is no Modal: the one of React Native Web
 * holds the focus itself, and so does the layer in it. When a list opened over the two they pulled at it, and afterwards
 * it was nowhere. The layer alone does it right, and Escape too.
 */
export function Window({ away, children }: Props) {
  const way = useWay(), mark = useRef<any>(null), [home, setHome] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => setHome(homeOf(mark.current)), []);
  if (!home) return <View ref={mark} style={{ display: 'none' }} />;
  return createPortal(<GestureHandlerRootView {...runs(way, [ALL, { pointerEvents: away ? 'none' : 'auto' }])}><Floor>{children}</Floor></GestureHandlerRootView>, home);
}
// As high as a Modal, so of the two the later one lies on top.
const ALL = { position: 'fixed', top: 0, right: 0, bottom: 0, left: 0, zIndex: 9999 } as object;

/** In a browser everything listens to pulls already. But a window stands at the end of the page, so it has to hear once more which way things run. The box is only there to say it. */
export const Pulls = ({ children }: { children: React.ReactNode }) => <View {...runs(useWay(), { display: 'contents' })}><Floor>{children}</Floor></View>;
