import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { Fit } from './fit';
import { useSeen } from './glance';
import { Spin, SwapText } from './parts';
import { useTheme, wordOf } from './theme';
import { ALIGN } from './way';
import { useWait } from './wait';

type Props = Fit & { on?: boolean; /** What it is waiting for. Read out, and shown with `words`. */ label: string; words?: boolean; /** What it says when it takes long. Without it, `still` from the `words` of your theme. */ long?: string; /** Milliseconds until then. */ after?: number; size?: number; /** Milliseconds before it shows at all. */ wait?: number; color?: string };

/** Something is happening. Fast answers never show it, slow ones get an honest word. It keeps its place, so nothing jumps. */
export function Spinner({ on = true, label, words, long, after = 6000, size = 22, wait = 400, color, testID, accessibilityHint }: Props) {
  const t = useTheme();
  const show = useWait(on, wait);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!show) { const id = setTimeout(() => setSlow(false), 160); return () => clearTimeout(id); }
    const id = setTimeout(() => setSlow(true), after);
    return () => clearTimeout(id);
  }, [show, after]);
  const p = useSharedValue(show ? 1 : 0);
  useEffect(() => { p.value = withTiming(show ? 1 : 0, { duration: 150 }); }, [show, p]);
  const look = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ scale: 0.8 + p.value * 0.2 }] }));
  const said = slow ? long ?? wordOf(t, 'still') : label, [box, seen] = useSeen();
  return (
    // There for a test from the first moment, also before it shows. Gone once nothing is waiting.
    <View ref={box} testID={on || show ? testID : undefined} accessibilityHint={accessibilityHint} accessible={show} role={'status' as never} accessibilityLabel={show ? said : undefined} accessibilityLiveRegion="polite" aria-busy={show} style={{ minHeight: size, justifyContent: 'center' }}>
      <Animated.View aria-hidden style={[{ flexDirection: 'row', alignItems: 'center', gap: size > 24 ? 10 : 8 }, look]}>
        {(show || on) && seen ? <Spin size={size} color={color ?? t.text} /> : <View style={{ width: size, height: size }} />}
        {words && <SwapText left wrap={t.grown > 1} style={{ fontWeight: '400', ...(t.grown > 1 && { textAlign: ALIGN.start }), ...(size < 20 ? { fontSize: 14, lineHeight: 20, color: t.quiet } : null) }}>{said}</SwapText>}
      </Animated.View>
    </View>
  );
}
