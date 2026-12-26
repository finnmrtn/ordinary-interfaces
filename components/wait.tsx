import { useEffect, useRef, useState } from 'react';

/** One clock for waiting. Fast answers show nothing, and what shows stays long enough to be seen. */
export function useWait(on: boolean, wait = 400, least = 450) {
  const [show, setShow] = useState(on && !wait);
  const since = useRef(0);
  useEffect(() => {
    if (on === show) return;
    const id = setTimeout(() => { if (on) since.current = Date.now(); setShow(on); }, on ? wait : Math.max(0, least - (Date.now() - since.current)));
    return () => clearTimeout(id);
  }, [on, show, wait, least]);
  return show;
}
