import { useEffect, useRef, useState } from 'react';
import { BackHandler, Keyboard, Platform, useWindowDimensions } from 'react-native';

/** Keeps the focus inside a layer while it is open, and brings it back afterwards. In a browser only. */
export function useTrap(box: React.RefObject<any>, on: boolean) {
  useEffect(() => {
    if (!on || Platform.OS !== 'web') return;
    const el = box.current as HTMLElement | null;
    const before = document.activeElement as HTMLElement | null;
    el?.focus({ preventScroll: true });
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !el) return;
      const all = Array.from(el.querySelectorAll<HTMLElement>('a[href],button,input,select,textarea,[tabindex="0"]')).filter((x) => x.offsetParent && !x.closest('[inert]'));
      const now = document.activeElement, edge = e.shiftKey ? all[0] : all[all.length - 1];
      if (!all.length || now === edge || !el.contains(now) || (e.shiftKey && now === el)) {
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

/** How much of the bottom of a layer the keyboard covers. A browser moves the page by itself, so there it is 0. */
export function useLift(box: React.RefObject<any>, on: boolean) {
  const { height } = useWindowDimensions();
  const [lift, setLift] = useState(0);
  useEffect(() => {
    if (!on || Platform.OS === 'web') return;
    const ios = Platform.OS === 'ios';
    const a = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) => box.current?.measureInWindow((_x: number, y: number, _w: number, h: number) => setLift(Math.max(0, y + h - (height - e.endCoordinates.height)))));
    const b = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setLift(0));
    return () => { a.remove(); b.remove(); setLift(0); };
  }, [on, box, height]);
  return lift;
}
