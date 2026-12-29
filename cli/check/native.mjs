// Rules for React Native. What a Doc offers stands at the top of read.mjs.
import { anew, asked, away, changes, eager, hands, phone, said, unmarked, unmoved, worn } from './phone.mjs';
import { certain, classes, inside, lacks, look, prop, style, up, words } from './read.mjs';
import { colour, contrast, hex, over, reach, round } from './tools.mjs';

const PRESS = ['Pressable', 'TouchableOpacity', 'TouchableHighlight', 'TouchableNativeFeedback', 'TouchableWithoutFeedback', 'RectButton', 'BorderlessButton', 'BaseButton'];
const BOXES = ['View', 'SafeAreaView', 'KeyboardAvoidingView', 'ScrollView', ...PRESS];
const NAMED = ['accessibilityLabel', 'aria-label', 'accessibilityLabelledBy', 'aria-labelledby'];
const PLAIN = ['View', 'Text', 'Image', 'ActivityIndicator'];
const HIDDEN = ['aria-hidden', 'accessibilityElementsHidden', 'importantForAccessibility'];

const has = (tag, ...names) => names.some((n) => n in tag.props);
const once = (list) => list.filter((f, i) => list.findIndex((g) => g.at === f.at) === i);
const above = (tag) => { const out = []; for (let p = tag.parent; p; p = p.parent) out.push(p); return out; };
/** The parent, past a <>. */
const parent = (tag) => above(tag).find((p) => p.name !== '');
/** Somebody decided that a screen reader does not stop here. */
const hushed = (doc, tag) => has(tag, ...HIDDEN) || (has(tag, 'accessible') && certain(doc, tag.props.accessible) !== true) || above(tag).some((p) => has(p, ...HIDDEN));

// ---- What can be pressed
/** Pressed by a finger, and nobody hands it anything we cannot see. */
const pressed = (tag) => PRESS.includes(tag.is) && has(tag, 'onPress', 'onLongPress') && !tag.spread && !has(tag, 'asChild') && !(tag.parent && has(tag.parent, 'asChild')) && !up(tag, ...PRESS);
/** What a handler is called, and what stands in it. */
function does(doc, p) {
  const f = p && look(doc, p);
  return p ? `${p.value} ${f?.kind === 'function' ? doc.text.slice(f.at, f.end) : ''}` : '';
}
/** Only closes the keyboard, or only keeps a tap from what lies below. That is no action. */
const IDLE = /^(Keyboard\.dismiss|noop|blur|empty\w*|undefined|null|\w*([Dd]ismiss|[Hh]ide|[Cc]lose)Keyboard)$|^(async\s*)?\(?\w*\)?\s*=>\s*(\{\s*\}|undefined|null|\{?\s*(return\s+)?(Keyboard\.dismiss|\w+\??\.(stopPropagation|preventDefault)|[\w.?]+\.(focus|blur))\(\)\s*;?\s*\}?)$/;
const idle = (tag) => { const p = tag.props.onPress ?? tag.props.onLongPress; return p?.kind !== 'code' || IDLE.test(p.value.trim()); };
/** The ground round a card: a tap beside it closes. The card itself holds a field, or a press that only keeps the tap from going on. */
const around = (tag) => [tag, ...inside(tag)].some((x) => /backdrop|scrim/i.test(['style', 'testID', 'className'].map((k) => x.props[k]?.value ?? '').join(' '))) || inside(tag).some((x) => x.is === 'TextInput' || (PRESS.includes(x.is) && has(x, 'onPress') && idle(x)));
/** Something in it looks different once it was pressed. */
const LOOKS = /(?<!\w)(is|set)?([sS]elected|[cC]hecked|[aA]ctive|[cC]hosen|[eE]xpanded|[cC]ollapsed)\b(?!\s*[(:])|(?<![\w.])(open|isOpen|setOpen|setIsOpen)\b/;

/** A drawn sign: from a set, from react-native-svg, or called …Icon. */
const isSign = (t) => !t.name.includes('.') && ((t.icon && !t.children.length) || (t.from === 'react-native-svg' && !/^(Text|TSpan|TextPath|SvgXml|SvgUri)$/.test(t.name)) || (/(^|[a-z\d])(Icon|Svg)$/.test(t.name) && !t.children.length && !has(t, 'badge', 'count')));
const isPicture = (t) => t.is === 'Image' || t.is === 'ActivityIndicator' || (/^(expo-image|react-native-fast-image)$/.test(t.from) && !t.name.includes('.'));
/** What stands in an element. open: a part of it is decided somewhere else, so nobody can tell. */
function holds(doc, tag) {
  const out = { signs: [], words: false, open: false, glyph: undefined };
  // An emoji has a name of its own. An × has none.
  const text = (t) => { if (/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(t) && !/^\s*[xX]\s*$/.test(t)) out.words = true; else if (t.trim()) out.glyph = t.trim(); };
  const node = (c) => { if (c.kind === 'text') text(c.value); else if (c.kind === 'tag') one(c); else value(look(doc, { from: c.from, to: c.to })); };
  const value = (v, deep = 0) => {
    if (!v || deep > 8) out.open = true;
    else if (v.kind === 'tag') one(v.tag);
    else if (v.kind === 'string' || v.kind === 'number') text(String(v.value));
    else if (v.kind === 'either') for (const o of v.of) value(look(doc, o), deep + 1);
    else if (v.kind === 'maybe') value(look(doc, v.value), deep + 1);
    else if (v.kind === 'function' && v.body) value(look(doc, v.body), deep + 1);
    else if (v.kind !== 'nothing' && v.kind !== 'bool') out.open = true;
  };
  // children={…} is the same as what stands between the tags.
  const all = (t) => { t.children.forEach(node); if (has(t, 'children')) value(look(doc, t.props.children)); };
  const one = (t) => {
    if (has(t, ...NAMED, 'alt', 'title', 'label', 'text')) out.words = true;
    else if (t.spread) out.open = true;
    else if (isPicture(t) || isSign(t)) out.signs.push(t);
    else if (t.name === '' || t.is === 'Text' || BOXES.includes(t.is)) all(t);
    else out.open = true;
  };
  all(tag);
  return out;
}
/** Something in it already says what it is. */
const roleInside = (tag) => inside(tag, (t) => has(t, 'accessibilityRole', 'role')).length > 0;

const SAYS = [[/^(close|x|times|xmark|cancel|dismiss|cross)\b/, 'Close'], [/^(search|magnify)/, 'Search'], [/(arrow|chevron|caret|angle)[-_]?(back|left)|^back\b/, 'Back'], [/trash|delete/, 'Delete'], [/^(menu|bars|hamburger)\b/, 'Menu'], [/settings|\bcog\b|\bgear\b/, 'Settings'], [/^share\b/, 'Share'], [/^(add|plus)\b/, 'Add'], [/ellipsis|^more\b|^dots\b/, 'More'], [/^(send|paper-?plane)\b/, 'Send'], [/^(edit|pencil|pen)\b/, 'Edit'], [/^copy\b/, 'Copy'], [/^heart\b/, 'Like'], [/^bell\b|^notification/, 'Notifications'], [/^(refresh|reload|sync)\b/, 'Refresh'], [/^download\b/, 'Download'], [/^play\b/, 'Play'], [/^pause\b/, 'Pause'], [/^filter\b/, 'Filter'], [/^(home|house)\b/, 'Home'], [/^info/, 'Info'], [/^help|question/, 'Help'], [/^bookmark\b/, 'Save']];
/** A name for a button from the name of its sign: "trash-outline" becomes "Delete". */
function called(doc, { signs, glyph }) {
  if (!signs.length) return { '×': 'Close', '✕': 'Close', '✖': 'Close', x: 'Close', X: 'Close', '+': 'Add', '−': 'Less', '-': 'Less', '←': 'Back', '‹': 'Back', '<': 'Back', '⋯': 'More', '…': 'More', '...': 'More' }[glyph];
  const n = certain(doc, signs[0].props.name ?? signs[0].props.icon), w = (typeof n === 'string' ? n : signs[0].name.replace(/^(Icon|Lucide|Svg)(?=[A-Z])|(Icon|Svg|Outline|Solid)$/g, '')).replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase().replace(/^(md|ios|ic|fa)-/, '');
  return SAYS.find(([re]) => re.test(w))?.[1];
}

// ---- Sizes
const never = (s, ...keys) => keys.every((k) => s.has(k) === false);
const sum = (list) => (list.includes(undefined) ? undefined : list.reduce((a, b) => a + b, 0));
const most = (list) => (list.includes(undefined) ? undefined : Math.max(0, ...list));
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
/** Padding and border of a side. */
function room(s, side) {
  const Side = side[0].toUpperCase() + side.slice(1), flat = side === 'top' || side === 'bottom';
  const pad = never(s, 'padding', `padding${Side}`, flat ? 'paddingVertical' : 'paddingHorizontal', ...(flat ? [] : ['paddingStart', 'paddingEnd'])) ? 0 : s.edge('padding', side)?.value;
  const line = never(s, 'borderWidth', `border${Side}Width`) ? 0 : (s.get(`border${Side}Width`) ?? s.get('borderWidth'))?.value;
  return typeof pad === 'number' && typeof line === 'number' ? pad + line : undefined;
}
const MARGIN = ['margin', 'marginVertical', 'marginTop', 'marginBottom', 'marginHorizontal', 'marginLeft', 'marginRight', 'marginStart', 'marginEnd'];
/** How large an element is by what stands in it, or undefined. about: there are words in it, and this is the most they need. */
function natural(doc, tag, deep = 0) {
  const s = style(doc, tag);
  if (deep > 5) return {};
  if (isSign(tag)) {
    const read = (k) => { const v = prop(tag, k) && certain(doc, tag.props[k]); return typeof v === 'number' ? v : /^\d+$/.test(v) ? +v : undefined; }, size = read('size');
    if (tag.props.style && !never(s, 'padding', 'paddingVertical', 'paddingHorizontal', 'width', 'height', 'fontSize', ...MARGIN)) return {};
    return { w: read('width') ?? size, h: read('height') ?? size };
  }
  if (!never(s, 'flex', 'flexGrow', 'aspectRatio', 'transform') || (deep && !never(s, 'position', ...MARGIN))) return {};
  const [top, bottom, left, right] = ['top', 'bottom', 'left', 'right'].map((side) => room(s, side)), free = { w: never(s, 'width', 'minWidth'), h: never(s, 'height', 'minHeight') };
  const w = free.w ? undefined : largest(s, 'width', 'minWidth'), h = free.h ? undefined : largest(s, 'height', 'minHeight');
  if (tag.is === 'Image') return { w, h };
  if (tag.is === 'Text') {
    const t = words(doc, tag), size = never(s, 'fontSize') ? 14 : s.get('fontSize')?.value, line = never(s, 'lineHeight') ? size * 1.35 : s.get('lineHeight')?.value;
    // A long text may break into two lines.
    if (!(t.sure && t.text && t.text.length <= 24 && !inside(tag).length) && certain(doc, tag.props.numberOfLines) !== 1) return {};
    return { w, h: free.h && line > 0 ? sum([line, top, bottom]) : h, about: true };
  }
  if (!BOXES.includes(tag.is) && tag.name !== '') return {};
  const kids = [];
  for (const c of tag.children) {
    if (c.kind === 'text') { if (c.value.trim()) return {}; continue; }
    if (c.kind === 'tag') { kids.push(natural(doc, c, deep + 1)); continue; }
    const v = look(doc, { from: c.from, to: c.to }), all = (v?.kind === 'either' ? v.of : v?.kind === 'maybe' ? [v.value] : [v]).map((x) => look(doc, x));
    if (all.some((x) => x?.kind !== 'tag' && x?.kind !== 'nothing')) return {};
    const sizes = all.filter((x) => x.kind === 'tag').map((x) => natural(doc, x.tag, deep + 1));
    if (sizes.length) kids.push({ w: most(sizes.map((x) => x.w)), h: most(sizes.map((x) => x.h)), about: sizes.some((x) => x.about) });
  }
  const way = s.all('flexDirection'), gap = never(s, 'gap', 'rowGap', 'columnGap') ? 0 : s.get('gap')?.value;
  if (!kids.length || !way || way.length > 1 || s.has('flexWrap') !== false) return { w, h };
  const row = /^row/.test(way[0]?.value), along = (k) => sum([...kids.map((x) => x[k]), typeof gap === 'number' ? gap * (kids.length - 1) : undefined]), across = (k) => most(kids.map((x) => x[k]));
  return { w: free.w ? sum([row ? along('w') : across('w'), left, right]) : w, h: free.h ? sum([row ? across('h') : along('h'), top, bottom]) : h, about: kids.some((x) => x.about) };
}
/** Which sides are no larger than what stands in it. The other one may be stretched by the parent. */
function tight(doc, tag) {
  const s = style(doc, tag), p = parent(tag);
  if (!never(s, 'position')) { const both = s.get('position')?.value === 'absolute' && never(s, 'inset') && (never(s, 'top') || never(s, 'bottom')) && (never(s, 'left', 'start') || never(s, 'right', 'end')); return { w: both, h: both }; }
  const ps = p?.is === 'View' && !tag.prop ? style(doc, p) : undefined, way = ps?.all('flexDirection');
  if (!way || way.length > 1) return { w: false, h: false };
  const align = never(s, 'alignSelf') ? ps.get('alignItems')?.value : s.get('alignSelf')?.value, held = /^(center|flex-start|flex-end|baseline)$/.test(align), row = /^row/.test(way[0]?.value);
  return { w: row || held, h: !row || held };
}

// ---- Colours
/** Something in the same box that may lie behind the text: a picture, a gradient, anything taken out of the row. */
const covers = (doc, c) => (c.kind === 'code' ? c.tags.some((t) => covers(doc, t)) : c.kind === 'tag' && (/Gradient|Blur|Image|Background/.test(c.name) || !never(style(doc, c), 'position')));
/** Every colour the text can lie on. undefined when anybody else may paint there. */
function ground(doc, tag, self) {
  for (let p = self ? tag : parent(tag), from = tag; p; from = p, p = parent(p)) {
    const s = style(doc, p);
    if (p !== tag && (!BOXES.includes(p.is) || p.is === 'ScrollView' || p.children.some((c) => c !== from && covers(doc, c)))) return undefined;
    if (!never(s, 'opacity') || (p !== tag && !never(style(doc, from), 'position'))) return undefined;
    if (s.has('backgroundColor') === false) continue;
    const all = s.has('backgroundColor') ? s.all('backgroundColor') : undefined;
    return all?.every((v) => colour(v.value)?.a === 1) ? all : undefined;
  }
  return undefined;
}
/** The text or the ground, whichever is the smaller step. */
function mend(ink, base, need) {
  const far = (a, b) => ['r', 'g', 'b'].reduce((n, k) => n + Math.abs(a[k] - b[k]), 0), x = reach(ink, base, need), y = reach(base, ink, need);
  return y && (!x || far(base, y) < far(ink, x)) ? `The ground ${hex(base)} → ${hex(y)}` : `${hex(ink)} → ${hex(x)}`;
}
/** Two lines around a value. What is switched off needs no contrast. */
function isOff(doc, at) {
  const a = doc.text.lastIndexOf('\n', at), b = doc.text.indexOf('\n', at);
  return /disabled|inactive|enabled/i.test(doc.text.slice(doc.text.lastIndexOf('\n', a - 1) + 1, b < 0 ? undefined : b));
}

// ---- Words and motion
/** The words behind 'Yes', msg`Yes` and formatMessage({ defaultMessage: 'Yes' }). */
function says(doc, x) {
  const v = look(doc, x);
  if (v?.kind === 'string') return v.value;
  const m = /^(?:\w+|_\(\w+)\s*`([^`$]*)`/.exec(doc.text.slice(x.at, x.end));
  if (m) return m[1];
  const o = v?.kind === 'call' && /formatMessage$/.test(v.name) && look(doc, v.args[0]), e = o?.kind === 'object' && o.entries.find((y) => y.key === 'defaultMessage');
  return e ? certain(doc, e.value) : undefined;
}
/** Everything a person reads: words in tags, in props that are shown, in an alert and in t`…`. */
function shown(doc) {
  const out = [];
  for (const t of doc.tags) {
    for (const c of t.children) if (c.kind === 'text') out.push({ at: c.at, value: c.value });
    for (const k of ['placeholder', 'title', 'label', 'message', 'description', 'accessibilityLabel', 'accessibilityHint']) if (t.props[k]?.kind === 'string') out.push({ at: t.props[k].from, value: t.props[k].value });
  }
  for (const c of doc.calls) if (c.name === 'Alert.alert') for (const a of c.args.slice(0, 2)) { const v = look(doc, a); if (v?.kind === 'string') out.push({ at: v.from, value: v.value }); }
  for (const t of doc.tagged) if (/^(t|l|msg)$/.test(t.name)) out.push({ at: t.at, value: doc.text.slice(t.at, t.end) });
  return out;
}
/** The buttons of Alert.alert, each as { at, text, word, entries }. */
function answers(doc) {
  return doc.calls.filter((c) => c.name === 'Alert.alert' && c.args[2]).map((c) => {
    const list = look(doc, c.args[2]);
    return (list.kind === 'list' ? list.items : []).map((i) => look(doc, i)).filter((o) => o?.kind === 'object' && o.entries.every((e) => e.key)).map((o) => { const text = o.entries.find((e) => e.key === 'text'); return { at: o.at, text, word: text && says(doc, text.value), entries: o.entries }; });
  });
}
/** Animated.timing and Animated.spring of React Native itself, with the name of the value they move. */
const animated = (doc) => doc.calls.filter((c) => /^(RN)?Animated\.(timing|spring)$/.test(c.name) && c.args[1]).map((c) => ({ call: c, value: doc.code.slice(c.args[0].from, c.args[0].to).trim().replace(/^this\.|\.current$/g, '') })).filter((x) => /^\w+$/.test(x.value));
/** What an animated value ends in: a set of 'move', 'fade' and 'else'. */
function drives(doc, name, out = new Set(), deep = 0) {
  if (deep < 4) for (const m of doc.code.matchAll(new RegExp(`(?<![\\w$])${name}(?![\\w$])(?!\\s*[:=](?!=))`, 'g'))) {
    const before = doc.code.slice(Math.max(0, m.index - 400), m.index), after = doc.code.slice(m.index + name.length, m.index + name.length + 40), to = /(?:const|let)\s+(\w+)\s*=\s*(?:this\.)?$/.exec(before);
    // Being started, being set, and standing in the list behind an effect decide nothing.
    if (/Animated\.(timing|spring|decay)\(\s*(this\.)?$/.test(before) || /^(\.current)?\.(setValue|stopAnimation|resetAnimation)\b/.test(after) || /[}\w)]\s*,\s*\[[^[\]{}()]*$/.test(before)) continue;
    if (to && /^(\.current)?\s*\.\s*interpolate\b/.test(after)) drives(doc, to[1], out, deep + 1);
    else if (/\btransform\s*:\s*\[(?:[^[\]]|\[[^\]]*\])*$/.test(before) && /\b(translate[XY]?|scale[XY]?|rotate\w*|skew[XY])\s*:\s*(?:this\.)?$/.test(before)) out.add('move');
    else out.add(/\bopacity\s*:\s*(?:this\.)?$/.test(before) ? 'fade' : 'else');
  }
  return out;
}
/** What decides at last in a && b && c.length. */
function tail(when) {
  let deep = 0, from = 0;
  for (let i = 0; i < when.length; i++) if ('([{'.includes(when[i])) deep++; else if (')]}'.includes(when[i])) deep--; else if (!deep && when.startsWith('&&', i)) from = i + 2;
  return when.slice(from).trim();
}

// ---- The words of a role
/** What Android takes as an accessibilityRole, in React Native 0.88 and before. It throws an error at every other word. */
const ANDROID = new Set('none button dropdownlist togglebutton link search image imagebutton keyboardkey text adjustable summary header alert checkbox combobox menu menubar menuitem progressbar radio radiogroup scrollbar spinbutton switch tab tabbar tablist timer list grid pager scrollview horizontalscrollview viewgroup webview drawerlayout slidingdrawer iconmenu toolbar'.split(' '));
/** What `role` takes besides those. A word it does not know is left out there, without an error. */
const ROLE = new Set('alertdialog application article banner cell columnheader complementary contentinfo definition dialog directory document feed figure form group heading img listitem log main marquee math meter navigation note option presentation region row rowgroup rowheader searchbox separator slider status table tabpanel term tooltip tree treegrid treeitem'.split(' '));
const NEAR = { __proto__: null, menuitemradio: 'radio', menuitemcheckbox: 'checkbox', listbox: 'list' };

const RN = "import { ActivityIndicator, Alert, Animated, FlatList, Image, KeyboardAvoidingView, Modal, Pressable, SafeAreaView, Text, TextInput, TouchableOpacity, View } from 'react-native';\n";
const A = (jsx, more = '') => `${RN}${more}export const A = (props) => ${jsx};`;
const ION = "import { Ionicons } from '@expo/vector-icons';\n", REA = "import Animated, { FadeIn, withSpring } from 'react-native-reanimated';\n";
/** A file that moves something, with the names it takes from Reanimated. */
const MOVE = (names, body) => `import { View } from 'react-native';\nimport Animated, { ${names} } from 'react-native-reanimated';\n${body}`;
const PAN = "import { Gesture, GestureDetector } from 'react-native-gesture-handler';\n";
const app = (deps, text) => ({ 'package.json': JSON.stringify({ dependencies: { 'react-native': '0.85.0', ...deps } }), 'Example.tsx': text });

export default [
  {
    id: 'touch-target',
    must: true,
    skill: 'ordinary-a11y',
    // 44 is what an iPhone asks for, and Android asks for even more. The area counts, so hitSlop does too.
    find(doc) {
      const out = [];
      for (const tag of doc.tags) {
        if (!PRESS.includes(tag.is) || tag.is === 'TouchableWithoutFeedback' || !has(tag, 'onPress', 'onLongPress')) continue;
        // Inside a larger one the outer one answers as well. What is switched off is no target.
        if (up(tag, ...PRESS) || tag.props.disabled?.kind === 'true' || has(tag, 'pointerEvents')) continue;
        const s = style(doc, tag), more = slop(doc, tag);
        if (!more || !never(s, 'flex', 'flexGrow', 'flexBasis', 'aspectRatio', 'transform')) continue;
        const wide = more.left + more.right, high = more.top + more.bottom, own = natural(doc, tag), hold = tight(doc, tag);
        let w = largest(s, 'width', 'minWidth'), h = largest(s, 'height', 'minHeight'), word = false, narrow = false;
        if (w === undefined && hold.w && never(s, 'width', 'minWidth')) w = own.w;
        if (h === undefined && hold.h && never(s, 'height', 'minHeight')) { h = own.h; word = !!own.about; }
        // A box stretches one side at most. When both are too small by themselves, one of them stays so.
        if (w === undefined && h === undefined && own.w + wide < 44 && own.h + high < 44) { w = own.w; h = own.h; narrow = true; }
        const across = w === undefined ? undefined : w + wide, down = h === undefined ? undefined : h + high;
        // How high words get depends on the typeface, so only what is clearly too low counts.
        if (!(across < 44 || down < (word ? 40 : 44))) continue;
        const size = narrow ? `${round(Math.max(across, down), 10)} on its short side` : word && !(across < 44) ? `Under ${Math.ceil(down)} high` : down === undefined ? `${round(across, 10)} wide` : across === undefined ? `${round(down, 10)} high` : `${round(across, 10)} by ${round(down, 10)}`;
        const lack = Math.ceil((44 - Math.min(across ?? 44, down ?? 44)) / 2), now = has(tag, 'hitSlop') ? certain(doc, tag.props.hitSlop) : 0;
        out.push({ at: tag.at, say: `${size}. A finger needs 44.`, fix: typeof now === 'number' ? `hitSlop={${now + lack}}` : `${lack} more hitSlop on each side`, also: [...(s.all('width') ?? []), ...(s.all('height') ?? [])].map((v) => v.at) });
      }
      return out;
    },
    bad: [
      "import { Pressable } from 'react-native';\nexport const A = () => <Pressable onPress={go} style={{ width: 32, height: 32 }} />;",
      "import { TouchableOpacity as T, StyleSheet } from 'react-native';\nexport const A = () => <T onPress={go} style={s.icon} />;\nconst s = StyleSheet.create({ icon: { height: 28 } });",
      "import { Pressable } from 'react-native';\nconst SIZE = 24;\nexport const A = ({ on }) => <Pressable onPress={go} hitSlop={8} style={[{ width: SIZE, height: SIZE }, on && { height: 20 }]} />;",
      "import { Pressable } from 'react-native';\nexport const A = () => <Pressable onPress={go} hitSlop={{ top: 10, bottom: 10 }} style={({ pressed }) => [{ width: 24, height: 24 }, pressed && { opacity: 0.5 }]} />;",
      A('<Pressable onPress={go} style={{ padding: 6 }}><Ionicons name="close" size={20} /></Pressable>', ION),
      A('<View style={{ flexDirection: "row", alignItems: "center" }}><Pressable onPress={go}><Text style={{ fontSize: 15 }}>Edit</Text></Pressable></View>'),
      `${RN}import { StyleSheet } from 'react-native';\nconst useStyles = () => { const c = useColors(); return StyleSheet.create({ icon: { width: 30, height: 30, borderColor: c.line } }); };\nexport const A = () => { const s = useStyles(); return <Pressable onPress={go} style={s.icon} />; };`,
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
      A('<Pressable onPress={go} style={{ padding: 12 }}><Ionicons name="close" size={20} /></Pressable>', ION),
      A('<Pressable onPress={go}><Ionicons name="close" size={20} /><Name of={props.user} /></Pressable>', ION),
      A('<View style={{ height: 56, flexDirection: "row" }}><Pressable onPress={go}><Text>Edit</Text></Pressable></View>'),
      A('<View><Pressable onPress={go} style={{ paddingVertical: 12 }}><Text style={{ fontSize: 15 }}>Edit</Text></Pressable></View>'),
      A('<View><Pressable onPress={go}><Text>{props.about}</Text></Pressable></View>'),
    ],
  },
  {
    id: 'alt-by-purpose',
    must: true,
    skill: 'ordinary-a11y',
    find(doc) {
      const out = [];
      for (const tag of doc.tags) {
        if (!pressed(tag) || idle(tag) || has(tag, ...NAMED) || hushed(doc, tag)) continue;
        const it = holds(doc, tag);
        if (it.words || it.open || (it.signs.length && it.signs.every((t) => t.is === 'ActivityIndicator'))) continue;
        const what = it.signs.some(isSign) ? 'Only an icon' : it.signs.length ? 'Only a picture' : it.glyph ? `Only “${it.glyph}”` : 'Empty', role = has(tag, 'accessibilityRole', 'role') ? '' : 'accessibilityRole="button" ';
        out.push({ at: tag.at, say: `${what}. A screen reader cannot say what a tap does.`, fix: `${role}accessibilityLabel="${called(doc, it) ?? 'What it does'}"` });
      }
      return out;
    },
    bad: [
      A('<Pressable onPress={close}><Ionicons name="close" size={24} /></Pressable>', ION),
      A('<TouchableOpacity accessibilityRole="button" onPress={open}><Image source={photo} /></TouchableOpacity>'),
      A('<Pressable onPress={close}><Text>×</Text></Pressable>'),
      A('<Pressable onPress={turn}><View>{props.on ? <PlayIcon /> : <PauseIcon />}</View></Pressable>', "import { PauseIcon, PlayIcon } from './icons';\n"),
      A('<Pressable onPress={close} style={{ flex: 1 }} />'),
      A('<Pressable onPress={remove} children={<Ionicons name="trash" size={24} />} />', ION),
    ],
    good: [
      A('<Pressable onPress={open} children={<Text>Open the list</Text>} />'),
      A('<Pressable onPress={open} children={row()} />'),
      A('<Pressable onPress={open}><View children={props.children} /></Pressable>'),
      A('<Pressable accessibilityLabel="Close" onPress={close}><Ionicons name="close" size={24} /></Pressable>', ION),
      A('<Pressable onPress={close}><Ionicons name="close" size={24} /><Text>Close</Text></Pressable>', ION),
      A('<Pressable onPress={open}><Image source={photo} alt="Our house from the garden" /></Pressable>'),
      A('<Pressable onPress={close} {...props}><Ionicons name="close" size={24} /></Pressable>', ION),
      A('<Pressable onPress={open}><Avatar user={props.user} /></Pressable>', "import { Avatar } from './Avatar';\n"),
      A('<Pressable onPress={open}><Ionicons name="star" size={24} />{props.children}</Pressable>', ION),
      A('<Pressable accessible={false} onPress={close}><Ionicons name="close" size={24} /></Pressable>', ION),
      A('<Pressable onPress={Keyboard.dismiss} style={{ flex: 1 }} />'),
      A('<View><Ionicons name="star" size={24} /></View>', ION),
    ],
  },
  {
    id: 'unknown-android-role',
    must: true,
    skill: 'ordinary-a11y',
    // With role={…} next to it older versions leave this one out and newer ones end all the same. We cannot tell, so we say nothing.
    find(doc, project) {
      if (/\.ios\.\w+$/.test(doc.path)) return [];
      return doc.tags.flatMap((tag) => {
        if (has(tag, 'role') || !(tag.props.accessibilityRole || tag.spread)) return [];
        const wrong = worn(doc, tag, 'accessibilityRole').flatMap(({ at, x }) => said(project, doc, x).filter((w) => w.value.trim() && !ANDROID.has(w.value.toLowerCase())).map((w) => ({ value: w.value, at: w.at > at && w.at < tag.openEnd ? w.at : at, short: x === tag.props.accessibilityRole && x.kind === 'string' })));
        if (!wrong.length || !phone(project, doc) || asked(project, doc, tag.at) || !hands(project, doc, tag, 'accessibilityRole') || away(project, doc, tag.at)) return [];
        return wrong.map(({ value, at, short }) => ({
          at,
          say: `Android has no role “${value}”, and the app ends when this comes on screen.`,
          fix: ROLE.has(value) ? (short ? `accessibilityRole="${value}" → role="${value}"` : `Give “${value}” to role in place of accessibilityRole`) : NEAR[value] ? `“${value}” → “${NEAR[value]}”, or give the word to role, which leaves out what it does not know` : value === 'textbox' ? 'Leave it out. A TextInput says by itself what it is' : 'Take a word from the list of React Native, or give this one to role',
        }));
      });
    },
    bad: [
      A('<Pressable accessibilityRole="option" onPress={props.pick}><Text>{props.name}</Text></Pressable>'),
      A("<View accessibilityRole={(props.one ? 'menuitemradio' : 'menuitem') as never}><Text>{props.name}</Text></View>"),
      A('<Row accessibilityRole="dialog" />', 'const Row = ({ style, ...rest }) => <View style={[{ padding: 8 }, style]} {...rest} />;\n'),
      { 'Example.tsx': `${RN}import { Press } from './ui/Press';\nexport const A = (props) => <Press accessibilityRole="article" onPress={props.open} />;`, 'ui/Press.tsx': `${RN}import { forwardRef } from 'react';\nexport const Press = forwardRef(function Press({ give = 0, children, ...rest }, ref) { return <Pressable ref={ref} {...rest}>{children}</Pressable>; });` },
      { 'Example.tsx': `${RN}import { Item } from './Item';\nexport const A = () => <Item accessibilityRole="status" />;`, 'Item.tsx': `${RN}export function Item({ accessibilityRole = 'text', label }) { return <Text accessibilityRole={accessibilityRole}>{label}</Text>; }` },
      { 'Example.tsx': `${RN}import { ROLES } from './roles';\nexport const A = (props) => <Pressable accessibilityRole={ROLES.row} onPress={props.pick} />;`, 'roles.ts': "export const ROLES = { row: 'option', go: 'button' } as const;" },
      A('<View {...a11y}><Text>{props.name}</Text></View>', "const a11y = { accessible: true, accessibilityRole: 'dialog' };\n"),
      A("<View accessibilityRole={Platform.select({ ios: 'none', android: 'status' })} />", "import { Platform } from 'react-native';\n"),
    ],
    good: [
      A('<Pressable role="option" onPress={props.pick}><Text>{props.name}</Text></Pressable>'),
      A('<Pressable accessibilityRole="togglebutton" onPress={props.pick}><Text>{props.name}</Text></Pressable>'),
      A("<View accessibilityRole={Platform.OS === 'web' ? 'listbox' : 'list'}><Text>{props.name}</Text></View>", "import { Platform } from 'react-native';\n"),
      A('<View {...(web ? { accessibilityRole: "option" } : {})}>{web ? <View accessibilityRole="option" /> : null}</View>', "import { Platform } from 'react-native';\nconst web = Platform.OS === 'web';\n"),
      A('<Card accessibilityRole="article" />', "import { Card } from 'some-cards';\n"),
      A('<Row accessibilityRole="dialog" />', 'const Row = ({ accessibilityRole, ...rest }) => <View {...rest} />;\n'),
      A('<Row accessibilityRole="dialog" />', "const Row = ({ accessibilityRole, ...rest }) => <View role={accessibilityRole} {...rest} />;\n"),
      // Code without semicolons. Row drops the role, the one below it is somebody else.
      A('<Row accessibilityRole="dialog" />', 'const Row = ({ children, ...rest }) => <View>{children}</View>\nconst Line = ({ ...rest }) => <View {...rest} />\n'),
      { 'Example.tsx': `${RN}export function Dropdown() { return <View accessibilityRole="listbox" />; }`, 'Pick.tsx': "import { Platform } from 'react-native';\nimport { Dropdown } from './Example';\nimport { Wheel } from './Wheel';\nexport const Pick = () => (Platform.OS === 'web' ? <Dropdown /> : <Wheel />);" },
      A('<View {...a11y} accessibilityRole="button" />', "const a11y = { accessible: true, accessibilityRole: 'option' };\n"),
      { 'List.web.tsx': A('<View accessibilityRole="listbox" />'), 'List.tsx': A('<View accessibilityRole="list" />') },
      { 'List.tsx': A('<View accessibilityRole="listbox" />'), 'List.native.tsx': A('<View accessibilityRole="list" />') },
      { 'package.json': '{"dependencies":{"react-native-web":"0.21.0","react":"19.2.0"}}', 'Example.tsx': A('<View accessibilityRole="listbox" />') },
    ],
  },
  {
    id: 'native-elements-first',
    must: true,
    skill: 'ordinary-a11y',
    find(doc, project) {
      const out = [], STATE = { checkbox: 'checked', radio: 'checked', switch: 'checked', tab: 'selected' };
      for (const tag of doc.tags) {
        // What a role is on an iPhone comes from `role` first, and that knows no slider. Android and a browser do.
        const wrong = tag.props.role && has(tag, 'accessibilityActions', 'onAccessibilityAction') && tag.props.accessibilityRole?.kind !== 'code' ? said(project, doc, tag.props.role).find((w) => w.value === 'slider') : undefined;
        if (wrong && phone(project, doc) && !asked(project, doc, tag.at) && hands(project, doc, tag, 'role') && !away(project, doc, tag.at)) out.push({ at: tag.props.role.at, say: 'On an iPhone `role` knows no slider, so a swipe up or down does not change the value.', fix: has(tag, 'accessibilityRole') ? 'Leave role out here, or give it only to the browser' : 'role="slider" → accessibilityRole="adjustable"' });
        if (tag.spread || hushed(doc, tag)) continue;
        const role = tag.props.accessibilityRole ?? tag.props.role, is = role && certain(doc, role), touch = tag.props.onTouchEnd;
        if (STATE[is] && BOXES.includes(tag.is) && has(tag, 'onPress') && !has(tag, 'accessibilityState', 'accessibilityValue', 'aria-checked', 'aria-selected')) out.push({ at: role.at, say: `A ${is === 'radio' ? 'radio button' : is} that never tells a screen reader whether it is ${is === 'tab' ? 'the chosen one' : 'on'}.`, fix: `accessibilityState={{ ${STATE[is]}: … }}` });
        if (role) continue;
        if (pressed(tag) && has(tag, 'onPress') && !idle(tag) && !roleInside(tag) && !around(tag)) {
          const it = holds(doc, tag);
          // Without a name it is already a finding of alt-by-purpose. Empty and with a name it is the ground behind a sheet.
          if (it.open || it.words || (has(tag, ...NAMED) && (it.signs.length || it.glyph))) out.push({ at: tag.at, say: 'Can be tapped, but a screen reader never says that it is a button.', fix: 'accessibilityRole="button"' });
        } else if (tag.is === 'Text' && has(tag, 'onPress') && !idle(tag)) {
          const what = up(tag, 'Text') ? 'link' : 'button';
          out.push({ at: tag.at, say: `Words you can tap, but a screen reader never says that they are a ${what}.`, fix: `accessibilityRole="${what}"` });
        } else if ((tag.is === 'View' || tag.is === 'Image') && touch?.kind === 'code' && !has(tag, 'onTouchMove', 'onTouchStart', 'onTouchCancel') && look(doc, touch)?.kind === 'function' && !/stopPropagation|preventDefault/.test(does(doc, touch))) out.push({ at: touch.at, say: 'Listens to a finger, but is no button. A screen reader cannot press it.', fix: '<Pressable accessibilityRole="button" onPress={…}>' });
      }
      return out;
    },
    bad: [
      A('<Pressable onPress={save}><Text>Save</Text></Pressable>'),
      A('<Text>By going on you accept our <Text onPress={open}>terms</Text>.</Text>'),
      A('<View onTouchEnd={() => open()}><Text>More</Text></View>'),
      A('<Pressable accessibilityRole="switch" onPress={turn}><Text>Wi-Fi</Text></Pressable>'),
      A('<TouchableOpacity accessibilityLabel="Close" onPress={close}><Ionicons name="close" size={24} /></TouchableOpacity>', ION),
      A('<View accessible role="slider" accessibilityLabel="Volume" accessibilityActions={ACTIONS} onAccessibilityAction={step} accessibilityValue={{ now: props.at }} />'),
      A('<View accessible accessibilityRole="adjustable" role="slider" accessibilityLabel="Volume" accessibilityActions={ACTIONS} onAccessibilityAction={step} />'),
    ],
    good: [
      A('<View accessible accessibilityRole="adjustable" accessibilityLabel="Volume" accessibilityActions={ACTIONS} onAccessibilityAction={step} />'),
      A("<View accessible accessibilityRole=\"adjustable\" role={Platform.OS === 'web' ? 'slider' : undefined} accessibilityLabel=\"Volume\" accessibilityActions={ACTIONS} onAccessibilityAction={step} />", "import { Platform } from 'react-native';\n"),
      A('<Pressable accessibilityRole="button" onPress={save}><Text>Save</Text></Pressable>'),
      A('<Pressable role="switch" aria-checked={props.on} onPress={turn}><Text>Wi-Fi</Text></Pressable>'),
      A('<Pressable onPress={save} {...props}><Text>Save</Text></Pressable>'),
      A('<Link href="/more" asChild><Pressable onPress={save}><Text>Save</Text></Pressable></Link>', "import { Link } from 'expo-router';\n"),
      A('<Pressable onPress={() => Keyboard.dismiss()}><Text>Your name</Text></Pressable>'),
      A('<Pressable onPress={open}><View accessibilityRole="button"><Text>Save</Text></View></Pressable>'),
      A('<View onTouchEnd={(e) => e.stopPropagation()}><Text>More</Text></View>'),
      A('<Pressable accessibilityLabel="Close" onPress={close} style={{ flex: 1 }} />'),
      A('<Pressable onPress={close} style={{ flex: 1 }}><View style={{ flex: 1, backgroundColor: colors.backdrop }}><Text>Loading</Text></View></Pressable>', "import { colors } from './colors';\n"),
      A('<Pressable onPress={close} style={{ flex: 1 }}><Pressable onPress={(e) => e.stopPropagation()}><Text>Password</Text></Pressable></Pressable>'),
      A('<Button onPress={save}>Save</Button>', "import { Button } from './Button';\n"),
    ],
  },
  {
    id: 'wcag-forms',
    must: true,
    skill: 'ordinary-forms',
    find(doc) {
      // One point high, it only holds the keyboard. Nobody writes in it.
      const tiny = (t) => { const s = style(doc, t); return ['width', 'height'].some((k) => s.get(k)?.value <= 2); };
      return doc.tags.filter((t) => t.is === 'TextInput' && lacks(t, ...NAMED) && !hushed(doc, t) && certain(doc, t.props.editable) !== false && !tiny(t)).map((t) => {
        const p = t.props.placeholder, w = p && certain(doc, p), name = typeof w === 'string' && /\p{L}/u.test(w) && w.length < 40 ? `"${w.replace(/[.…:*\s]+$/, '').replace(/"/g, '')}"` : p?.kind === 'code' && /^[\w.]+$/.test(p.value) ? `{${p.value}}` : '"What belongs here"';
        return { at: t.at, say: p ? 'A screen reader has only the placeholder here, and that is gone after the first letter.' : 'A field without a name. A screen reader says “text field” and no more.', fix: `accessibilityLabel=${name}` };
      });
    },
    bad: [
      A('<TextInput value={props.value} onChangeText={props.onChange} />'),
      A('<TextInput placeholder="Your name" value={props.value} onChangeText={props.onChange} />'),
      A('<View><Text>Your name</Text><TextInput placeholder={props.hint} onChangeText={props.onChange} /></View>'),
    ],
    good: [
      A('<TextInput accessibilityLabel="Your name" placeholder="Ada" onChangeText={props.onChange} />'),
      A('<View><Text nativeID="name">Your name</Text><TextInput accessibilityLabelledBy="name" onChangeText={props.onChange} /></View>'),
      A('<TextInput placeholder="Your name" {...props} />'),
      A('<TextInput accessible={false} importantForAccessibility="no" value={props.value} />'),
      A('<TextInput ref={props.field} style={{ width: 1, height: 1, position: "absolute", zIndex: -1 }} />'),
      A('<TextInput label="Your name" onChangeText={props.onChange} />', '').replace(' TextInput,', '').replace('\n', "\nimport { TextInput } from 'react-native-paper';\n"),
    ],
  },
  {
    id: 'form-controls',
    must: false,
    skill: 'ordinary-forms',
    find(doc) {
      const out = [], fields = doc.tags.filter((t) => t.is === 'TextInput'), read = (t, ...keys) => keys.map((k) => String(t.props[k]?.value ?? '')).join(' ');
      const ALL = ['placeholder', 'accessibilityLabel', 'aria-label', 'value', 'onChangeText', 'testID'];
      for (const t of fields) {
        if (t.spread) continue;
        const words = read(t, ...ALL), paste = t.props.contextMenuHidden, hides = t.props.secureTextEntry, known = has(t, 'autoComplete', 'textContentType'), account = fields.some((x) => x !== t && /e-?mail|user.?name/i.test(read(x, ...ALL)));
        if (paste && certain(doc, paste) === true) out.push({ at: paste.at, say: 'Nobody can paste here, and no password manager can either.', fix: 'Take contextMenuHidden out' });
        if (hides) { if (certain(doc, hides) !== false && !known && account) out.push({ at: t.at, say: 'A password field that tells no password manager what it is.', fix: 'autoComplete="current-password" textContentType="password"' }); }
        else if (['placeholder', 'accessibilityLabel', 'value'].some((k) => /^((enter|your|new|old|current|confirm|repeat|the) ?)*password\W*$/i.test(t.props[k]?.value ?? ''))) out.push({ at: t.at, say: 'Everybody around can read this password while it is typed.', fix: 'secureTextEntry' });
        else if (/e-?mail/i.test(words) && !/search|filter|user.?name|\bor\b|phone/i.test(words) && !has(t, 'keyboardType', 'inputMode')) out.push({ at: t.at, say: 'An email field with the plain keyboard. The @ is two taps away.', fix: 'keyboardType="email-address" autoCapitalize="none" autoComplete="email"' });
        else if (/\botp\b|one.?time.?code|verification.?code|sms.?code/i.test(words) && !known) out.push({ at: t.at, say: 'The code from the message has to be typed by hand.', fix: 'autoComplete="one-time-code" textContentType="oneTimeCode"' });
      }
      return out;
    },
    bad: [
      A('<TextInput placeholder="Email" onChangeText={setEmail} />'),
      A('<View><TextInput placeholder="Email" inputMode="email" /><TextInput placeholder="Password" secureTextEntry /></View>'),
      A('<TextInput placeholder="Your password" onChangeText={setPassword} />'),
      A('<TextInput placeholder="Verification code" keyboardType="number-pad" />'),
      A('<TextInput contextMenuHidden accessibilityLabel="Card number" />'),
    ],
    good: [
      A('<TextInput placeholder="Email" keyboardType="email-address" autoComplete="email" />'),
      A('<TextInput placeholder="Search by name or email" onChangeText={setQuery} />'),
      A('<View><TextInput placeholder="Email" inputMode="email" /><TextInput placeholder="Password" secureTextEntry autoComplete="current-password" /></View>'),
      A('<TextInput placeholder="Password for this one note" secureTextEntry />'),
      A('<TextInput placeholder="Email" {...props} />'),
      A('<TextInput placeholder="Verification code" autoComplete="one-time-code" />'),
      A('<TextInput contextMenuHidden={false} accessibilityLabel="Card number" />'),
      A('<TextInput placeholder="A key, for example password" />'),
    ],
  },
  {
    id: 'wcag-contrast',
    must: true,
    skill: 'ordinary-contrast',
    find(doc) {
      const out = [];
      for (const t of doc.tags) {
        const input = t.is === 'TextInput', hint = input && prop(t, 'placeholderTextColor');
        if (input ? !hint : t.is !== 'Text' || !t.children.length) continue;
        // A Text in a Text takes over what the outer one says.
        const chain = [t]; while (parent(chain.at(-1))?.is === 'Text') chain.push(parent(chain.at(-1)));
        const looks = chain.map((x) => style(doc, x)), got = (k) => { for (const s of looks) if (s.has(k) !== false) return s.has(k) ? s.all(k) : undefined; return []; };
        const inks = input ? [{ value: certain(doc, hint), at: hint.at }] : got('color'), base = inks?.length ? ground(doc, chain.at(-1), input) : undefined;
        if (!base) continue;
        const pairs = inks.flatMap((c) => base.map((g) => { const a = colour(c.value), b = colour(g.value); return a && b ? { c, g, n: contrast(a, b), ink: over(a, b), base: b } : undefined; }));
        if (pairs.includes(undefined)) continue;
        const size = got('fontSize'), weight = got('fontWeight'), big = !size ? 99 : size.length ? Math.max(...size.map((v) => (typeof v.value === 'number' ? v.value : 99))) : 14, bold = !weight || weight.some((v) => v.value === 'bold' || +v.value >= 700);
        const need = big >= 24 || (big >= 18.66 && bold) ? 3 : 4.5, low = pairs.filter((p) => p.n < need).sort((a, b) => a.n - b.n), off = above(t).some((p) => has(p, 'disabled'));
        if (!low.length) continue;
        // Colours that change together, or with being switched off, count only when no pair of them would do.
        if (low.length < pairs.length && (off || (inks.length > 1 && base.length > 1))) continue;
        const p = off ? low.at(-1) : low[0];
        if (isOff(doc, p.c.at) || isOff(doc, p.g.at) || above(t).some((x) => x.props.disabled?.kind === 'true')) continue;
        out.push({ at: p.c.at, say: `The ${hint ? 'placeholder' : 'text'} is ${Math.floor(p.n * 10) / 10} to 1 on ${hex(p.base)}. ${need === 3 ? 'Large text needs 3' : 'Text needs 4.5'}.`, fix: mend(p.ink, p.base, need), also: [p.g.at] });
      }
      return once(out);
    },
    bad: [
      A('<View style={{ backgroundColor: "#fff" }}><Text style={{ color: "#999" }}>Two days ago</Text></View>'),
      `${RN}import { StyleSheet } from 'react-native';\nexport const A = () => <Pressable style={s.button} onPress={go}><Text style={s.word}>Buy</Text></Pressable>;\nconst s = StyleSheet.create({ button: { backgroundColor: '#ff9500' }, word: { color: 'white', fontSize: 16, fontWeight: '600' } });`,
      A('<TextInput style={{ backgroundColor: "#ffffff" }} placeholder="Name" placeholderTextColor="#c7c7cd" />'),
      A('<View style={{ backgroundColor: "#fff" }}><Text style={{ color: "#777777" }}>Two days ago</Text></View>'),
      A('<View style={{ backgroundColor: "#111" }}><View><Text style={{ color: "rgba(255,255,255,0.35)" }}>Two <Text>days</Text> ago</Text></View></View>'),
    ],
    good: [
      A('<View style={{ backgroundColor: "#fff" }}><Text style={{ color: "#6b6b6b" }}>Two days ago</Text></View>'),
      A('<View style={{ backgroundColor: "#fff" }}><Text style={{ color: "#8a8a8a", fontSize: 28 }}>Two days ago</Text></View>'),
      A('<View><Text style={{ color: "#999" }}>Two days ago</Text></View>'),
      A('<View style={{ backgroundColor: "#fff" }}><Card><Text style={{ color: "#999" }}>Two days ago</Text></Card></View>', "import { Card } from './Card';\n"),
      A('<View style={{ backgroundColor: "#fff" }}><Image source={photo} /><Text style={{ color: "#fff" }}>Two days ago</Text></View>'),
      A('<View style={{ backgroundColor: colors.card }}><Text style={{ color: "#999" }}>Two days ago</Text></View>', "import { colors } from './colors';\n"),
      A('<View style={{ backgroundColor: props.on ? "#000" : "#fff" }}><Text style={{ color: props.on ? "#fff" : "#000" }}>On</Text></View>'),
      A('<Pressable disabled={props.off} style={{ backgroundColor: props.off ? "#ddd" : "#000" }}><Text style={{ color: "#fff" }}>Buy</Text></Pressable>'),
    ],
  },
  {
    id: 'partial-data',
    must: true,
    skill: 'ordinary-states',
    find(doc) {
      const out = [];
      const go = (v, inText, deep = 0) => {
        if (!v || deep > 6) return;
        if (v.kind === 'either') for (const o of v.of) go(o, inText, deep + 1);
        if (v.kind !== 'maybe') return;
        const last = tail(v.when), count = /^[\w$][\w$.?[\]!]*\.(length|size)$/.test(last) || (/^\w+$/.test(last) && doc.got.bound.get(last) === 1 && new RegExp(`\\[\\s*${last}\\s*,[^\\]]*\\]\\s*=\\s*(?:React\\.)?useState(?:<number>)?\\(\\s*\\d+\\s*\\)`).test(doc.code));
        if (count) out.push({ at: v.at, say: inText ? `Shows a “0” when ${last} is 0.` : `The app crashes when ${last} is 0. A bare 0 may only stand in a Text.`, fix: `${last} > 0 && …` });
      };
      for (const t of doc.tags) for (const c of t.children) if (c.kind === 'code' && c.tags.length) go(look(doc, { from: c.from, to: c.to }), t.is === 'Text' || !!up(t, 'Text'));
      return out;
    },
    bad: [
      A('<View>{props.items.length && <Text>Your things</Text>}</View>'),
      A('<View>{props.ready && props.items?.length && <Text>Your things</Text>}</View>'),
      `${RN}export const A = () => { const [count, setCount] = useState(0); return <View>{count && <Text>{count}</Text>}</View>; };`,
      A('<Text>Inbox{props.items.length && <Text> ({props.items.length})</Text>}</Text>'),
    ],
    good: [
      A('<View>{props.items.length > 0 && <Text>Your things</Text>}</View>'),
      A('<View>{!!props.items.length && <Text>Your things</Text>}</View>'),
      A('<View>{!props.items.length && <Text>Nothing yet</Text>}</View>'),
      A('<View>{Boolean(props.items && props.items.length) && <Text>Your things</Text>}</View>'),
      A('<View>{props.items.length ? <Text>Your things</Text> : null}</View>'),
      A('<View>{props.items.length && props.ready && <Text>Your things</Text>}</View>'),
      A('<View>{props.count && <Text>{props.count}</Text>}</View>'),
    ],
  },
  {
    id: 'reduced-motion',
    must: true,
    skill: 'ordinary-motion',
    // Reanimated listens to the setting by itself. The Animated of React Native does not.
    whole(project) {
      const apps = new Map();
      for (const d of project.docs) if (d.native && !d.failed && d.kind === 'jsx') {
        if (!apps.has(d.app)) apps.set(d.app, { asks: false, moves: [] });
        const a = apps.get(d.app);
        if (/[rR]educe[d]?Motion/.test(d.code)) a.asks = true;
        if (/^react-native$/.test(d.imports.Animated?.from)) for (const { call, value } of animated(d)) if (drives(d, value).has('move')) a.moves.push({ doc: d, at: call.at });
      }
      return [...apps.values()].filter((a) => !a.asks && a.moves.length).map(({ moves }) => ({ ...moves[0], say: `Also moves for people who switched motion off${moves.length > 1 ? `, here and in ${moves.length - 1} more ${moves.length > 2 ? 'places' : 'place'}` : ''}.`, fix: 'Ask AccessibilityInfo.isReduceMotionEnabled(), and fade in place of moving' }));
    },
    bad: [
      `${RN}export const A = () => { const y = useRef(new Animated.Value(80)).current; useEffect(() => { Animated.spring(y, { toValue: 0, useNativeDriver: true }).start(); }, [y]); return <Animated.View style={{ transform: [{ translateY: y }] }} />; };`,
      `${RN}export const A = () => { const turn = useRef(new Animated.Value(0)).current; const angle = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }); useEffect(() => { Animated.timing(turn, { toValue: 1, useNativeDriver: true }).start(); }, []); return <Animated.View style={{ transform: [{ rotate: angle }] }} />; };`,
    ],
    good: [
      `${RN}export const A = () => { const o = useRef(new Animated.Value(0)).current; useEffect(() => { Animated.timing(o, { toValue: 1, useNativeDriver: true }).start(); }, []); return <Animated.View style={{ opacity: o }} />; };`,
      `${RN}import { AccessibilityInfo } from 'react-native';\nexport const A = () => { const y = useRef(new Animated.Value(80)).current; useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then((still) => (still ? y.setValue(0) : Animated.spring(y, { toValue: 0, useNativeDriver: true }).start())); }, []); return <Animated.View style={{ transform: [{ translateY: y }] }} />; };`,
      { 'Example.tsx': `${RN}export const A = () => { const still = useCalm(); const y = useRef(new Animated.Value(80)).current; useEffect(() => { Animated.spring(y, { toValue: 0, useNativeDriver: true }).start(); }, []); return <Animated.View style={{ transform: [{ translateY: y }] }} />; };`, 'calm.ts': "import { useReducedMotion } from 'react-native-reanimated';\nexport const useCalm = () => useReducedMotion();", 'package.json': '{"dependencies":{"react-native":"0.85.0"}}' },
      `import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';\nexport const A = () => { const s = useAnimatedStyle(() => ({ transform: [{ translateY: withSpring(0) }] })); return <Animated.View style={s} />; };`,
    ],
  },
  {
    id: 'unmarked-worklet',
    must: true,
    skill: 'ordinary-motion',
    whole(project) {
      return unmarked(project).map(({ doc, at, name, fn, setter, sets, alone, sent }) => {
        // scheduleOnRN is there since Reanimated 4.1.
        const back = (n) => (/^\D*([0-3]\b|4\.0\b)/.test(doc.app.deps['react-native-reanimated'] ?? '') ? `runOnJS(${n})(…)` : `scheduleOnRN(${n}, …)`);
        if (sent) return { doc, at, say: 'An animation sends React a function that was written inside it. That ends the app on a phone.', fix: `Write the function outside the animation and send it by its name: ${back('name')}` };
        const who = name.length > 40 ? 'a function' : `${name}()`, there = fn && fn.doc !== doc ? ` in ${fn.doc.path.split('/').at(-1)}` : '';
        const mark = fn && (fn.open === undefined ? `Give ${name}${there} a block, with 'worklet' as its first line` : `Write 'worklet' as the first line of ${name}${there}`);
        return {
          doc, at,
          say: `An animation calls ${who}, which ${setter ? 'belongs to React' : "has no 'worklet'"}. That ends the app on a phone.`,
          // One that sets state itself is not helped by the word.
          fix: sets ? `Send it back to React: ${back(name)}` : mark + (alone ? `, or send it back to React: ${back(name)}` : ''),
        };
      });
    },
    bad: [
      MOVE('useAnimatedStyle', 'const half = (n) => n / 2;\nexport const A = ({ x }) => { const s = useAnimatedStyle(() => ({ opacity: half(x.value) })); return <Animated.View style={s} />; };'),
      { 'Example.tsx': MOVE('interpolateColor, useAnimatedStyle', "import { rest } from './theme';\nexport const A = ({ on, t }) => { const s = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(on.value, [0, 1], [rest(t), t.accent]) })); return <Animated.View style={s} />; };"), 'theme.ts': "export { calm as rest } from './colours';", 'colours.ts': "export const calm = (t) => (t.filled ? t.muted : 'transparent');" },
      MOVE('withTiming', "const soft = (duration) => ({ duration });\nexport const go = (x, to) => { x.value = withTiming(0, soft(90), (done) => { 'worklet'; if (done) x.value = withTiming(to, soft(170)); }); };"),
      MOVE('useSharedValue', `${PAN}function near(x) { return Math.round(x / 8) * 8; }\nexport const A = () => { const x = useSharedValue(0); const pan = Gesture.Pan().minDistance(4).onUpdate((e) => { x.value = near(e.translationX); }); return <GestureDetector gesture={pan}><View /></GestureDetector>; };`),
      MOVE('useAnimatedReaction', "import { useState } from 'react';\nexport const A = ({ x }) => { const [open, setOpen] = useState(false); useAnimatedReaction(() => x.value > 40, (far) => { setOpen(far); }); return <View pointerEvents={open ? 'auto' : 'none'} />; };"),
      MOVE('useAnimatedScrollHandler', "const clamp = (n) => Math.max(0, n);\nconst top = (n) => { 'worklet'; return clamp(n); };\nexport const A = ({ y }) => { const go = useAnimatedScrollHandler({ onScroll: (e) => { y.value = top(e.contentOffset.y); } }); return <Animated.ScrollView onScroll={go} />; };"),
      `import { useSharedValue } from 'react-native-reanimated';\nimport { GestureDetector, usePanGesture } from 'react-native-gesture-handler';\nconst near = (x) => Math.round(x / 8) * 8;\nexport const A = ({ children }) => { const x = useSharedValue(0); const pan = usePanGesture({ onUpdate(e) { x.value = near(e.translationX); } }); return <GestureDetector gesture={pan}>{children}</GestureDetector>; };`,
      { 'Example.tsx': MOVE('useAnimatedStyle', "import * as sums from './sums';\nexport const A = ({ x }) => { const s = useAnimatedStyle(() => ({ opacity: sums.half(x.value) })); return <Animated.View style={s} />; };"), 'sums.ts': 'export function half(n) { return n / 2; }' },
      // It calls the setter first and sends back what comes out of it.
      MOVE('runOnJS, withTiming', "import { useState } from 'react';\nexport const A = ({ x }) => { const [open, setOpen] = useState(true); const go = () => { x.value = withTiming(0, {}, () => { runOnJS(setOpen(false))(); }); }; return open ? <View onLayout={go} /> : null; };"),
      MOVE('withTiming', "import { useState } from 'react';\nimport { scheduleOnRN } from 'react-native-worklets';\nexport const A = ({ x }) => { const [open, setOpen] = useState(true); const go = () => { x.value = withTiming(0, {}, () => { scheduleOnRN(() => setOpen(false)); }); }; return open ? <View onLayout={go} /> : null; };"),
    ],
    good: [
      MOVE('useAnimatedStyle', "const half = (n) => { 'worklet'; return n / 2; };\nexport const A = ({ x }) => { const s = useAnimatedStyle(() => ({ opacity: half(x.value) })); return <Animated.View style={s} />; };"),
      { 'Example.tsx': MOVE('useAnimatedStyle', "import { half } from './sums';\nexport const A = ({ x }) => { const s = useAnimatedStyle(() => ({ opacity: half(x.value) })); return <Animated.View style={s} />; };"), 'sums.ts': "// All of this file runs in animations.\n'worklet';\nexport const half = (n) => n / 2;" },
      MOVE('useAnimatedStyle', 'const half = (n) => n / 2;\nexport const A = ({ x, n }) => { const to = half(n); const s = useAnimatedStyle(() => { const near = (v) => v * to; return { opacity: near(x.value) }; }); return <Animated.View style={s} />; };'),
      MOVE('useAnimatedReaction', "import { useState } from 'react';\nimport { scheduleOnRN } from 'react-native-worklets';\nexport const A = ({ x }) => { const [open, setOpen] = useState(false); const tell = (far) => setOpen(far); useAnimatedReaction(() => x.value > 40, (far) => { scheduleOnRN(setOpen, far); scheduleOnRN(tell, far); }); return <View pointerEvents={open ? 'auto' : 'none'} />; };"),
      MOVE('runOnJS, withTiming', "const tell = (n) => console.log(n);\nexport const go = (x) => { x.value = withTiming(1, { duration: 200 }, () => { runOnJS(tell)(1); }); tell(2); };"),
      MOVE('useSharedValue', `${PAN}const near = (x) => Math.round(x / 8) * 8;\nexport const A = ({ save }) => { const x = useSharedValue(0); const pan = Gesture.Pan().runOnJS(true).onEnd((e) => { save(near(e.translationX)); }); return <GestureDetector gesture={pan}><View /></GestureDetector>; };`),
      `${PAN}${RN}const near = (x) => Math.round(x / 8) * 8;\nexport const A = ({ save }) => { const pan = Gesture.Pan().onEnd((e) => { save(near(e.translationX)); }); return <GestureDetector gesture={pan}><View /></GestureDetector>; };`,
      MOVE('useAnimatedStyle', "import { Platform } from 'react-native';\nconst web = Platform.OS === 'web';\nconst width = () => window.innerWidth;\nexport const A = ({ x }) => { const s = useAnimatedStyle(() => { if (!web) return {}; return { left: width() * x.value }; }); return <Animated.View style={s} />; };"),
      MOVE('useAnimatedStyle', "const half = (n) => n / 2;\nexport const A = ({ x, half }) => { const s = useAnimatedStyle(() => ({ opacity: half(x.value) })); return <Animated.View style={s} />; };"),
      MOVE('useAnimatedStyle', "const look = () => ({ opacity: 1 });\nexport const A = () => { const s = useAnimatedStyle(look); return <Animated.View style={s} />; };"),
      // Code without semicolons. get() ends with its line, half(4) belongs to the component.
      MOVE('useDerivedValue', 'const half = (n) => n / 2\nexport const A = ({ x }) => {\n  const get = () => x.value * 2\n  const to = half(4)\n  const s = useDerivedValue(get)\n  return <View hitSlop={to} />\n}'),
      // Reanimated brings a function that a gesture gets by its name over there as well, so other animations may call it.
      { 'Example.tsx': MOVE('useAnimatedReaction, withSpring', `${PAN}export const A = ({ x, on }) => { const settle = () => { x.value = withSpring(0); }; const pan = Gesture.Pan().onEnd(settle); useAnimatedReaction(() => on.value, () => { settle(); }); return <GestureDetector gesture={pan}><View /></GestureDetector>; };`), 'package.json': '{"dependencies":{"react-native":"0.85.0","react-native-reanimated":"4.2.0","react-native-worklets":"0.7.0"}}' },
      { 'Example.tsx': MOVE('useAnimatedStyle', "import { half } from './sums';\nexport const A = ({ x }) => { const s = useAnimatedStyle(() => ({ opacity: half(x.value) })); return <Animated.View style={s} />; };"), 'sums.ts': "export const half = (n) => { 'worklet'; return n / 2; };", 'sums.web.ts': 'export const half = (n) => n / 2;' },
    ],
  },
  {
    id: 'wcag-layout',
    must: true,
    skill: 'ordinary-space',
    // Only a window that takes the whole screen decides which way it is held.
    find(doc) {
      const { turns } = doc.app;
      return !turns ? [] : doc.tags.filter((t) => t.is === 'Modal' && t.from === 'react-native' && lacks(t, 'supportedOrientations') && !/Sheet$/.test(certain(doc, t.props.presentationStyle ?? {}) ?? '')).map((t) => ({
        at: t.at,
        say: turns === 'only' ? 'This app is only there sideways, and a Modal only upright. That ends the app on an iPhone.' : 'On an iPhone that is held sideways this Modal turns the whole app upright.',
        fix: "supportedOrientations={['portrait', 'landscape']}",
      }));
    },
    bad: [
      { 'app.json': '{"expo":{"name":"a","orientation":"default"}}', 'Example.tsx': A('<Modal visible={props.open} onRequestClose={props.close}><Text>Hello</Text></Modal>') },
      { 'app.json': '{"expo":{"name":"a","orientation":"landscape"}}', 'Example.tsx': A('<Modal transparent visible={props.open} onRequestClose={props.close}><Text>Hello</Text></Modal>') },
      { 'ios/App/Info.plist': '<plist><dict><key>UISupportedInterfaceOrientations</key><array><string>UIInterfaceOrientationPortrait</string><string>UIInterfaceOrientationLandscapeLeft</string></array></dict></plist>', 'Example.tsx': A('<Modal visible={props.open} onRequestClose={props.close}><Text>Hello</Text></Modal>') },
    ],
    good: [
      A('<Modal visible={props.open} onRequestClose={props.close}><Text>Hello</Text></Modal>'),
      { 'app.json': '{"expo":{"name":"a","orientation":"portrait"}}', 'Example.tsx': A('<Modal visible={props.open} onRequestClose={props.close}><Text>Hello</Text></Modal>') },
      { 'app.json': '{"expo":{"name":"a"}}', 'app.config.ts': 'export default ({ config }) => ({ ...config, orientation: "portrait" });', 'Example.tsx': A('<Modal visible={props.open} onRequestClose={props.close}><Text>Hello</Text></Modal>') },
      { 'app.json': '{"expo":{"name":"a","orientation":"default"}}', 'Example.tsx': A("<View><Modal visible={props.open} onRequestClose={props.close} supportedOrientations={['portrait', 'landscape']}><Text>Hello</Text></Modal><Modal visible={props.more} onRequestClose={props.close} presentationStyle=\"pageSheet\"><Text>More</Text></Modal></View>") },
      { 'app.json': '{"expo":{"orientation":"default"}}', 'ios/App/Info.plist': '<plist><dict><key>UISupportedInterfaceOrientations</key><array><string>UIInterfaceOrientationPortrait</string></array><key>UISupportedInterfaceOrientations~ipad</key><array><string>UIInterfaceOrientationLandscapeLeft</string></array></dict></plist>', 'Example.tsx': A('<Modal visible={props.open} onRequestClose={props.close}><Text>Hello</Text></Modal>') },
    ],
  },
  {
    id: 'list-set-once',
    must: true,
    skill: 'ordinary-data-table',
    find(doc) {
      const out = [];
      for (const tag of doc.tags) {
        if (!(tag.is === 'FlatList' || tag.name === 'Animated.FlatList') || [tag, ...above(tag)].some((t) => has(t, 'key'))) continue;
        const { numColumns: n, viewabilityConfigCallbackPairs: pairs, viewabilityConfig: seen, onViewableItemsChanged: on } = tag.props;
        const live = (p) => p?.kind === 'code' && changes(doc, p.from, p.to);
        if (live(n)) out.push({ at: n.at, say: 'A FlatList ends the app when the number of its columns changes, and here it can.', fix: `Give the list a key that changes with it: key={${/^[\w$]+$/.test(n.value.trim()) ? n.value.trim() : 'columns'}}` });
        if (pairs && anew(doc, pairs)) out.push({ at: pairs.at, say: 'A FlatList ends the app when it gets another list here, and this one is new with every render.', fix: 'Write it outside of the component, or keep it with useRef' });
        if (live(seen)) out.push({ at: seen.at, say: 'A FlatList ends the app when these settings change, and here they can.', fix: 'Write them outside of the component' });
        const v = on && look(doc, on), none = v?.kind === 'maybe' || (v?.kind === 'either' && v.of.some((o) => look(doc, o)?.kind === 'nothing'));
        if (none && live(on)) out.push({ at: on.at, say: 'A FlatList ends the app when this function comes or goes while the list is there.', fix: 'Always hand it over, and decide in it whether there is something to do' });
      }
      return out;
    },
    bad: [
      `${RN}import { useWindowDimensions } from 'react-native';\nexport const A = ({ data, row }) => { const { width } = useWindowDimensions(); return <FlatList data={data} renderItem={row} numColumns={width > 600 ? 3 : 2} />; };`,
      `${RN}import { useState } from 'react';\nexport const A = ({ data, row }) => { const [grid, setGrid] = useState(false); const columns = grid ? 2 : 1; return <View><Pressable accessibilityRole="button" onPress={() => setGrid(!grid)}><Text>Grid</Text></Pressable><FlatList data={data} renderItem={row} numColumns={columns} /></View>; };`,
      `${RN}export const A = ({ data, row, seen }) => <FlatList data={data} renderItem={row} viewabilityConfigCallbackPairs={[{ viewabilityConfig: { itemVisiblePercentThreshold: 50 }, onViewableItemsChanged: seen }]} />;`,
      `${RN}export const A = ({ data, row, seen }) => { const pairs = [{ viewabilityConfig: { itemVisiblePercentThreshold: 50 }, onViewableItemsChanged: seen }]; return <FlatList data={data} renderItem={row} viewabilityConfigCallbackPairs={pairs} />; };`,
      `${RN}import { useState } from 'react';\nexport const A = ({ data, row, seen }) => { const [ready, setReady] = useState(false); return <FlatList data={data} renderItem={row} onLayout={() => setReady(true)} onViewableItemsChanged={ready ? seen : undefined} />; };`,
    ],
    good: [
      `${RN}import { useWindowDimensions } from 'react-native';\nexport const A = ({ data, row }) => { const { width } = useWindowDimensions(); const columns = width > 600 ? 3 : 2; return <FlatList key={columns} data={data} renderItem={row} numColumns={columns} />; };`,
      `${RN}import { Dimensions } from 'react-native';\nconst columns = Dimensions.get('window').width > 600 ? 3 : 2;\nexport const A = ({ data, row }) => <FlatList data={data} renderItem={row} numColumns={columns} />;`,
      `${RN}export const A = ({ data, row, columns = 2 }) => <FlatList data={data} renderItem={row} numColumns={columns} />;`,
      `${RN}import { useRef } from 'react';\nexport const A = ({ data, row, seen }) => { const pairs = useRef([{ viewabilityConfig: { itemVisiblePercentThreshold: 50 }, onViewableItemsChanged: seen }]); return <FlatList data={data} renderItem={row} viewabilityConfigCallbackPairs={pairs.current} />; };`,
      `${RN}const PAIRS = [{ viewabilityConfig: { itemVisiblePercentThreshold: 50 }, onViewableItemsChanged: seen }];\nexport const A = ({ data, row }) => <FlatList data={data} renderItem={row} viewabilityConfigCallbackPairs={PAIRS} viewabilityConfig={{ itemVisiblePercentThreshold: 50 }} />;`,
      `${RN}import { useState } from 'react';\nexport const A = ({ data, row }) => { const [at, setAt] = useState(0); return <FlatList data={data} renderItem={row} extraData={at} onViewableItemsChanged={({ viewableItems }) => setAt(viewableItems[0]?.index ?? 0)} />; };`,
    ],
  },
  {
    id: 'line-height',
    must: true,
    skill: 'ordinary-type',
    find(doc) {
      const out = [];
      const see = (s, isText) => {
        const l = s.get('lineHeight'), f = s.get('fontSize')?.value;
        if (typeof l?.value !== 'number' || l.value <= 0) return;
        if (l.value < 4) { if (isText) out.push({ at: l.at, say: `A line ${l.value} high. A line height is a size here, not a factor.`, fix: typeof f === 'number' ? `lineHeight: ${Math.round(f * l.value)}` : `lineHeight: ${l.value} times the fontSize` }); }
        else if (typeof f === 'number' && l.value < f * 0.9) out.push({ at: l.at, say: `Lines ${l.value} high for letters of ${f}. They run into each other and are cut off.`, fix: `lineHeight: ${Math.round(f * (f >= 28 ? 1.15 : 1.4))}` });
      };
      // The letters of an icon font may be cut close. A Text of one's own may count its lines another way.
      for (const s of doc.styles) if (s.from === 'sheet' && !/icon/i.test(s.name)) see(s, false);
      for (const t of doc.tags) if (t.is === 'Text' && !has(t, 'className')) see(style(doc, t), true);
      return once(out);
    },
    bad: [
      A('<Text style={{ fontSize: 16, lineHeight: 1.5 }}>Two lines of text, or three.</Text>'),
      "import { StyleSheet } from 'react-native';\nexport const s = StyleSheet.create({ title: { fontSize: 40, lineHeight: 24 } });",
      `${RN}import { StyleSheet } from 'react-native';\nexport const A = () => <Text style={[s.text, { fontSize: 34 }]}>Good morning</Text>;\nconst s = StyleSheet.create({ text: { lineHeight: 22 } });`,
    ],
    good: [
      A('<Text style={{ fontSize: 16, lineHeight: 24 }}>Two lines of text, or three.</Text>'),
      A('<Text style={{ fontSize: 40, lineHeight: 40 }}>Good morning</Text>'),
      A('<Text style={{ lineHeight: 1.5 }}>Our own Text counts in factors.</Text>', '').replace(' Text,', '').replace('\n', "\nimport { Text } from './Text';\n"),
      "import { StyleSheet } from 'react-native';\nexport const s = StyleSheet.create({ icon: { fontSize: 24, lineHeight: 20 } });",
      A('<Text style={{ fontSize: 16, lineHeight: props.size * 1.5 }}>Two lines of text, or three.</Text>'),
    ],
  },
  {
    id: 'wcag-typography',
    must: false,
    skill: 'ordinary-type',
    find(doc, project) {
      const out = [], fix = 'Take it out, or maxFontSizeMultiplier={2} and room for it', all = 'the whole app';
      const stays = (what) => `${what} stays at one size, whatever the reader has set. Text has to reach 200 percent.`, stops = (what, n) => `${what} stops at ${round(n * 100)} percent. Text has to reach 200.`;
      // The letters of a sign, the initials in a face, and what is only drawn with letters keep their size.
      const drawn = (t) => { const s = style(doc, t), it = holds(doc, t), inner = doc.text.slice(t.openEnd ?? t.at, t.end); return /icon|glyph|symbol|awesome|emoji/i.test(String(s.get('fontFamily')?.value ?? '')) || /initial|monogram|glyph|icon|emoji/i.test(inner) || (!it.words && !it.open && !t.spread) || (it.words && !it.open && !/[\p{L}\p{N}]/u.test(inner)); };
      // A tab bar has no room to grow. The phone shows such a word large while it is held.
      const held = (t) => [t, ...above(t)].some((p) => has(p, 'accessibilityShowsLargeContentViewer') || /^(tab|tablist)$/.test((p.props.accessibilityRole ?? p.props.role)?.value ?? ''));
      for (const t of doc.tags) {
        // A Text of one's own counts when its file hands the two props on as they are. One that says it is a headline is large.
        const own = (k) => !t.is && k in t.props && !/display|headline|title|heading|^h[1-3]$/i.test(t.props.variant?.value ?? '') && hands(project, doc, t, k);
        if (!(t.is === 'Text' || t.is === 'TextInput' || own('allowFontScaling') || own('maxFontSizeMultiplier')) || hushed(doc, t) || held(t) || (t.is !== 'TextInput' && drawn(t))) continue;
        const off = prop(t, 'allowFontScaling') && certain(doc, t.props.allowFontScaling), most = prop(t, 'maxFontSizeMultiplier') && certain(doc, t.props.maxFontSizeMultiplier), size = style(doc, t).all('fontSize');
        // Large words are read by nearly everybody. They may stop earlier.
        if (size?.length && size.every((v) => v.value >= 24)) continue;
        if (off === false) out.push({ at: t.props.allowFontScaling.at, say: stays('This text'), fix });
        else if (off !== undefined && off !== true && 'allowFontScaling' in t.props) continue;
        else if (typeof most === 'number' && most >= 1 && most < 2) out.push({ at: t.props.maxFontSizeMultiplier.at, say: most === 1 ? stays('This text') : stops('This text', most), fix });
      }
      // The same, said once for everything: Text.defaultProps.allowFontScaling = false.
      for (const m of doc.code.matchAll(/\bdefaultProps\s*[!?]?\s*(?:\.|=\s*\{[^{}]*?(?:\{[^{}]*\}[^{}]*?)*?(?<![\w$]))(allowFontScaling|maxFontSizeMultiplier)\s*[:=]\s*(false|[\d.]+)/g)) {
        const at = m.index + m[0].lastIndexOf(m[1]), n = +m[2];
        if (m[1] === 'allowFontScaling' ? m[2] === 'false' : n >= 1 && n < 2) out.push({ at, say: m[2] === 'false' || n === 1 ? stays(`Text in ${all}`) : stops(`Text in ${all}`, n), fix: 'Take it out, and give the places that break room to grow' });
      }
      return once(out);
    },
    bad: [
      A('<Text allowFontScaling={false}>Two lines of text, or three.</Text>'),
      A('<Text allowFontScaling={false} {...props} />').replace('{...props} />', 'style={props.style}>{props.children}</Text>'),
      A('<Text maxFontSizeMultiplier={1.2} style={{ fontSize: 15 }}>{props.title}</Text>'),
      A('<TextInput accessibilityLabel="Your name" allowFontScaling={false} onChangeText={props.onChange} />'),
      A('<Text maxFontSizeMultiplier={MOST}>Good morning</Text>', 'const MOST = 1;\n'),
      { 'Button.tsx': "import { Text } from 'react-native';\nexport function ButtonText({ children, style, ...rest }) { return <Text {...rest} style={[style, { fontSize: 16 }]}>{children}</Text>; }", 'Save.tsx': A('<ButtonText maxFontSizeMultiplier={1.5}>Save</ButtonText>', "import { ButtonText } from './Button';\n") },
      "import { Text } from 'react-native';\nText.defaultProps = Text.defaultProps || {};\nText.defaultProps.allowFontScaling = false;",
      "import { Text } from 'react-native';\n(Text as any).defaultProps = { ...(Text as any).defaultProps, maxFontSizeMultiplier: 1.1 };",
    ],
    good: [
      A('<Text>Two lines of text, or three.</Text>'),
      A('<Text maxFontSizeMultiplier={2}>Two lines of text, or three.</Text>'),
      A('<Text maxFontSizeMultiplier={0}>As large as the reader likes.</Text>'),
      A('<Text maxFontSizeMultiplier={1.3} style={{ fontSize: 34 }}>Good morning</Text>'),
      A('<Text allowFontScaling={props.grows}>Good morning</Text>'),
      A('<Text allowFontScaling={false} style={{ fontFamily: "AppIcons" }}>{props.code}</Text>'),
      A('<Text allowFontScaling={false}>×</Text>'),
      A('<View accessibilityLabel={props.name}><Text allowFontScaling={false}>{props.initials}</Text></View>'),
      A('<Text allowFontScaling={false} aria-hidden>9:41</Text>'),
      A('<Pressable accessibilityRole="tab" accessibilityState={{ selected: true }} onPress={props.go}><Text maxFontSizeMultiplier={1.2}>Home</Text></Pressable>'),
      A('<Odometer allowFontScaling={false}>{props.count}</Odometer>', "import { Odometer } from './Odometer';\n"),
      // Its own Text reads the number and decides by itself.
      { 'words.tsx': "import { Text as Plain } from 'react-native';\nimport { useTheme } from './theme';\nexport function Text({ maxFontSizeMultiplier, ...p }) { const { grow } = useTheme(); return <Plain {...p} maxFontSizeMultiplier={grow ?? maxFontSizeMultiplier} />; }", 'Save.tsx': "import { Text } from './words';\nexport const Save = () => <Text maxFontSizeMultiplier={1.4}>Save</Text>;" },
      A('<PaperText variant="headlineLarge" maxFontSizeMultiplier={1.3}>Good morning</PaperText>', "import { Text as PaperText } from 'react-native-paper';\n"),
      "import { Text } from 'react-native';\nText.defaultProps = { ...Text.defaultProps, maxFontSizeMultiplier: 2 };",
    ],
  },
  {
    id: 'interactive-states',
    must: false,
    skill: 'ordinary-states',
    // The Touchables fade by themselves. A Pressable does nothing.
    find(doc) {
      const out = [];
      const live = (x, deep = 0) => { const v = x && look(doc, x); return !v || deep > 5 || !['object', 'list', 'either', 'maybe', 'nothing', 'name'].includes(v.kind) || (v.kind === 'name' && !deep) || [...(v.items ?? v.of ?? []), ...(v.kind === 'maybe' ? [v.value] : [])].some((i) => live(i, deep + 1)); };
      for (const t of doc.tags) {
        if (t.is !== 'Pressable' || t.name !== 'Pressable' || !pressed(t) || idle(t) || !has(t, 'onPress') || !t.children.length || /(^|[/.])(web|storybook)[/.]/i.test(doc.path)) continue;
        if (has(t, 'accessible', 'android_ripple', 'onPressIn', 'onPressOut', 'onHoverIn', 'onPointerEnter') || t.props.disabled?.kind === 'true' || hushed(doc, t)) continue;
        // What opens, closes or gets chosen answers with its own look, and a picture by opening. Around a field, a press puts the cursor into it.
        const role = t.props.accessibilityRole ?? t.props.role, parts = inside(t), words = (x) => x.is === 'Text' || /(Text|Trans|Message|Label|Title)$/.test(x.name);
        if ((role && !/^(button|link|menuitem)$/.test(certain(doc, role))) || LOOKS.test(doc.code.slice(t.at, t.end)) || (parts.some(isPicture) && !parts.some((x) => words(x) || isSign(x)))) continue;
        if (/\.(focus|blur)\??\.?\(|[Cc]ontrols/.test(does(doc, t.props.onPress)) || (t.props.style && live(t.props.style))) continue;
        // NativeWind: active:opacity-60 is the answer, and classes from outside may hold one.
        const worn = classes(doc, t);
        if (worn.open || /\bactive:/.test(doc.text.slice(t.at, t.end)) || [...worn.sure, ...worn.maybe.flat()].some((c) => c.variants.some((v) => /active/.test(v)))) continue;
        // Glass that is interactive gives way under the finger by itself. Around a menu, the menu is the answer.
        if (around(t) || above(t).some((p) => has(p, 'isInteractive', 'interactive') || /Glass|Menu/.test(p.name))) continue;
        // A part of one's own, or one that is animated, may answer by itself. So may what is handed in, and a function that gets `pressed`.
        if (parts.some((x) => has(x, 'ref') || /Animated/.test(x.name) || !(x.name === '' || PLAIN.includes(x.is) || isPicture(x) || isSign(x) || words(x)))) continue;
        if ([t, ...parts].some((x) => !words(x) && x.children.some((c) => c.kind === 'code' && (!c.tags.length || look(doc, { from: c.from, to: c.to })?.kind === 'function')))) continue;
        out.push({ at: t.at, say: 'Shows nothing while a finger is on it.', fix: 'style={({ pressed }) => [your styles, pressed && { opacity: 0.6 }]}' });
      }
      return out;
    },
    bad: [
      A('<Pressable accessibilityRole="button" onPress={save} style={{ padding: 14 }}><Text>Save</Text></Pressable>'),
      A('<Pressable onPress={save} style={[{ padding: 14 }, props.wide && { flex: 1 }]}><Text>Save</Text></Pressable>'),
      A('<Pressable onPress={close}><Ionicons name="close" size={24} /></Pressable>', ION),
      A('<Pressable onPress={save} className="rounded-xl p-3"><Text>Save</Text></Pressable>'),
    ],
    good: [
      A('<Pressable onPress={save} style={({ pressed }) => [{ padding: 14 }, pressed && { opacity: 0.6 }]}><Text>Save</Text></Pressable>'),
      A('<TouchableOpacity onPress={save} style={{ padding: 14 }}><Text>Save</Text></TouchableOpacity>'),
      A('<Pressable onPress={save}>{({ pressed }) => <Text style={{ opacity: pressed ? 0.6 : 1 }}>Save</Text>}</Pressable>'),
      A('<Pressable onPress={save} android_ripple={{ color: "#ddd" }}><Text>Save</Text></Pressable>'),
      A('<Pressable onPress={save} onPressIn={sink} onPressOut={rise}><Text>Save</Text></Pressable>'),
      A('<Pressable onPress={save} style={props.style}><Text>Save</Text></Pressable>'),
      A('<Pressable onPress={() => field.current?.focus()}><Text>Your name</Text></Pressable>'),
      A('<Pressable accessibilityLabel="Close" onPress={close} style={{ flex: 1 }} />'),
      A('<Pressable onPress={turn}>{props.expanded ? <ChevronUpIcon /> : <ChevronDownIcon />}<Text>More</Text></Pressable>', "import { ChevronDownIcon, ChevronUpIcon } from './icons';\n"),
      A('<Pressable onPress={turn}><Heart on={props.liked} /><Text>Like</Text></Pressable>', "import { Heart } from './Heart';\n"),
      A('<Pressable onPress={open}><Image source={photo} alt="Our house" /></Pressable>'),
      A('<Pressable disabled onPress={save}><Text>Save</Text></Pressable>'),
      A('<Pressable onPress={save} className="p-3 active:opacity-60"><Text>Save</Text></Pressable>'),
      A('<Pressable onPress={save} className={cn("p-3", BUTTON)}><Text>Save</Text></Pressable>', "import { cn } from './cn';\nconst BUTTON = 'rounded-xl active:opacity-60';\n"),
      A('<Pressable onPress={save} className="group p-3"><Text className="group-active:opacity-60">Save</Text></Pressable>'),
      A('<Pressable onPress={save} className={props.className}><Text>Save</Text></Pressable>'),
      A('<MenuView actions={props.actions}><Pressable accessibilityRole="button" onPress={buzz}><Text>More</Text></Pressable></MenuView>', "import { MenuView } from '@react-native-menu/menu';\n"),
      A('<GlassView isInteractive><Pressable onPress={close}><Ionicons name="close" size={24} /></Pressable></GlassView>', `${ION}import { GlassView } from 'expo-glass-effect';\n`),
    ],
  },
  {
    id: 'dismiss-contract',
    must: false,
    skill: 'ordinary-dialog',
    find(doc) {
      // Nothing in it can be pressed: it stands there while something is saved, and nobody is meant to leave it.
      const acts = (t) => Object.keys(t.props).some((k) => /^on(?!Layout$|Show$|Load|Error$|Orientation|Animation)[A-Z]/.test(k)) || t.children.some((c) => c.kind === 'code' && !c.tags.length && /(^|\.)children\s*$/.test(doc.code.slice(c.from, c.to)));
      return doc.tags.filter((t) => t.is === 'Modal' && t.from === 'react-native' && lacks(t, 'onRequestClose') && t.props.visible?.kind === 'code' && certain(doc, t.props.visible) === undefined && [t, ...inside(t)].some(acts)).map((t) => ({ at: t.at, say: 'The back button of Android does nothing while this is open.', fix: 'onRequestClose={close}' }));
    },
    bad: [
      A('<Modal visible={props.open} transparent><Pressable accessibilityRole="button" onPress={close}><Text>Close</Text></Pressable></Modal>'),
      A('<View><Modal animationType="slide" visible={!!props.item} onDismiss={props.close}><Text>Hello</Text></Modal></View>'),
      A('<Modal visible={props.open}>{props.children}</Modal>'),
    ],
    good: [
      A('<Modal visible={props.open} onRequestClose={props.onClose}><Text>Hello</Text></Modal>'),
      A('<Modal visible={props.open} {...props}><Text>Hello</Text></Modal>'),
      A('<Modal visible={props.saving} transparent><View><ActivityIndicator /><Text>Saving your photos</Text></View></Modal>'),
      A('<Modal visible><Text>Please update the app to go on.</Text></Modal>'),
      A('<Modal visible={props.open} onDismiss={props.close}><Text>Hello</Text></Modal>', '').replace(' Modal,', '').replace('\n', "\nimport { Modal } from './Modal';\n"),
    ],
  },
  {
    id: 'content-bleeds-controls-float',
    must: false,
    skill: 'ordinary-space',
    find(doc) {
      const [name, i] = Object.entries(doc.imports).find(([, x]) => x.from === 'react-native' && x.name === 'SafeAreaView') ?? [];
      return name && doc.tags.some((t) => t.name === name) ? [{ at: i.at, say: 'This SafeAreaView does nothing on Android, and React Native is going to drop it.', fix: "import { SafeAreaView } from 'react-native-safe-area-context'" }] : [];
    },
    bad: [
      "import { SafeAreaView, Text } from 'react-native';\nexport const A = () => <SafeAreaView><Text>Today</Text></SafeAreaView>;",
      "import { SafeAreaView as Safe, Text } from 'react-native';\nexport const A = () => <Safe style={{ flex: 1 }}><Text>Today</Text></Safe>;",
    ],
    good: [
      "import { Text } from 'react-native';\nimport { SafeAreaView } from 'react-native-safe-area-context';\nexport const A = () => <SafeAreaView><Text>Today</Text></SafeAreaView>;",
      "import { SafeAreaView, View } from 'react-native';\nexport const A = () => <View />;",
      "import { Text, View } from 'react-native';\nimport { useSafeAreaInsets } from 'react-native-safe-area-context';\nexport const A = () => <View style={{ paddingTop: useSafeAreaInsets().top }}><Text>Today</Text></View>;",
      "import { Text } from 'react-native';\nimport { SafeAreaView } from './SafeAreaView';\nexport const A = () => <SafeAreaView><Text>Today</Text></SafeAreaView>;",
    ],
  },
  {
    id: 'focus-not-obscured',
    must: false,
    skill: 'ordinary-forms',
    find(doc) {
      return doc.tags.filter((t) => (t.is === 'KeyboardAvoidingView' || (t.name === 'KeyboardAvoidingView' && t.from === 'react-native-keyboard-controller')) && lacks(t, 'behavior')).map((t) => ({ at: t.at, say: 'Does nothing without a behavior, so the keyboard covers the field.', fix: 'behavior="padding"' }));
    },
    bad: [
      A('<KeyboardAvoidingView style={{ flex: 1 }}><TextInput /></KeyboardAvoidingView>'),
      "import { KeyboardAvoidingView } from 'react-native-keyboard-controller';\nexport const A = () => <KeyboardAvoidingView keyboardVerticalOffset={64}><Form /></KeyboardAvoidingView>;",
    ],
    good: [
      A('<KeyboardAvoidingView behavior="padding"><TextInput /></KeyboardAvoidingView>'),
      A('<KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}><TextInput /></KeyboardAvoidingView>'),
      A('<KeyboardAvoidingView {...props}><TextInput /></KeyboardAvoidingView>'),
      "import { KeyboardAvoidingView } from './KeyboardAvoidingView';\nexport const A = () => <KeyboardAvoidingView><Form /></KeyboardAvoidingView>;",
    ],
  },
  {
    id: 'stagger',
    must: false,
    skill: 'ordinary-motion',
    // Only where a list draws its rows while one scrolls. How long a .map() is nobody can tell from here.
    find(doc) {
      const out = [], named = doc.got.consts.get('renderItem');
      for (const c of doc.calls) {
        if (!/(^|\.)(delay|withDelay)$/.test(c.name) || !c.args[0]) continue;
        const src = doc.code.slice(c.args[0].from, c.args[0].to).trim(), m = /^(\w*[iI]ndex|i|idx)\s*\*\s*(\d+)$/.exec(src) ?? /^(\d+)\s*\*\s*(\w*[iI]ndex|i|idx)$/.exec(src);
        if (!m || !((c.tag && [c.tag, ...above(c.tag)].some((x) => x.prop === 'renderItem')) || (named && named.at <= c.at && named.end >= c.end))) continue;
        const [name, step] = /^\d/.test(m[1]) ? [m[2], +m[1]] : [m[1], +m[2]];
        if (step >= 10) out.push({ at: c.args[0].from, say: `Row 20 stays empty for ${round(step / 50, 10)} s when somebody scrolls to it.`, fix: `${name} < 6 ? ${name} * ${step} : 0` });
      }
      return out;
    },
    bad: [
      `${RN.replace(' Animated,', '')}${REA}export const A = (props) => <FlatList data={props.items} renderItem={({ item, index }) => <Animated.View entering={FadeIn.delay(index * 100)}><Text>{item.name}</Text></Animated.View>} />;`,
      `${RN.replace(' Animated,', '')}${REA}export const A = (props) => { const renderItem = ({ item, index }) => <Animated.View entering={FadeIn.duration(200).delay(50 * index)}><Text>{item.name}</Text></Animated.View>; return <FlatList data={props.items} renderItem={renderItem} />; };`,
    ],
    good: [
      `${RN.replace(' Animated,', '')}${REA}export const A = (props) => <FlatList data={props.items} renderItem={({ item, index }) => <Animated.View entering={FadeIn.delay(Math.min(index, 6) * 40)}><Text>{item.name}</Text></Animated.View>} />;`,
      `${RN.replace(' Animated,', '')}${REA}export const A = (props) => <FlatList data={props.items} renderItem={({ item, index }) => <Animated.View entering={FadeIn.delay(index < 6 ? index * 40 : 0)}><Text>{item.name}</Text></Animated.View>} />;`,
      `${RN.replace(' Animated,', '')}${REA}export const A = () => <View>{['a', 'b', 'c'].map((x, i) => <Animated.View key={x} entering={FadeIn.delay(i * 80)} />)}</View>;`,
      `${RN.replace(' Animated,', '')}${REA}export const A = (props) => <FlatList data={props.items} renderItem={({ item }) => <Animated.View entering={FadeIn.delay(100)}><Text>{item.name}</Text></Animated.View>} />;`,
    ],
  },
  {
    id: 'spring-physics',
    must: false,
    skill: 'ordinary-motion',
    find(doc) {
      const out = [], v4 = /^\D*4/.test(doc.app.deps['react-native-reanimated'] ?? '');
      for (const c of doc.calls) {
        const own = /^(RN)?Animated\.spring$/.test(c.name);
        if ((!own && c.name !== 'withSpring') || !c.args[1]) continue;
        const o = look(doc, c.args[1]), set = {};
        // Nobody sees more than 100 percent of a colour.
        if (/\bopacity\w*(\.value)?\s*[:=]\s*$/i.test(doc.code.slice(Math.max(0, c.at - 40), c.at))) continue;
        if (o.kind !== 'object' || o.entries.some((e) => !e.key || /^(overshootClamping|duration|dampingRatio|bounciness|speed|tension|friction)$/.test(e.key))) continue;
        for (const e of o.entries) if (/^(damping|stiffness|mass)$/.test(e.key)) set[e.key] = certain(doc, e.value);
        if (!('damping' in set || 'stiffness' in set) || Object.values(set).some((v) => !(v > 0))) continue;
        // What nobody sets comes from the library. Since version 4 of Reanimated that is a mass of 4.
        const { damping, stiffness, mass } = { ...(!own && v4 ? { damping: 120, stiffness: 900, mass: 4 } : { damping: 10, stiffness: 100, mass: 1 }), ...set }, z = damping / (2 * Math.sqrt(stiffness * mass)), heavy = mass === 4 && !('mass' in set);
        if (z >= 0.4) continue;
        out.push({ at: o.at, say: `Shoots ${Math.round(Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)) * 100)} percent past its goal and swings on${heavy ? '. The mass is 4 when nobody sets it' : ''}.`, fix: heavy && damping / (2 * Math.sqrt(stiffness)) >= 0.4 ? 'mass: 1' : `damping: ${Math.ceil(1.4 * Math.sqrt(stiffness * mass))}` });
      }
      return out;
    },
    bad: [
      app({ 'react-native-reanimated': '4.1.0' }, `${REA}export const go = (x) => { x.value = withSpring(1, { damping: 14, stiffness: 180 }); };`),
      app({ 'react-native-reanimated': '3.17.0' }, `${REA}export const go = (x) => { x.value = withSpring(1, { damping: 5, stiffness: 200 }); };`),
      `${RN}export const go = (x) => Animated.spring(x, { toValue: 1, stiffness: 300, damping: 8, useNativeDriver: true }).start();`,
    ],
    good: [
      app({ 'react-native-reanimated': '3.17.0' }, `${REA}export const go = (x) => { x.value = withSpring(1, { damping: 14, stiffness: 180 }); };`),
      app({ 'react-native-reanimated': '4.1.0' }, `${REA}export const go = (x) => { x.value = withSpring(1, { damping: 14, stiffness: 180, mass: 1 }); };`),
      app({ 'react-native-reanimated': '4.1.0' }, `${REA}export const go = (x) => { x.value = withSpring(1); };`),
      app({ 'react-native-reanimated': '4.1.0' }, `${REA}export const go = () => ({ opacity: withSpring(1, { damping: 14, stiffness: 180 }) });`),
      app({ 'react-native-reanimated': '4.1.0' }, `${REA}export const go = (x) => { x.value = withSpring(1, { damping: 14, stiffness: 180, overshootClamping: true }); };`),
      app({ 'react-native-reanimated': '4.1.0' }, `${REA}export const go = (x, firm) => { x.value = withSpring(1, { damping: 14, stiffness: firm }); };`),
    ],
  },
  {
    id: 'gesture-physics',
    must: false,
    skill: 'ordinary-motion',
    find(doc) {
      return eager(doc).map(({ at, along }) => ({ at, say: `A drag ${along === 'X' ? 'up or down' : 'to the side'} starts this too and stops the scrolling, because of minDistance.`, fix: `Leave minDistance out. activeOffset${along} says when it starts` }));
    },
    bad: [
      `${PAN}export const pan = Gesture.Pan().minDistance(4).activeOffsetX([-8, 8]).onUpdate((e) => { move(e.translationX); });`,
      `${PAN}export const pan = Gesture.Pan().activeOffsetY(8).minDistance(8).onUpdate((e) => { move(e.translationY); });`,
      `${PAN}const FAR = 10;\nexport const pan = Gesture.Pan().enabled(true).activeOffsetX([-10, 10]).failOffsetY([-20, 20]).minDistance(FAR);`,
      "import { usePanGesture } from 'react-native-gesture-handler';\nexport const useDrag = (move) => usePanGesture({ minDistance: 4, activeOffsetX: [-8, 8], onUpdate: (e) => { 'worklet'; move(e.translationX); } });",
    ],
    good: [
      `${PAN}export const pan = Gesture.Pan().activeOffsetX([-8, 8]).failOffsetY([-12, 12]).onUpdate((e) => { move(e.translationX); });`,
      `${PAN}export const pan = Gesture.Pan().minDistance(4).onUpdate((e) => { move(e.translationX, e.translationY); });`,
      `${PAN}export const pan = Gesture.Pan().minDistance(4).activeOffsetX([-8, 8]).activeOffsetY([-8, 8]);`,
      `${PAN}export const pan = Gesture.Pan().minDistance(12).activeOffsetX([-8, 8]).failOffsetY([-6, 6]);`,
      `${PAN}export const make = (web) => (web ? Gesture.Pan().minDistance(3) : Gesture.Pan().activeOffsetX([-4, 4]));`,
      "import { usePanGesture } from 'react-native-gesture-handler';\nexport const useDrag = () => usePanGesture({ activeOffsetX: [-8, 8] });",
      `export const pan = { Pan: () => 1 };\nconst Gesture = pan;\nexport const a = Gesture.Pan().minDistance(4).activeOffsetX([-8, 8]);`,
    ],
  },
  {
    id: 'animation-performance',
    must: false,
    skill: 'ordinary-motion',
    find(doc, project) {
      const out = [];
      for (const { call, value } of animated(doc)) {
        const o = look(doc, call.args[1]), e = o.kind === 'object' && o.entries.find((x) => x.key === 'useNativeDriver'), what = e && certain(doc, e.value) === false ? drives(doc, value) : undefined;
        if (what?.size && !what.has('else')) out.push({ at: e.at, say: 'Stutters as soon as the app is busy. This one can run beside it.', fix: 'useNativeDriver: true' });
      }
      for (const { at, head } of unmoved(project, doc)) if (phone(project, doc)) out.push({ at, say: `Every step of this gesture waits for React: its chain begins with ${head === 'a question' ? head : `“${head}”`}, not with Gesture.`, fix: "Write 'worklet' as the first line of each callback, or the chain in one piece: Gesture.Pan()…" });
      return out;
    },
    bad: [
      `${RN}export const A = () => { const o = useRef(new Animated.Value(0)).current; useEffect(() => { Animated.timing(o, { toValue: 1, useNativeDriver: false }).start(); }, [o]); return <Animated.View style={{ opacity: o }} />; };`,
      `${RN}export const A = () => { const turn = useRef(new Animated.Value(0)).current; const angle = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }); useEffect(() => { Animated.loop(Animated.timing(turn, { toValue: 1, useNativeDriver: false })).start(); }, []); return <Animated.View style={{ transform: [{ rotate: angle }] }} />; };`,
      `${PAN}import { useSharedValue } from 'react-native-reanimated';\nexport const useDrag = (open) => { const y = useSharedValue(0); const pan = Gesture.Pan(); return (open ? pan.activeOffsetY([-8, 8]) : pan.activeOffsetY(8)).onUpdate((e) => { y.value = e.translationY; }).onEnd(() => { y.value = 0; }); };`,
      `${PAN}import { useSharedValue } from 'react-native-reanimated';\nexport const useDrag = () => { const y = useSharedValue(0); const pan = Gesture.Pan().minDistance(4); pan.onUpdate((e) => { y.value = e.translationY; }); return pan; };`,
    ],
    good: [
      `${PAN}import { useSharedValue } from 'react-native-reanimated';\nexport const useDrag = () => { const y = useSharedValue(0); return Gesture.Pan().minDistance(4).onUpdate((e) => { y.value = e.translationY; }); };`,
      `${PAN}import { useSharedValue } from 'react-native-reanimated';\nexport const useDrag = () => { const y = useSharedValue(0); const pan = Gesture.Pan(); return pan.minDistance(4).onUpdate((e) => { 'worklet'; y.value = e.translationY; }); };`,
      `${PAN}import { useSharedValue } from 'react-native-reanimated';\nexport const useDrag = (done) => { const pan = Gesture.Pan(); return pan.runOnJS(true).onEnd(() => done()); };`,
      `${PAN}export const useDrag = (list, done) => { const pan = Gesture.Pan().minDistance(4); list.onChange((x) => done(x)); return pan; };`,
      `${RN}export const A = () => { const o = useRef(new Animated.Value(0)).current; useEffect(() => { Animated.timing(o, { toValue: 1, useNativeDriver: true }).start(); }, [o]); return <Animated.View style={{ opacity: o }} />; };`,
      `${RN}export const A = () => { const h = useRef(new Animated.Value(0)).current; useEffect(() => { Animated.timing(h, { toValue: 80, useNativeDriver: false }).start(); }, [h]); return <Animated.View style={{ height: h }} />; };`,
      `${RN}export const A = () => { const o = useRef(new Animated.Value(0)).current; useEffect(() => { Animated.timing(o, { toValue: 1, useNativeDriver: false }).start(); }, [o]); return <Animated.View style={{ opacity: o, borderRadius: o }} />; };`,
      `${RN}export const A = () => { const o = useRef(new Animated.Value(0)).current; useEffect(() => { Animated.timing(o, { toValue: 1, useNativeDriver: false }).start(); }, [o]); return <Bar at={o} />; };`,
    ],
  },
  {
    id: 'live-regions',
    must: false,
    skill: 'ordinary-a11y',
    find(doc) {
      const mute = [];
      for (const t of doc.tags) {
        const live = ['aria-live', 'accessibilityLiveRegion'].filter((n) => /^(polite|assertive)$/.test(certain(doc, t.props[n] ?? {}) ?? ''));
        if (!live.length || t.from !== 'react-native') continue;
        // On a View React Native makes one of the other. On a Text it does not, and Android never hears of it.
        if (t.is === 'Text' && live.join() === 'aria-live' && lacks(t, 'accessibilityLiveRegion')) mute.push({ at: t.props['aria-live'].at, say: 'On a Text React Native does nothing with aria-live. TalkBack stays silent.', fix: `accessibilityLiveRegion="${certain(doc, t.props['aria-live'])}"` });
        else if (style(doc, t).get('opacity')?.value === 0) mute.push({ at: t.at, say: 'TalkBack skips what has an opacity of 0, so nobody hears this.', fix: 'opacity: 0.01, in a box of 1 by 1' });
      }
      if (/announceForAccessibility/.test(doc.code)) return mute;
      return mute.concat(doc.tags.filter((t) => {
        const kids = t.children.filter((c) => c.kind !== 'text' || c.value.trim());
        return t.is === 'Text' && t.maybe && !t.spread && kids.length === 1 && kids[0].kind === 'code' && /^([\w?]+\.)*\w*[eE]rror\w*(\??\.\w+)*$/.test(kids[0].value.trim()) && ![t, ...above(t)].some((x) => has(x, 'accessibilityLiveRegion', 'aria-live', 'accessibilityRole', 'role'));
      }).map((t) => ({ at: t.at, say: 'Appears in silence. A screen reader does not say that something went wrong.', fix: 'accessibilityLiveRegion="polite", and on iOS AccessibilityInfo.announceForAccessibility()' })));
    },
    bad: [
      A('<View>{props.error && <Text style={{ color: "red" }}>{props.error}</Text>}</View>'),
      A('<View>{props.errors.name ? <Text>{props.errors.name.message}</Text> : null}</View>'),
      A('<View><Text aria-live="polite">{props.count} found</Text></View>'),
      A('<View><Text accessibilityLiveRegion="polite" style={{ position: "absolute", opacity: 0 }}>{props.said}</Text></View>'),
      A('<View aria-live="polite" style={s.hidden}><Text>{props.said}</Text></View>', "import { StyleSheet } from 'react-native';\nconst s = StyleSheet.create({ hidden: { position: 'absolute', opacity: 0 } });\n"),
    ],
    good: [
      A('<View aria-live="polite"><Text>{props.count} found</Text></View>'),
      A('<View><Text aria-live="polite" accessibilityLiveRegion="polite">{props.count} found</Text></View>'),
      A('<View><Text aria-live="off">{props.count} found</Text><Text accessibilityLiveRegion="polite" style={{ opacity: 0.01 }}>{props.said}</Text></View>'),
      A('<View><Text accessibilityLiveRegion="polite" style={{ opacity: props.on ? 1 : 0 }}>{props.said}</Text></View>'),
      A('<View>{props.error && <Text accessibilityLiveRegion="polite">{props.error}</Text>}</View>'),
      A('<View accessibilityLiveRegion="polite">{props.error && <Text>{props.error}</Text>}</View>'),
      A('<View>{props.error && <Text role="alert">{props.error}</Text>}</View>'),
      A('<View>{props.name && <Text>{props.name}</Text>}</View>'),
      A('<View>{props.error && <Notice>{props.error}</Notice>}</View>', "import { Notice } from './Notice';\n"),
    ],
  },
  {
    id: 'mixed-icon-sets',
    must: false,
    skill: 'ordinary-polish',
    // On one screen, one set. Logos come from wherever they come from, and a screen that shows icons shows them all.
    find(doc) {
      const sets = new Map(), LOGO = /logo|brand|google|apple|facebook|github|twitter|whatsapp|instagram|linkedin|paypal/i;
      if (/icon|font/i.test(doc.path)) return [];
      // What the project drew itself is no set, wherever an alias finds it: app/icons/Pin, @components/icons/Pin.
      const pack = (from) => /^(@?expo\/vector-icons|@?react-native-vector-icons|lucide|@heroicons|@tabler\/icons|react-native-feather|feather|phosphor|@hugeicons|@remixicon|iconoir|ionicons|@fortawesome|@tamagui\/lucide)/.test(from) || from.split('/').slice(0, from[0] === '@' ? 2 : 1).join('/') in doc.app.deps;
      for (const t of doc.tags) {
        const name = t.props.name && certain(doc, t.props.name);
        if (!t.icon || t.children.length || t.spread || !pack(t.from) || /svg/.test(t.from) || LOGO.test(`${t.name} ${name}`) || (t.props.name && name === undefined && look(doc, t.props.name)?.kind !== 'either')) continue;
        // The symbols of the iPhone exist only there. A second set beside them is the one for Android.
        if (/^(expo-symbols|sf-symbols|react-native-sfsymbols)/.test(t.from)) continue;
        const set = /vector-icons$/.test(t.from) ? t.name : /vector-icons\//.test(t.from) ? t.from.split('/').at(-1) : t.from;
        sets.set(set, [...(sets.get(set) ?? []), t.at]);
      }
      const l = [...sets].sort((a, b) => b[1].length - a[1].length);
      return l.length < 2 ? [] : [{ at: l[1][1][0], say: `Icons from ${l.length} sets on one screen: ${l.slice(0, 3).map(([n]) => n).join(', ')}. They do not match.`, fix: `All of them from ${l[0][0]}`, also: l.slice(1).flatMap(([, at]) => at) }];
    },
    bad: [
      A('<View><Feather name="video" size={24} /><AntDesign name="picture" size={24} /></View>', "import { AntDesign, Feather } from '@expo/vector-icons';\n"),
      A('<View><Heart size={24} /><Heart size={16} /><Ionicons name="share" size={24} /></View>', `${ION}import { Heart } from 'lucide-react-native';\n`),
    ],
    good: [
      A('<View><Ionicons name="heart" size={24} /><Ionicons name="share" size={24} /></View>', ION),
      A('<View><Ionicons name="heart" size={24} /><FontAwesome name="google" size={24} /></View>', "import { FontAwesome, Ionicons } from '@expo/vector-icons';\n"),
      app({ 'expo-symbols': '1.0.0', 'lucide-react-native': '0.500.0' }, A('Platform.OS === "ios" ? <SymbolView name="heart" size={24} /> : <Heart size={24} />', "import { SymbolView } from 'expo-symbols';\nimport { Heart } from 'lucide-react-native';\nimport { Platform } from 'react-native';\n")),
      A('props.set === "ion" ? <Ionicons name={props.name} size={24} /> : <Feather name={props.name} size={24} />', "import { Feather, Ionicons } from '@expo/vector-icons';\n"),
      A('<View><Ionicons name="heart" size={24} /><Mark size={24} /></View>', `${ION}import { Mark } from './icons/Mark';\n`),
      A('<View><Ionicons name="heart" size={24} /><ScoreIcon /><PinIcon /></View>', `${ION}import { ScoreIcon } from '@components/icons/ScoreIcon';\nimport { PinIcon } from 'app/icons/PinIcon';\n`),
    ],
  },
  {
    id: 'verb-first-buttons',
    must: false,
    skill: 'ordinary-copy',
    find(doc) {
      return answers(doc).filter((l) => l.length > 1).flatMap((l) => l.filter((b) => /^(yes|ok|okay|sure|confirm)\.?$/i.test(b.word) && b.entries.some((e) => e.key === 'onPress' && !/=>\s*\{?\s*console\./.test(doc.text.slice(e.at, e.value.end)))).slice(0, 1)).map((b) => ({ at: b.text.value.at, say: `“${b.word}” does not say what happens.`, fix: 'The verb of the question: “Delete”, “Leave”, “Send”' }));
    },
    bad: [
      `${RN}export const ask = () => Alert.alert('Delete this note?', '', [{ text: 'Cancel', style: 'cancel' }, { text: 'Yes', onPress: remove }]);`,
      `${RN}export const ask = (intl) => Alert.alert('Leave the group?', '', [{ text: 'No' }, { text: intl.formatMessage({ id: 'ok', defaultMessage: 'OK' }), onPress: leave }]);`,
    ],
    good: [
      `${RN}export const ask = () => Alert.alert('Delete this note?', '', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: remove }]);`,
      `${RN}export const tell = () => Alert.alert('Saved', 'You find it under Notes.', [{ text: 'OK', onPress: close }]);`,
      `${RN}export const tell = () => Alert.alert('Saved', 'You find it under Notes.');`,
      `${RN}export const ask = (t) => Alert.alert(t.title, '', [{ text: t.no }, { text: t.yes, onPress: remove }]);`,
    ],
  },
  {
    id: 'button-design',
    must: false,
    skill: 'ordinary-forms',
    find(doc) {
      return answers(doc).filter((l) => l.length > 1).flat().filter((b) => /^(delete|erase|discard)\b/i.test(b.word) && !b.entries.some((e) => e.key === 'style')).map((b) => ({ at: b.at, say: `“${b.word}” looks like every other button here.`, fix: "style: 'destructive'" }));
    },
    bad: [
      `${RN}export const ask = () => Alert.alert('Delete this note?', '', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', onPress: remove }]);`,
      `${RN}export const ask = () => Alert.alert('Leave without saving?', '', [{ text: 'Keep writing' }, { text: 'Discard changes', onPress: leave }]);`,
    ],
    good: [
      `${RN}export const ask = () => Alert.alert('Delete this note?', '', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: remove }]);`,
      `${RN}export const ask = (style) => Alert.alert('Delete this note?', '', [{ text: 'Cancel' }, { text: 'Delete', style, onPress: remove }]);`,
      `${RN}export const ask = () => Alert.alert('Archive this note?', '', [{ text: 'Cancel' }, { text: 'Archive', onPress: archive }]);`,
      `${RN}export const ask = (more) => Alert.alert('Delete this note?', '', [{ text: 'Cancel' }, { text: 'Delete', ...more }]);`,
    ],
  },
  {
    id: 'error-copy',
    must: false,
    skill: 'ordinary-copy',
    find(doc) {
      return once(shown(doc).map(({ at, value }) => ({ at, m: /\b(oops|whoops|uh[- ]oh)\b/i.exec(value) })).filter((x) => x.m).map(({ at, m }) => ({ at: at + m.index, say: `“${m[0]}” helps nobody whose work just failed.`, fix: 'Say what went wrong and what to do now' })));
    },
    bad: [
      A('<Text>Oops, something went wrong.</Text>'),
      `${RN}export const tell = () => Alert.alert('Whoops!', 'Please try again.');`,
      A('<ErrorScreen title="Oops!" />', "import { ErrorScreen } from './ErrorScreen';\n"),
    ],
    good: [
      A('<Text>This did not load. You are offline.</Text>'),
      `${RN}export const report = () => console.log('oops');`,
      A('<Text testID="oops">This did not load.</Text>'),
      A('<Text>{props.oops}</Text>'),
    ],
  },
  {
    id: 'smart-punctuation',
    must: false,
    skill: 'ordinary-type',
    // One finding for the whole app: it is one habit, not forty mistakes.
    whole(project) {
      const apps = new Map();
      for (const d of project.docs) if (d.native && !d.failed && d.kind === 'jsx') for (const { at, value } of shown(d)) {
        const n = value.search(/(?<=[\p{L}\p{N}}])\.\.\.(?!\w)/u);
        if (n >= 0) apps.set(d.app, [...(apps.get(d.app) ?? []), { doc: d, at: at + n }]);
      }
      return [...apps.values()].map((l) => ({ ...l[0], say: `Three dots in place of the one sign for it${l.length > 1 ? `, here and in ${l.length - 1} more ${l.length > 2 ? 'places' : 'place'}` : ''}.`, fix: '... → …' }));
    },
    bad: [
      A('<Text>Loading...</Text>'),
      A('<View><TextInput placeholder="Search..." /><Text>{t`Sending...`}</Text></View>'),
    ],
    good: [
      A('<Text>Loading…</Text>'),
      `${RN}export const log = () => console.log('Loading...');`,
      A('<Text testID="loading...">{props.text}</Text>'),
      A('<Text>{[...props.names].join(", ")}</Text>'),
    ],
  },
];
