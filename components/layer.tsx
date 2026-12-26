import { useEffect, useRef } from 'react';
import { BackHandler, Platform } from 'react-native';

/** Keeps the focus inside a layer while it is open, and brings it back afterwards. In a browser only. */
export function useTrap(box: React.RefObject<any>, on: boolean) {
  useEffect(() => {
    if (!on || Platform.OS !== 'web') return;
    const el = box.current as HTMLElement | null;
    const before = document.activeElement as HTMLElement | null;
    el?.focus({ preventScroll: true });
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !el) return;
      const all = Array.from(el.querySelectorAll<HTMLElement>('a[href],button,input,select,textarea,[tabindex="0"]')).filter((x) => x.offsetParent);
      const now = document.activeElement, edge = e.shiftKey ? all[0] : all[all.length - 1];
      if (now === edge || !el.contains(now) || (e.shiftKey && now === el)) {
        e.preventDefault();
        (e.shiftKey ? all[all.length - 1] : all[0])?.focus();
      }
    };
    document.addEventListener('keydown', trap);
    return () => {
      document.removeEventListener('keydown', trap);
      if (el?.contains(document.activeElement) || document.activeElement === document.body) before?.focus({ preventScroll: true });
    };
  }, [on, box]);
}

/** Android's back closes the layer, not the screen behind it. */
export function useBack(on: boolean, close: () => void) {
  const now = useRef(close);
  now.current = close;
  useEffect(() => {
    if (!on || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { now.current(); return true; });
    return () => sub.remove();
  }, [on]);
}
