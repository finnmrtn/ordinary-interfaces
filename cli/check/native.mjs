// Rules for React Native. What a Doc offers stands at the top of read.mjs.
import { certain, look, prop, style, up } from './read.mjs';
import { round } from './tools.mjs';

const PRESS = ['Pressable', 'TouchableOpacity', 'TouchableHighlight', 'TouchableNativeFeedback', 'RectButton', 'BorderlessButton', 'BaseButton'];

/** How much hitSlop adds to a side. 0 without one, undefined when it cannot be seen. */
function slop(doc, tag) {
  const none = { top: 0, bottom: 0, left: 0, right: 0 }, p = tag.props.hitSlop;
  if (!p) return tag.spread ? undefined : none;
  if (!prop(tag, 'hitSlop')) return undefined;
  const n = certain(doc, p);
  if (typeof n === 'number') return { top: n, bottom: n, left: n, right: n };
  const o = look(doc, p);
  if (o.kind !== 'object') return undefined;
  for (const e of o.entries) {
    const v = e.key && certain(doc, e.value);
    if (typeof v !== 'number') return undefined;
    const sides = { horizontal: ['left', 'right'], vertical: ['top', 'bottom'] }[e.key] ?? [e.key];
    for (const s of sides) none[s] = v;
  }
  return none;
}
/** The largest a side can be. undefined when it can grow, or when nobody can tell. */
function largest(s, key, min) {
  const all = s.all(key), floor = s.has(min) === false ? [{ value: 0 }] : s.all(min);
  if (!all?.length || !floor || [...all, ...floor].some((v) => typeof v.value !== 'number')) return undefined;
  return Math.max(...all.map((v) => v.value), ...floor.map((v) => v.value));
}

export default [
  {
    id: 'touch-target',
    must: true,
    skill: 'ordinary-a11y',
    // 44 is what an iPhone asks for, and Android asks for even more. The area counts, so hitSlop does too.
    find(doc) {
      const out = [];
      for (const tag of doc.tags) {
        if (!PRESS.includes(tag.is) || !('onPress' in tag.props || 'onLongPress' in tag.props)) continue;
        // Inside a larger one the outer one answers as well. What is switched off is no target.
        if (up(tag, ...PRESS) || (tag.props.disabled?.kind === 'true') || 'pointerEvents' in tag.props) continue;
        const s = style(doc, tag), room = slop(doc, tag);
        if (!room || ['flex', 'flexGrow', 'flexBasis', 'aspectRatio', 'transform'].some((k) => s.has(k) !== false)) continue;
        const w = largest(s, 'width', 'minWidth'), h = largest(s, 'height', 'minHeight');
        const across = w === undefined ? undefined : w + room.left + room.right, down = h === undefined ? undefined : h + room.top + room.bottom;
        if (!(across < 44 || down < 44)) continue;
        const size = across === undefined ? `${round(down, 10)} high` : down === undefined ? `${round(across, 10)} wide` : `${round(across, 10)} by ${round(down, 10)}`;
        const more = Math.ceil((44 - Math.min(across ?? 44, down ?? 44)) / 2), now = 'hitSlop' in tag.props ? certain(doc, tag.props.hitSlop) : 0;
        out.push({ at: tag.at, say: `${size}. A finger needs 44.`, fix: typeof now === 'number' ? `hitSlop={${now + more}}` : `${more} more hitSlop on each side`, also: [...(s.all('width') ?? []), ...(s.all('height') ?? [])].map((v) => v.at) });
      }
      return out;
    },
    bad: [
      "import { Pressable } from 'react-native';\nexport const A = () => <Pressable onPress={go} style={{ width: 32, height: 32 }} />;",
      "import { TouchableOpacity as T, StyleSheet } from 'react-native';\nexport const A = () => <T onPress={go} style={s.icon} />;\nconst s = StyleSheet.create({ icon: { height: 28 } });",
      "import { Pressable } from 'react-native';\nconst SIZE = 24;\nexport const A = ({ on }) => <Pressable onPress={go} hitSlop={8} style={[{ width: SIZE, height: SIZE }, on && { height: 20 }]} />;",
      "import { Pressable } from 'react-native';\nexport const A = () => <Pressable onPress={go} hitSlop={{ top: 10, bottom: 10 }} style={({ pressed }) => [{ width: 24, height: 24 }, pressed && { opacity: 0.5 }]} />;",
    ],
    good: [
      "import { Pressable } from 'react-native';\nexport const A = () => <Pressable onPress={go} style={{ width: 44, height: 44 }} />;",
      "import { Pressable } from 'react-native';\nexport const A = () => <Pressable onPress={go} hitSlop={6} style={{ width: 32, height: 32 }} />;",
      "import { Pressable } from 'react-native';\nexport const A = ({ style }) => <Pressable onPress={go} style={[{ width: 32, height: 32 }, style]} />;",
      "import { Pressable } from 'react-native';\nexport const A = (props) => <Pressable onPress={go} style={{ width: 32, height: 32 }} {...props} />;",
      "import { Pressable } from 'react-native';\nexport const A = () => <Pressable onPress={go} style={{ width: 32, height: 32, minWidth: 48, minHeight: 48 }} />;",
      "import { Pressable } from 'react-native';\nexport const A = ({ big }) => <Pressable onPress={go} style={{ width: big ? 48 : 32, height: 48 }} />;",
      "import { Pressable } from './Pressable';\nexport const A = () => <Pressable onPress={go} style={{ width: 32, height: 32 }} />;",
      "import { View } from 'react-native';\nexport const A = () => <View style={{ width: 32, height: 32 }} />;",
      "import { Pressable } from 'react-native';\nexport const A = () => (\n  // ordinary-ignore touch-target: the row around it is the target\n  <Pressable onPress={go} style={{ width: 32, height: 32 }} />\n);",
    ],
  },
];
