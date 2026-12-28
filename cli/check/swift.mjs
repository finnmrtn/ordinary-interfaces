// Rules for SwiftUI. What a Doc offers stands at the top of read.mjs.
import { arg, certain, inside, mods, pieced, up } from './read.mjs';
import { contrast, round } from './tools.mjs';

// What somebody draws a button from. A tap on a map, a field or a list means something else.
const DRAWN = ['Image', 'AsyncImage', 'Text', 'Label', 'HStack', 'VStack', 'ZStack', 'LazyHStack', 'LazyVStack', 'Circle', 'Capsule', 'RoundedRectangle', 'Group'];
const CONTROLS = ['Button', 'NavigationLink', 'Link', 'Menu', 'Toggle', 'Picker', 'ShareLink', 'PhotosPicker', 'DisclosureGroup'];
// Whoever speaks to VoiceOver about it has thought of it.
const TOLD = ['accessibilityAddTraits', 'accessibilityAction', 'accessibilityActions', 'accessibilityRepresentation', 'accessibilityHidden', 'accessibilityElement', 'accessibility'];
const NAMED = ['accessibilityLabel', 'accessibility', 'accessibilityElement', 'accessibilityHidden', 'accessibilityRepresentation', 'accessibilityLabeledPair', 'accessibilityChildren', 'help'];
const STACKS = ['HStack', 'VStack', 'ZStack', 'Group', 'LazyHStack', 'LazyVStack', 'ViewThatFits'];
const SHAPES = ['Spacer', 'Divider', 'Color', 'Circle', 'Capsule', 'Rectangle', 'RoundedRectangle', 'UnevenRoundedRectangle', 'Ellipse', 'LinearGradient', 'RadialGradient', 'EmptyView', 'ProgressView'];
// The sizes of the text styles, as an iPhone shows them when nobody changed anything.
const STYLES = { largeTitle: 34, title: 28, title2: 22, title3: 20, body: 17, headline: 17, callout: 16, subheadline: 15, footnote: 13, caption: 12, caption2: 11 };
// Symbols that VoiceOver already calls by what they mostly do: "Close", "Add", "Share".
const SPOKEN = /^(xmark|plus|minus|trash|magnifyingglass|square\.and\.arrow\.up|square\.and\.pencil|play|pause|gear|gearshape|ellipsis|pencil|info|questionmark)(\.(circle|square))?(\.fill)?$/;
// A field that shakes its head at a wrong code is meant to swing.
const SHAKES = /shake|wiggle|jiggle|wobble|fail|wrong|invalid|reject|error/i;
// What a button with this symbol mostly does. Elsewhere only its author knows.
const DOES = [[/^(xmark|multiply)/, 'Close'], [/^paperplane|^arrow\.up(\.circle|$)/, 'Send'], [/^bell/, 'Notifications'], [/^(chevron|arrow)\.(left|backward)/, 'Back'], [/^line\.(3|horizontal)/, 'Filter'], [/^arrow\.clockwise/, 'Refresh'], [/^(heart|hand\.thumbsup)/, 'Like'], [/^bookmark/, 'Save'], [/^doc\.on\.(doc|clipboard)/, 'Copy'], [/^camera/, 'Camera'], [/^mic/, 'Record'], [/^(arrow\.uturn\.backward)/, 'Undo'], [/^(house)/, 'Home']];
const BARS = ['.toolbar', '.navigationBarItems', 'leading', 'trailing', '.swipeActions', '.contextMenu', '.tabItem'];

const code = (doc, x) => doc.code.slice(x.at, x.end);
const text = (doc, x) => doc.text.slice(x.at, x.end).replace(/\s+/g, ' ');
const number = (doc, x) => { const n = x && certain(doc, x); return typeof n === 'number' ? n : undefined; };
/** The view itself, or the nearest one around it, for which it is true. */
const around = (v, test) => (test(v) ? v : up(v, test));
const named = (p) => mods(p, ...NAMED).length > 0;
const bar = (p) => BARS.includes(p.place) || ['ToolbarItem', 'ToolbarItemGroup'].includes(p.is);
/** A function around it, or a modifier nobody here knows. Either may do anything. */
const odd = (p) => !p.strange || p.strange.length > 0;
/** The property or function a view stands in: 'body', or 'closeButton'. */
const part = (doc, v) => { const m = [...doc.code.slice(0, v.at).matchAll(/\b(?:func\s+(\w+)|var\s+(\w+)\s*:\s*some\b)/g)].at(-1); return m?.[1] ?? m?.[2]; };
/** Whether it is true for the view, for one around it, or where this file puts the property the view stands in. */
function anywhere(doc, v, test) {
  if (around(v, test)) return true;
  const name = part(doc, v), places = name === 'body' ? [] : [...doc.calls.map((c) => c.view), ...doc.views.flatMap((x) => x.children)];
  return places.some((x) => x.name.replace(/^self\./, '') === name && around(x, test));
}
/** A Mac has a pointer, a watch and a television have sizes of their own. */
const elsewhere = (doc) => /(^|[/_ +.-])(mac|macos|osx|watch|watchos|tv|tvos|visionos)([/_ +.-]|$)|Watch ?(App|Kit|Extension)|\bMac(App|OS)/i.test(doc.path) || /\w(Watch|TV)(\/|$)/.test(doc.path.replace(/[^/]*$/, ''));
/** The strings somebody can read in an argument, without the notes for a translator. */
const said = (doc, a) => doc.strings.filter((s) => s.at >= a.at && s.end <= a.end && !/(\bcomment:\s*|\[)"+$/.test(doc.text.slice(Math.max(0, s.at - 24), s.at))).map((s) => doc.text.slice(s.at, s.end));

/** Where a control keeps what it shows. undefined when its first closure is something else. */
const front = (v) => (v.closures.some((c) => c.label === 'label') || arg(v, 'label') ? 'label' : v.is === 'Button' && !arg(v, 'action') ? undefined : '');
/** Everything a control shows. undefined when a part of it cannot be seen from here. */
function face(doc, v) {
  const place = front(v), out = [];
  const go = (list, at) => list.every((c) => {
    if (!at.includes(c.place)) return true;
    if (!c.is) return /^(Color|Font|LinearGradient|Material)\b/.test(c.name) || !(/^[A-Z]/.test(c.name) || /[{;\n]\s*$/.test(doc.code.slice(Math.max(0, c.at - 80), c.at)));
    if (c.strange.some((s) => !/^(fill|stroke|strokeBorder|trim)$/.test(s))) return false;
    out.push(c);
    return go(c.children, STACKS.includes(c.is) || c.is === 'Label' || c.is === 'ForEach' ? ['', '.overlay', '.background', 'icon', 'title'] : ['.overlay', '.background']);
  });
  return place !== undefined && go(v.children, [place]) ? out : undefined;
}

/** Width and height after its modifiers. null: as large as what is in it. undefined: nobody can tell. */
function box(doc, v) {
  let w = null, h = null;
  const side = (m, now, of) => {
    if (m.args.some((a) => a.label === `max${of}` || a.label === `ideal${of}`)) return undefined;
    const fix = arg(m, of.toLowerCase()), min = arg(m, `min${of}`), n = number(doc, fix ?? min);
    if (fix) return n;
    if (!min) return now;
    return n === undefined || now === undefined ? undefined : now === null ? (n >= 44 ? n : undefined) : Math.max(now, n);
  };
  for (const m of v.modifiers) {
    if (m.maybe) return undefined;
    if (m.name === 'frame') { w = side(m, w, 'Width'); h = side(m, h, 'Height'); }
    else if (m.name === 'padding') {
      const [a, b] = m.args, some = a?.kind === 'code' && /^(\.|\[|Edge)/.test(code(doc, a)), sides = some ? code(doc, a) : '.all', n = some ? (b ? number(doc, b) : 16) : a ? number(doc, a) : 16;
      const add = (now, one, two, both) => { const k = /\.all\b/.test(sides) || sides.includes(both) ? 2 : sides.includes(one) + sides.includes(two); return !k || now === null || now === undefined ? now : n === undefined ? undefined : now + k * n; };
      w = add(w, '.leading', '.trailing', '.horizontal'); h = add(h, '.top', '.bottom', '.vertical');
    } else if (m.name === 'contentShape' && /inset|padding|scale|\.size|path/i.test(code(doc, m))) return undefined;
    else if (['scaleEffect', 'modifier', 'fixedSize', 'containerRelativeFrame', 'safeAreaPadding', 'scenePadding', 'position'].includes(m.name) || (m.name === 'aspectRatio' && (w !== null || h !== null))) return undefined;
  }
  return { w, h };
}

// Apple's own colours, light and dark, before and after iOS 26. Without the ones it writes white on itself.
const APPLE = { orange: ['ff9500', 'ff9f0a', 'ff8d28', 'ff9230'], yellow: ['ffcc00', 'ffd60a', 'ffd600'], green: ['34c759', '30d158'], mint: ['00c7be', '63e6e2', '00c8b3', '00dac3'], teal: ['30b0c7', '40cbe0', '00c3d0', '00d2e0'], cyan: ['32ade6', '64d2ff', '00c0e8', '3cd3fe'], gray: ['8e8e93'], white: ['ffffff'], black: ['000000'] };
/** A colour as SwiftUI writes it, in every shade it can have. undefined when it is not certain. */
function paint(src) {
  const [, base, , more] = /^\s*(.+?)(\.opacity\(\s*([\d.]+)\s*\))?\s*$/s.exec(src) ?? [], a = more === undefined ? 1 : +more;
  const name = /^(?:Color)?\.(\w+)$/.exec(base)?.[1];
  if (Object.hasOwn(APPLE, name ?? '')) return APPLE[name].map((h) => ({ r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4), 16), a }));
  const grey = /^Color\(\s*white:\s*([\d.]+)\s*(?:,\s*opacity:\s*([\d.]+)\s*)?\)$/.exec(base);
  if (grey) return [{ r: grey[1] * 255, g: grey[1] * 255, b: grey[1] * 255, a: a * (grey[2] ?? 1) }];
  const N = '([\\d.]+)(\\s*/\\s*255(?:\\.0)?)?', own = new RegExp(`^Color\\((?:\\s*\\.sRGB\\s*,)?\\s*red:\\s*${N}\\s*,\\s*green:\\s*${N}\\s*,\\s*blue:\\s*${N}\\s*(?:,\\s*opacity:\\s*([\\d.]+)\\s*)?\\)$`).exec(base);
  if (!own) return undefined;
  const [r, g, b] = [1, 3, 5].map((i) => (own[i + 1] ? +own[i] : own[i] * 255));
  return Math.max(r, g, b) <= 255 ? [{ r, g, b, a: a * (own[7] ?? 1) }] : undefined;
}
/** What lies behind a text, in every shade. undefined when nobody can tell. */
function ground(doc, v) {
  for (let p = v; p; p = p.parent) {
    if (odd(p)) return undefined;
    for (const m of p.modifiers) {
      if (m.maybe || ['glassEffect', 'blendMode', 'colorInvert', 'listRowBackground', 'containerBackground'].includes(m.name) || (/^(button|menu)Style$/.test(m.name) && !/plain|borderless/i.test(code(doc, m)))) return undefined;
      if (m.name !== 'background') continue;
      const src = m.closures[0] ? doc.code.slice(m.closures[0].from, m.closures[0].to) : m.args[0] ? code(doc, m.args[0]) : '';
      return paint(src) ?? paint(/^\s*(?:Rectangle|Capsule|Circle|RoundedRectangle)\((?:[^()]|\([^()]*\))*\)\s*\.(?:fill|foregroundColor|foregroundStyle)\(((?:[^()]|\([^()]*\))*)\)\s*$/.exec(src)?.[1] ?? '');
    }
    if (!['', 'label'].includes(p.place) || !['HStack', 'VStack', 'Group', 'LazyHStack', 'LazyVStack', 'Button', 'NavigationLink'].includes(p.parent?.is)) return undefined;
  }
  return undefined;
}
/** The size of a text, when a font says it, and whether it is bold. */
function letters(doc, v) {
  let bold = false;
  for (let p = v; p; p = p.parent) {
    const f = mods(p, 'font')[0], s = f?.args[0] ? code(doc, f.args[0]) : '';
    bold ||= mods(p, 'bold').length > 0 || /\.(bold|heavy|black)\b/.test(s + mods(p, 'fontWeight').map((m) => code(doc, m)).join());
    if (f) return { size: STYLES[/^\s*(?:Font)?\.(?:system\(\s*\.)?(\w+)/.exec(s)?.[1]] ?? (+(/^\s*(?:Font)?\.system\(\s*size:\s*([\d.]+)\s*[,)]/.exec(s)?.[1] ?? NaN) || undefined), bold };
    if (odd(p)) break;
  }
  return { bold };
}
/** An emoji or a dash is no text that somebody reads. */
const readable = (t) => { const s = t.args[0]; return !(s?.kind === 'string' && s.sure && !/[\p{L}\d]/u.test(s.value)); };
/** 4.5 for text. 3 when it is large, and when nobody can tell how large it is. */
const needed = ({ size, bold }) => (size === undefined || size >= (bold ? 18.66 : 24) ? 3 : 4.5);

// Fields where the right keyboard and the filled in answer depend on one line. Any of the words in `has` settles it.
const FIELDS = [
  { what: /e-?mail/i, has: /emailAddress|username/, say: 'An address for mail without its keyboard.', fix: '.keyboardType(.emailAddress).textContentType(.emailAddress)' },
  { what: /\bphone|telephone|mobileNumber/i, not: /this phone|phone['’]s|\bname\b/i, has: /[pP]honePad|telephoneNumber/, say: 'A phone number without the keyboard for it.', fix: '.keyboardType(.phonePad).textContentType(.telephoneNumber)' },
  { what: /one.?time.?(code|password)|verification.?code|\botp\b|\b2fa|\btotp/i, has: /oneTimeCode/, say: 'A code from a message, and nothing offers to fill it in.', fix: '.textContentType(.oneTimeCode).keyboardType(.numberPad)' },
  { what: /\burl\b|website/i, has: /URL|webSearch/, say: 'A web address without its keyboard.', fix: '.keyboardType(.URL)' },
];
const MOVES = /\.(move|slide|push|offset|scale)\b/;
const CALM = /reduc\w*(motion|animation)|(motion|animation)\w*reduc/i;

/** An example: what stands in the body of a view, and what stands before the body. */
const view = (body, before = '') => `struct A: View {\n${before && `  ${before}\n`}  var body: some View {\n    ${body}\n  }\n}`;

export default [
  {
    id: 'native-elements-first',
    must: true,
    skill: 'ordinary-a11y',
    find(doc) {
      const out = [];
      for (const v of doc.views) {
        if (!DRAWN.includes(v.is) || v.strange.length) continue;
        const tap = mods(v, 'onTapGesture')[0], count = tap && arg(tap, 'count');
        // Two taps are an extra. What only lets go of the keyboard is no button.
        if (!tap || tap.maybe || (count && certain(doc, count) !== 1)) continue;
        const does = tap.closures[0] ?? arg(tap, 'perform'), code = does && doc.code.slice(does.at, does.end);
        if (!code || /\b(resignFirstResponder|endEditing|hideKeyboard|dismissKeyboard)\b|\b\w*([fF]ocus|[kK]eyboard)\w*\s*=/.test(code)) continue;
        // On a film or a photo a tap brings the controls back. Nobody would draw a button there.
        if (/\b\w*([cC]ontrols?|[cC]hrome|[tT]oolbars?|[oO]verlay|[fF]ull[sS]creen|[iI]mmersive)\w*(\??\.\w+)*\.toggle\(|\b(present|show|reveal)\w*(Bar|Controls?|Chrome)\(\)|\b(on)?([tT]oggle(Chrome|Controls?|Overlay|Toolbars?|UI|FullScreen)|[wW]ake(Up)?)\b/.test(code)) continue;
        if (mods(v, ...TOLD).length || up(v, (p) => CONTROLS.includes(p.is) || mods(p, ...TOLD).length > 0)) continue;
        // With a button in it the tap only makes that one larger.
        if (inside(v, ...CONTROLS).length) continue;
        out.push({ at: tap.at, say: 'Listens to a tap, but is no button.', fix: `Button { … } label: { ${v.is} … }`, also: [v.at] });
      }
      return out;
    },
    bad: [
      'struct A: View {\n  var body: some View {\n    Image(systemName: "xmark")\n      .onTapGesture { close() }\n  }\n}',
      'struct A: View {\n  var body: some View {\n    HStack { Text("Open") }\n      .padding(8)\n      .onTapGesture(perform: open)\n  }\n}',
      'struct A: View {\n  var body: some View {\n    List(items) { item in\n      Text(item.name).onTapGesture { selected = item }\n    }\n  }\n}',
    ],
    good: [
      'struct A: View {\n  var body: some View {\n    HStack { Text("More"); Button("Show") { open.toggle() } }\n      .onTapGesture { open.toggle() }\n  }\n}',
      'struct A: View {\n  var body: some View {\n    Button { close() } label: { Image(systemName: "xmark") }\n  }\n}',
      'struct A: View {\n  var body: some View {\n    Image("cat").onTapGesture(count: 2) { like() }\n  }\n}',
      'struct A: View {\n  var body: some View {\n    Image(systemName: "xmark")\n      .onTapGesture { close() }\n      .accessibilityAddTraits(.isButton)\n  }\n}',
      'struct A: View {\n  var body: some View {\n    VStack { TextField("Name", text: $name) }\n      .onTapGesture { isFocused = false }\n  }\n}',
      'struct A: View {\n  var body: some View {\n    // Image("a").onTapGesture { close() }\n    Text(".onTapGesture { close() }")\n  }\n}',
      '#Preview {\n  Text("Hello").onTapGesture { print("a") }\n}',
      'struct A: View {\n  var body: some View {\n    Color.black.opacity(0.4).onTapGesture { close() }\n  }\n}',
      view('ZStack { Film() }.contentShape(Rectangle()).onTapGesture { controlsVisible.toggle() }', '@State var controlsVisible = true'),
    ],
  },
  {
    id: 'alt-by-purpose',
    must: true,
    skill: 'ordinary-a11y',
    find(doc) {
      const out = [];
      for (const v of doc.views) {
        if (!['Button', 'Menu', 'NavigationLink', 'Link'].includes(v.is) || v.strange.length || anywhere(doc, v, named)) continue;
        const first = v.args[0];
        if (first && !first.label && (v.is !== 'Link' || first.kind === 'string')) continue; // it has a title
        const all = face(doc, v), img = all?.find((x) => x.is === 'Image');
        if (!img || arg(img, 'label') || all.some((x) => !['Image', ...STACKS, ...SHAPES].includes(x.is) || mods(x, ...NAMED).length)) continue;
        // It names more than one when it changes with a state.
        const names = img.args[0] ? said(doc, img.args[0]) : [], off = mods(v, 'disabled').some((m) => certain(doc, m.args[0]) === true);
        if (off || (img.args[0]?.label === 'systemName' && names.length && names.every((n) => SPOKEN.test(n)))) continue;
        // A symbol brings the name of its shape. That is not what the button does.
        const symbol = img.args[0]?.label?.startsWith('system'), does = names.length === 1 && symbol ? DOES.find(([re]) => re.test(names[0]))?.[1] : undefined;
        out.push({ at: v.at, say: names.length === 1 && symbol ? `Only the symbol "${names[0]}". VoiceOver names the shape, not what it does.` : 'Only a picture. VoiceOver cannot say what it does.', fix: `.accessibilityLabel("${does ?? 'What it does'}")`, also: [img.at] });
      }
      return out;
    },
    bad: [
      view('Button { send() } label: { Image(systemName: "paperplane.fill") }'),
      view('Button { tidy() } label: { Image(systemName: "line.3.horizontal.decrease") }'),
      view('Button(action: close) {\n      ZStack { Circle().fill(.gray); Image("cross").resizable() }\n    }'),
      view('Menu {\n      Button("Name") { sort() }\n    } label: {\n      Image(systemName: down ? "chevron.down" : "chevron.up").frame(width: 44, height: 44)\n    }'),
    ],
    good: [
      view('Button { send() } label: { Image(systemName: "paperplane") }\n      .accessibilityLabel("Send")'),
      view('Button { close() } label: { Image(systemName: "xmark.circle.fill") }'),
      view('Button { close() } label: { Label("Close", systemImage: "xmark").labelStyle(.iconOnly) }'),
      view('Button("Close", systemImage: "xmark") { close() }.labelStyle(.iconOnly)'),
      view('Button { close() } label: { HStack { Image("cross"); Text("Close") } }'),
      view('Button { close() } label: { Image("cross").accessibilityLabel("Close") }'),
      view('Button { open() } label: { Image("cover"); CoverTitle(book) }'),
      view('Button { close() } label: { Image("cross") }.iconButton("Close")'),
      view('HStack { Button { close() } label: { Image("cross") } }\n      .accessibilityElement(children: .ignore)'),
    ],
  },
  {
    id: 'wcag-images',
    must: true,
    skill: 'ordinary-a11y',
    // SwiftUI takes the name of the file for the name of the picture. A symbol brings a real one with it.
    find(doc) {
      const out = [];
      for (const v of doc.views) {
        const a = v.args[0];
        // Without a view around it, or in one nobody here knows, somebody else may name it.
        if (v.is !== 'Image' || !v.parent || !a || a.label || a.kind !== 'string' || !a.sure || !a.value || arg(v, 'label')) continue;
        if (anywhere(doc, v, named) || around(v, (p) => odd(p) || !p.is || CONTROLS.includes(p.is) || p.is === 'Label' || p.is === 'Text' || ['.tabItem', '.badge', '.mask', '.background', 'icon'].includes(p.place) || mods(p, 'onTapGesture', 'tabItem').length > 0)) continue;
        out.push({ at: v.at, say: `VoiceOver reads the file name "${a.value}".`, fix: `Image(decorative: "${a.value}"), or .accessibilityLabel(…) when it says something` });
      }
      return out;
    },
    bad: [view('VStack { Image("empty-inbox"); Text("Nothing new") }'), view('ZStack {\n      Image("hero_bg_2").resizable().scaledToFill()\n      Text("Welcome")\n    }')],
    good: [
      view('VStack { Image(decorative: "empty-inbox"); Text("Nothing new") }'),
      view('VStack { Image("chart").accessibilityLabel("Sales went up by 4 percent"); Text("June") }'),
      view('VStack { Image("empty-inbox"); Text("Nothing new") }\n      .accessibilityElement(children: .combine)'),
      view('HStack { Image(systemName: "star.fill"); Text("Favourite") }'),
      view('VStack { Image(book.cover); Text(book.title) }'),
      view('Label { Text("Inbox") } icon: { Image("inbox") }'),
      view('VStack { Image("chart", label: Text("Sales")); Text("June") }'),
      view('Card(picture: Image("chart"), title: "Sales")'),
      'extension Image {\n  static var logo: some View { Image("logo-mark").resizable() }\n}',
    ],
  },
  {
    id: 'wcag-forms',
    must: true,
    skill: 'ordinary-forms',
    find(doc) {
      const out = [], HEARD = { Toggle: '"off"', Slider: 'the value', Picker: 'the choice', Stepper: '"stepper"', DatePicker: 'the date', ColorPicker: '"colour"', TextField: '"text field"', SecureField: '"secure text field"' };
      for (const v of doc.views) {
        if (!HEARD[v.is] || v.strange.length || anywhere(doc, v, named) || up(v, 'LabeledContent') || arg(v, 'prompt')) continue;
        const a = v.args[0], empty = a && !a.label && a.kind === 'string' && a.sure && !a.value.trim();
        const bare = v.is === 'Slider' && a?.label === 'value' && !v.closures.some((c) => c.label !== 'onEditingChanged') && !arg(v, 'label');
        // In these three one hears the choices themselves.
        if ((!empty && !bare) || anywhere(doc, v, (p) => mods(p, 'pickerStyle').some((m) => /segmented|inline|palette/i.test(code(doc, m))))) continue;
        out.push({ at: v.at, say: `No name. VoiceOver only says ${HEARD[v.is]}.`, fix: v.is === 'Slider' ? '.accessibilityLabel("What it sets")' : `${v.is}("Name", …)${/Field/.test(v.is) ? '' : '.labelsHidden()'}` });
      }
      return out;
    },
    bad: [
      view('HStack { Text("Sound"); Toggle("", isOn: $sound) }', '@State var sound = true'),
      view('Slider(value: $volume, in: 0...1)', '@State var volume = 0.5'),
      view('TextField("", text: $name)', '@State var name = ""'),
    ],
    good: [
      view('Toggle("Sound", isOn: $sound).labelsHidden()', '@State var sound = true'),
      view('Slider(value: $volume, in: 0...1) { Text("Volume") }', '@State var volume = 0.5'),
      view('Slider(value: $volume).accessibilityLabel("Volume")', '@State var volume = 0.5'),
      view('LabeledContent("Sound") { Toggle("", isOn: $sound) }', '@State var sound = true'),
      view('Picker("", selection: $tab) { Text("New").tag(0); Text("Old").tag(1) }.pickerStyle(.segmented)', '@State var tab = 0'),
      'struct A: View {\n  var body: some View { tabs(id: 1).pickerStyle(.segmented) }\n  func tabs(id: Int = 0) -> some View {\n    Picker("", selection: $tab) { Text("New").tag(0); Text("Old").tag(1) }\n  }\n}',
      view('TextField("", text: $name, prompt: Text("Name"))', '@State var name = ""'),
      view('Toggle(isOn: $sound) { Text("Sound") }', '@State var sound = true'),
    ],
  },
  {
    id: 'form-controls',
    must: false,
    skill: 'ordinary-forms',
    find(doc) {
      const out = [];
      for (const v of doc.views) {
        if (!['TextField', 'SecureField'].includes(v.is) || elsewhere(doc)) continue;
        const set = [];
        if (around(v, (p) => { set.push(...mods(p, 'keyboardType', 'textContentType').map((m) => code(doc, m))); return odd(p); })) continue;
        // What it asks for: its title, or the name of what it writes to.
        const to = arg(v, 'text') ?? arg(v, 'value'), title = v.args[0] && !v.args[0].label ? said(doc, v.args[0]).join(' ') : '', about = `${title} ${to ? code(doc, to).replace(/.*\./s, '').replace(/([a-z])([A-Z])/g, '$1 $2') : ''}`;
        // What opens a file, a network or a certificate is no password of this app. Filling one in would be wrong.
        const strange = /certificate|\bcert\b|wi-?fi|network|ssid|router|\bpin\b|archive|backup|encrypt|decrypt|\bpdf\b|document|\bfile|\bzip\b|\bkey(chain|file)?\b|\bshare\b/i.test(`${about} ${doc.path.split('/').at(-1)} ${doc.text.slice(v.at, v.end).replace(/([a-z])([A-Z])/g, '$1 $2')}`.replace(/([a-z])([A-Z])/g, '$1 $2'));
        const has = set.join(' '), hit = v.is === 'TextField' && FIELDS.find((f) => f.what.test(about) && !f.not?.test(about));
        if (v.is === 'SecureField') { if (/password|\bpwd\b/i.test(about) && !strange && !/textContentType/.test(has)) out.push({ at: v.at, say: 'Does not say it is a password. The iPhone has to guess before it can fill it in.', fix: '.textContentType(.password), or .newPassword' }); }
        else if (hit) { if (!hit.has.test(has)) out.push({ at: v.at, say: hit.say, fix: hit.fix }); }
        else if (/^\s*\.(number|currency|percent)\b/.test(arg(v, 'format') ? code(doc, arg(v, 'format')) : '') && !/keyboardType/.test(has)) out.push({ at: v.at, say: 'Asks for a number with the keyboard for letters.', fix: '.keyboardType(.decimalPad)' });
      }
      return out;
    },
    bad: [
      view('TextField("Email", text: $email)', '@State var email = ""'),
      view('SecureField("Password", text: $login.password)', '@Binding var login: Login'),
      view('TextField("Amount", value: $amount, format: .number)', '@State var amount = 0'),
    ],
    good: [
      view('TextField("Email", text: $email).keyboardType(.emailAddress)', '@State var email = ""'),
      view('TextField("Email", text: $email).textContentType(.username)', '@State var email = ""'),
      view('VStack { TextField("Email", text: $email) }.keyboardType(.emailAddress)', '@State var email = ""'),
      view('TextField("Email", text: $email).loginField()', '@State var email = ""'),
      view('SecureField("API key", text: $key)', '@State var key = ""'),
      view('SecureField("Certificate password", text: $certificatePassword)', '@State var certificatePassword = ""'),
      view('SecureField("Wi-Fi password", text: $password)', '@State var password = ""'),
      view('TextField("Name", text: $name)', '@State var name = ""'),
      view('TextField("This phone’s name", text: $deviceName)', '@State var deviceName = ""'),
      view('TextField("Amount", value: $amount, format: .number).keyboardType(.numberPad)', '@State var amount = 0'),
    ],
  },
  {
    id: 'touch-target',
    must: true,
    skill: 'ordinary-a11y',
    // A button is as large as its label. In a bar and in a row of a list the system makes it larger.
    find(doc) {
      const out = [];
      if (elsewhere(doc)) return out;
      for (const v of doc.views) {
        if (!['Button', 'Menu'].includes(v.is) || v.strange.length || anywhere(doc, v, bar)) continue;
        const style = around(v, (p) => mods(p, 'buttonStyle', 'menuStyle').length > 0), own = style && code(doc, mods(style, 'buttonStyle', 'menuStyle')[0]);
        if (own && !/\(\s*(\.plain|\.borderless|PlainButtonStyle\(\)|BorderlessButtonStyle\(\))\s*\)/.test(own)) continue;
        if (up(v, (p) => odd(p) || mods(p, 'controlSize').length > 0 || p.is === 'Menu' || ['.alert', '.confirmationDialog'].includes(p.place) || (!own && ['List', 'Form', 'Section'].includes(p.is)))) continue;
        const place = front(v), label = place === undefined ? [] : v.children.filter((c) => c.place === place && /[{;\n:]\s*$/.test(doc.code.slice(Math.max(0, c.at - 60), c.at)));
        if (label.length !== 1 || !label[0].is || label[0].strange.length) continue;
        const small = box(doc, label[0]), whole = box(doc, v);
        if (!small || !whole) continue;
        const max = (a, b) => (typeof a === 'number' && b !== undefined ? Math.max(a, b ?? 0) : undefined), w = max(small.w, whole.w), h = max(small.h, whole.h);
        if (!(w < 44 || h < 44)) continue;
        out.push({ at: v.at, say: `${w === undefined ? `${round(h, 10)} high` : h === undefined ? `${round(w, 10)} wide` : `${round(w, 10)} by ${round(h, 10)}`}. A finger needs 44.`, fix: `.frame(${[w < 44 && 'minWidth: 44', h < 44 && 'minHeight: 44'].filter(Boolean).join(', ')}).contentShape(Rectangle())`, also: mods(label[0], 'frame', 'padding').map((m) => m.at) });
      }
      return out;
    },
    bad: [
      view('Button { close() } label: {\n      Image(systemName: "xmark").frame(width: 24, height: 24)\n    }\n    .buttonStyle(.plain)'),
      view('Button(action: close) {\n      Image(systemName: "xmark").frame(width: size, height: size).padding(6).contentShape(Rectangle())\n    }', 'let size: CGFloat = 20'),
      view('Button { open() } label: {\n      HStack { Text("Likes"); Spacer() }.frame(height: 20)\n    }\n    .buttonStyle(.borderless)'),
    ],
    good: [
      view('Button { close() } label: {\n      Image(systemName: "xmark").frame(width: 44, height: 44)\n    }\n    .buttonStyle(.plain)'),
      view('Button { close() } label: {\n      Image(systemName: "xmark").frame(width: 24, height: 24).padding(10)\n    }\n    .buttonStyle(.plain)'),
      view('Button { close() } label: {\n      Image(systemName: "xmark").frame(width: 24, height: 24).contentShape(Rectangle().inset(by: -10))\n    }\n    .buttonStyle(.plain)'),
      view('Button { close() } label: {\n      Image(systemName: "xmark").frame(width: 24, height: 24)\n    }\n    .buttonStyle(.bordered)'),
      view('Text("Hello").toolbar {\n      Button { close() } label: { Image(systemName: "xmark").frame(width: 24, height: 24) }\n    }'),
      'struct A: View {\n  var body: some View { Text("Hello").navigationBarItems(trailing: HStack { close }) }\n  var close: some View {\n    Button { quit() } label: { Image(systemName: "xmark").frame(width: 24, height: 24) }\n  }\n}',
      view('List {\n      Button { open() } label: { Image("a").frame(width: 24, height: 24) }\n    }'),
      view('Button { close() } label: {\n      Image(systemName: "xmark").frame(width: size, height: size)\n    }', 'var size: CGFloat'),
      view('Button { close() } label: {\n      HStack { Image("a").frame(width: 24, height: 24); Text("Close") }\n    }'),
    ],
  },
  {
    id: 'hit-area-extension',
    must: false,
    skill: 'ordinary-a11y',
    // Where nothing is drawn, a stack does not answer. A default button in a list does.
    find(doc) {
      const out = [];
      for (const v of doc.views) {
        if (v.strange.length || mods(v, 'contentShape').length) continue;
        const tap = mods(v, 'onTapGesture')[0], plain = mods(v, 'buttonStyle').some((m) => /\(\s*(\.plain|PlainButtonStyle\(\))\s*\)/.test(code(doc, m)));
        const label = v.is === 'Button' && plain ? v.children.filter((c) => c.place === front(v) && c.is) : [], row = label.length === 1 ? label[0] : tap && v;
        if (row?.is !== 'HStack' || row.strange.length) continue;
        const before = row === v ? v.modifiers.slice(0, v.modifiers.indexOf(tap)) : row.modifiers;
        if (before.some((m) => m.maybe || ['contentShape', 'background', 'glassEffect', 'overlay', 'border'].includes(m.name))) continue;
        if (!row.children.some((c) => c.is === 'Spacer' && !c.place && !c.maybe) && !before.some((m) => m.name === 'frame' && /maxWidth:\s*\.infinity/.test(code(doc, m)))) continue;
        out.push({ at: row === v ? tap.at : row.at, say: 'The empty part of this row does not answer a finger.', fix: `.contentShape(Rectangle())${row === v ? ' before .onTapGesture' : ' on the HStack'}` });
      }
      return out;
    },
    bad: [
      view('Button { open() } label: {\n      HStack { Text("Account"); Spacer(); Image(systemName: "chevron.forward") }\n    }\n    .buttonStyle(.plain)'),
      view('HStack { Text("Account"); Spacer(); Text("3") }\n      .padding()\n      .onTapGesture { open() }'),
    ],
    good: [
      view('Button { open() } label: {\n      HStack { Text("Account"); Spacer(); Image(systemName: "chevron.forward") }.contentShape(Rectangle())\n    }\n    .buttonStyle(.plain)'),
      view('Button { open() } label: {\n      HStack { Text("Account"); Spacer() }.padding().background(.white)\n    }\n    .buttonStyle(.plain)'),
      view('Button { open() } label: { HStack { Text("Account"); Spacer() } }'),
      view('HStack { Text("Account"); Text("3") }\n      .onTapGesture { open() }'),
      view('HStack { Text("Account"); Spacer() }\n      .contentShape(.rect)\n      .onTapGesture { open() }'),
    ],
  },
  {
    id: 'wcag-contrast',
    must: true,
    skill: 'ordinary-contrast',
    find(doc) {
      const out = [], white = { r: 255, g: 255, b: 255, a: 1 }, black = { r: 0, g: 0, b: 0, a: 1 };
      // On a television every text style is large.
      if (/(^|[/_ +.-])(tv|tvos)([/_ +.-]|$)/i.test(doc.path)) return out;
      const denser = (f, b, need) => { for (let a = Math.ceil(f.a * 100); f.a < 1 && a <= 100; a++) if (contrast({ ...f, a: a / 100 }, b) >= need) return a < 100 ? `.opacity(${a / 100})` : 'the colour without .opacity'; return 'another text colour, or another ground'; };
      const tell = (m, now, need, fix) => out.push({ at: m.at, say: `${Math.floor(now * 10) / 10} to 1. ${need === 3 ? 'Even large text needs 3' : 'Text needs 4.5'}.`, fix });
      for (const v of doc.views) {
        if (!['Text', 'Label'].includes(v.is) || !readable(v) || v.strange.length || mods(v, 'accessibilityHidden', 'blendMode').length) continue;
        const need = needed(letters(doc, v)), dim = mods(v, 'opacity').map((m) => [m, number(doc, m.args[0])]).find(([m, n]) => !m.maybe && n > 0);
        const from = around(v, (p) => mods(p, 'foregroundStyle', 'foregroundColor').length > 0 || odd(p)), m = from && mods(from, 'foregroundStyle', 'foregroundColor')[0];
        const src = m && !m.maybe && m.args.length === 1 ? code(doc, m.args[0]).trim() : '', front = paint(src), back = front && ground(doc, v);
        // These two are the text colour at 30 and at 18 percent, unless somebody outside chose another one.
        const faint = from === v && /^(?:HierarchicalShapeStyle)?\.(tertiary|quaternary)$/.exec(src)?.[1];
        if (faint) { if (!up(v, (p) => mods(p, 'foregroundStyle', 'foregroundColor').length > 0 || odd(p))) tell(m, faint === 'tertiary' ? 1.7 : 1.4, need, need === 3 ? '.foregroundStyle(.secondary)' : '.foregroundStyle(.primary.opacity(0.7))'); continue; }
        if (back?.every((b) => b.a === 1)) {
          const all = back.flatMap((b) => front.map((f) => ({ f, b, n: contrast(f, b) }))), best = all.reduce((x, y) => (y.n > x.n ? y : x));
          // Apple writes white on its own colours itself. Only what no size can save is told there.
          if (best.n < (front.length + back.length > 2 ? 3 : need)) tell(m, best.n, need, denser(best.f, best.b, need));
          continue;
        }
        // Whatever lies behind it: nothing see-through can stand out more than black on white, or white on black.
        const a = dim ? dim[1] : from === v ? +(/\.opacity\(\s*([\d.]+)\s*\)$/.exec(src)?.[1] ?? 1) : 1;
        const top = Math.max(contrast({ ...black, a }, white), contrast({ ...white, a }, black));
        if (a < 1 && top < need) tell(dim ? dim[0] : m, top, need, `.opacity(${need === 3 ? 0.6 : 0.7}) at least`);
      }
      return out;
    },
    bad: [
      view('Text("2 hours ago").foregroundStyle(.tertiary)'),
      view('Text("New").font(.caption).foregroundColor(.white).padding(4).background(Color.gray)'),
      view('VStack { Text("Hello").font(.system(size: 13)).foregroundStyle(.black.opacity(0.5)) }.background(.white)'),
      view('Text("Optional").font(.footnote).opacity(0.4)'),
      view('Text("New").foregroundStyle(.white).padding(4).background(.yellow, in: Capsule())'),
    ],
    good: [
      view('Text("2 hours ago").foregroundStyle(.secondary)'),
      view('Text("New").font(.caption).foregroundColor(.white).padding(4).background(Color.blue)'),
      view('Text("?").foregroundStyle(.tertiary)'),
      view('Text("9:41").font(.system(size: 64)).foregroundStyle(.black.opacity(0.5)).background(.white)'),
      view('Text("Optional").font(.footnote).opacity(on ? 1 : 0.4)', 'var on: Bool'),
      view('Text("Hello").foregroundStyle(.white).background(Color("Ground"))'),
      view('Image(systemName: "star").foregroundStyle(.tertiary)'),
      view('ZStack { Color.black; Text("Hello").foregroundStyle(.white) }.background(.white)'),
      view('Text("New").foregroundStyle(.black).padding(4).background(.yellow, in: Capsule())'),
      { 'App tvOS/Player.swift': view('Text("Live").font(.caption).foregroundStyle(.white).background(Color.gray)') },
    ],
  },
  {
    id: 'wcag-typography',
    must: false,
    skill: 'ordinary-type',
    find(doc) {
      const out = [], near = (n) => Object.entries(STYLES).reduce((a, b) => (Math.abs(b[1] - n) < Math.abs(a[1] - n) ? b : a))[0];
      // How far a text grows until it stops, in percent of the usual size.
      const STOPS = { xSmall: 82, small: 88, medium: 94, large: 100, xLarge: 112, xxLarge: 124, xxxLarge: 135 };
      // A Mac has no text size of the reader. Round a dial, on the lock screen and in the island there is only so much room. Paper has no reader's size either.
      if (/(^|[/_ +.-])(mac|macos|osx|tv|tvos)([/_ +.-]|$)|\bMac(App|OS)|complication|lock ?screen|live ?activit|pdf|(^|[/ _-])previews?[/.]|accessory(Circular|Corner|Inline|Rectangular)/i.test(doc.path) || /\b(ActivityConfiguration|DynamicIsland)\s*[({]|\bImageRenderer\(/.test(doc.code)) return out;
      const texts = (v) => [v, ...inside(v)].filter((t) => ['Text', 'Label', 'TextField', 'TextEditor'].includes(t.is) && readable(t) && !around(t, named));
      for (const v of doc.views) {
        for (const m of mods(v, 'font')) {
          const size = /^(?:Font)?\.system\(\s*size:\s*(\w[\w.]*)\s*[,)]/.exec(m.args[0] ? code(doc, m.args[0]) : '')?.[1], call = size && doc.calls.find((c) => c.at >= m.at && c.end <= m.end && /\bsystem$/.test(c.name)), n = call && number(doc, arg(call, 'size'));
          if (!(n < 24) || m.maybe || !texts(v).some((t) => t === v || !around(t, (p) => p === v || mods(p, 'font').length > 0 || odd(p)) || around(t, (p) => p === v || mods(p, 'font').length > 0 || odd(p)) === v)) continue;
          out.push({ at: m.at, say: `${n} points for everybody. Text has to grow with the reader.`, fix: `.font(.${near(n)})` });
        }
        for (const m of mods(v, 'dynamicTypeSize')) {
          const [, upTo, to] = /^\.\s*dynamicTypeSize\(\s*([\w.]*?\s*\.\.\.\s*)?(?:DynamicTypeSize)?\.(\w+)\s*\)$/.exec(code(doc, m)) ?? [];
          if (STOPS[to] && texts(v).length && ![v, ...inside(v)].some((x) => mods(x, 'accessibilityShowsLargeContentViewer').length)) out.push({ at: m.at, say: `${upTo ? 'Stops' : 'Stays'} at ${STOPS[to]} percent. Text has to reach 200.`, fix: 'take it out, or .dynamicTypeSize(...DynamicTypeSize.accessibility3)' });
        }
      }
      return out;
    },
    bad: [
      view('Text("Hello").font(.system(size: 14, weight: .medium))'),
      view('VStack { Text("Hello"); Text("You") }.font(Font.system(size: SIZE))', 'let SIZE: CGFloat = 13'),
      view('Text("Hello").dynamicTypeSize(...DynamicTypeSize.large)'),
      view('HStack { Text("Hello") }.dynamicTypeSize(.medium)'),
    ],
    good: [
      view('Text("Hello").font(.subheadline.weight(.medium))'),
      view('Image(systemName: "star").font(.system(size: 14))'),
      view('Text("9:41").font(.system(size: 64))'),
      view('Text("Hello").font(.system(size: size))', '@ScaledMetric var size: CGFloat = 14'),
      view('Text("🎉").font(.system(size: 20))'),
      view('Text("Hello").font(.system(.body, design: .rounded))'),
      view('VStack { Image(systemName: "star"); Text("Hello").font(.body) }.font(.system(size: 14))'),
      view('Text("Hello").dynamicTypeSize(.small ... .accessibility3)'),
      view('Text("Hello").dynamicTypeSize(.xSmall...)'),
      { 'Mac/Settings.swift': view('Text("Folder").font(.system(size: 12))') },
      'struct Now: Widget {\n  var body: some WidgetConfiguration {\n    ActivityConfiguration(for: Trip.self) { context in\n      Text("Arrives").font(.system(size: 12))\n    } dynamicIsland: { context in island(context) }\n  }\n}',
      { 'store-preview/Preview.swift': view('Text("Total").font(.system(size: 14))') },
      { 'Export/ReportPDFPage.swift': view('Text("Total").font(.system(size: 8))') },
      { 'WatchComplications/Corner.swift': view('Text(label).font(.system(size: 9))', 'let label: String') },
    ],
  },
  {
    id: 'reduced-motion',
    must: true,
    skill: 'ordinary-motion',
    whole(project) {
      const docs = project.docs.filter((d) => d.kind === 'swift' && d.got && !d.failed), places = [];
      if (docs.some((d) => CALM.test(d.code))) return [];
      for (const doc of docs) for (const v of doc.views) {
        if (doc.views.some((p) => p.name === '#Preview' && v.at > p.at && v.at < p.end)) continue;
        for (const m of v.modifiers) if ((m.name === 'transition' && MOVES.test(code(doc, m))) || ['matchedGeometryEffect', 'keyframeAnimator'].includes(m.name)) places.push({ doc, at: m.at });
      }
      // One is a detail. From three on it is how the app moves.
      return places.length < 3 ? [] : [{ ...places[0], say: `Things move in ${places.length} places, and none asks for Reduce Motion.`, fix: '@Environment(\\.accessibilityReduceMotion) var reduceMotion, then .transition(reduceMotion ? .opacity : …)' }];
    },
    bad: [
      view('VStack {\n      if a { Text("A").transition(.move(edge: .top)) }\n      if b { Text("B").transition(.slide) }\n      if c { Text("C").transition(.scale(scale: 0.9).combined(with: .opacity)) }\n    }'),
      { 'A.swift': view('Text("A").matchedGeometryEffect(id: 1, in: space)'), 'B.swift': view('Text("B").matchedGeometryEffect(id: 1, in: space).transition(.push(from: .leading))') },
    ],
    good: [
      { 'A.swift': view('VStack { Text("A").transition(.slide); Text("B").transition(.slide); Text("C").transition(.slide) }'), 'B.swift': view('Text("B")', '@Environment(\\.accessibilityReduceMotion) var calm') },
      view('VStack { Text("A").transition(.opacity); Text("B").transition(.opacity); Text("C").transition(.opacity) }'),
      view('VStack { Text("A").transition(.slide); Text("B") }'),
      view('VStack { Text("A").transition(still); Text("B").transition(.slide); Text("C").transition(.slide); Text("D").transition(.slide) }', 'var still: AnyTransition { UIAccessibility.isReduceMotionEnabled ? .opacity : .slide }'),
    ],
  },
  {
    id: 'transition-specificity',
    must: false,
    skill: 'ordinary-motion',
    // The old form without a value watches everything in the view. $value.animation() is about a binding.
    find(doc) {
      const out = [];
      for (const v of doc.views) for (const m of mods(v, 'animation')) {
        if (m.args.length !== 1 || m.args[0].label || m.closures.length || !/^[A-Z]/.test(v.name) || /^(Animation|AnyTransition|Binding)\b/.test(v.name) || /^\s*(nil|\.none)\s*$/.test(code(doc, m.args[0]))) continue;
        const curve = text(doc, m.args[0]);
        out.push({ at: m.at, say: 'Animates every change in it, also those nobody meant.', fix: `.animation(${curve.length < 40 ? curve : '…'}, value: …)` });
      }
      return out;
    },
    bad: [view('Text("Hello").opacity(on ? 1 : 0).animation(.easeOut)'), view('VStack { Text("Hello") }\n      .animation(.spring(response: 0.3))')],
    good: [
      view('Text("Hello").opacity(on ? 1 : 0).animation(.easeOut, value: on)'),
      view('Text("Hello").animation(.easeOut) { $0.opacity(on ? 1 : 0) }'),
      view('Toggle("On", isOn: $on.animation(.easeOut))'),
      view('Text("Hello").animation(nil)'),
      view('Text("Hello").transition(.opacity.animation(.easeOut))'),
    ],
  },
  {
    id: 'never-scale-zero',
    must: false,
    skill: 'ordinary-motion',
    find(doc) {
      const out = [];
      for (const v of doc.views) for (const m of v.modifiers) {
        const s = code(doc, m);
        // On its way out it may get as small as it likes.
        if (m.name === 'transition') for (const x of s.replace(/removal:.*/s, '').matchAll(/\.scale\b(?:\(((?:[^()]|\([^()]*\))*)\))?/g)) {
          const n = /scale:\s*([^,]+)/.exec(x[1] ?? '')?.[1].trim();
          if (n === undefined || (/^[\d.]+$/.test(n) && +n < 0.5)) out.push({ at: m.at + x.index, say: `Grows from ${n === undefined || +n === 0 ? 'nothing' : `${round(n * 100, 1)} percent`}. Start at 95 percent.`, fix: '.scale(scale: 0.95).combined(with: .opacity)' });
        }
        if (m.name === 'scaleEffect' && /^\.\s*scaleEffect\(\s*[^?()]*\?\s*(0(\.0+)?\s*:\s*1(\.0+)?|1(\.0+)?\s*:\s*0(\.0+)?)\s*\)$/.test(s)) out.push({ at: m.at, say: 'Grows from nothing. Start at 95 percent.', fix: `${s.replace(/\b0(\.0+)?(?=\s*[:)])/, '0.95')}, with .opacity` });
      }
      return out;
    },
    bad: [view('if on { Text("Hello").transition(.scale) }'), view('if on { Text("Hello").transition(.scale(scale: 0).combined(with: .opacity)) }'), view('Image(systemName: "checkmark").scaleEffect(on ? 1 : 0)')],
    good: [
      view('if on { Text("Hello").transition(.scale(scale: 0.95).combined(with: .opacity)) }'),
      view('if on { Text("Hello").transition(.asymmetric(insertion: .opacity, removal: .scale)) }'),
      view('Text("Hello").scaleEffect(on ? 1 : 0.95)'),
      view('Text("Hello").scaleEffect(on ? 1.1 : 1.0)'),
      view('Text("Hello").transition(.scale(scale: from))', 'let from: CGFloat'),
    ],
  },
  {
    id: 'press-scale',
    must: false,
    skill: 'ordinary-polish',
    find(doc) {
      const out = [];
      for (const v of doc.views) for (const m of mods(v, 'scaleEffect')) {
        const n = +(/^\.\s*scaleEffect\(\s*[\w.]*\bisPressed\b[^?:()]*\?\s*([\d.]+)\s*:\s*1(?:\.0+)?\s*[,)]/.exec(code(doc, m))?.[1] ?? NaN);
        if (n < 0.95) out.push({ at: m.at, say: `Shrinks to ${n} under the finger. 0.96 is enough.`, fix: '.scaleEffect(configuration.isPressed ? 0.96 : 1)' });
      }
      return out;
    },
    bad: ['0.8 : 1.0', '0.9 : 1'].map((n) => `struct A: ButtonStyle {\n  func makeBody(configuration: Configuration) -> some View {\n    configuration.label.scaleEffect(configuration.isPressed ? ${n})\n  }\n}`),
    good: [
      ...['0.96 : 1', 'small : 1', '1.05 : 1'].map((n) => `struct A: ButtonStyle {\n  func makeBody(configuration: Configuration) -> some View {\n    configuration.label.scaleEffect(configuration.isPressed ? ${n})\n  }\n}`),
      view('Text("Hello").scaleEffect(on ? 0.8 : 1)'),
    ],
  },
  {
    id: 'interactive-states',
    must: false,
    skill: 'ordinary-states',
    // On a phone there is no hover. Without this a finger gets no answer.
    find(doc) {
      const out = [];
      for (const t of doc.types) {
        if (t.kind !== 'struct' || !t.conforms.includes('ButtonStyle') || /plain|static|still|empty|none|no[A-Z]|un(high|press|styled)|without/i.test(t.name)) continue;
        const body = code(doc, t);
        // It may hand the configuration on to somebody who knows it. The new glass answers by itself.
        if (/\bisPressed\b|\.interactive\(|\bhoverEffect\b/.test(body) || /[(:,]\s*configuration\s*[,)]/.test(body) || !/\bconfiguration\s*\.\s*label\b/.test(body)) continue;
        out.push({ at: t.at, say: 'Looks the same while it is pressed.', fix: '.opacity(configuration.isPressed ? 0.7 : 1)' });
      }
      return out;
    },
    bad: [
      'struct Filled: ButtonStyle {\n  func makeBody(configuration: Configuration) -> some View {\n    configuration.label.padding().background(.blue)\n  }\n}',
      'private struct Round: ButtonStyle {\n  let size: CGFloat\n  func makeBody(configuration: Self.Configuration) -> some View {\n    configuration.label.frame(width: size, height: size).background(Circle().fill(.black))\n  }\n}',
    ],
    good: [
      'struct Filled: ButtonStyle {\n  func makeBody(configuration: Configuration) -> some View {\n    configuration.label.opacity(configuration.isPressed ? 0.7 : 1)\n  }\n}',
      'struct Filled: ButtonStyle {\n  func makeBody(configuration: Configuration) -> some View {\n    Inner(configuration: configuration)\n  }\n}',
      'struct NoFeedbackStyle: ButtonStyle {\n  func makeBody(configuration: Configuration) -> some View { configuration.label }\n}',
      'struct Glass: ButtonStyle {\n  func makeBody(configuration: Configuration) -> some View { configuration.label.glassEffect(.regular.interactive()) }\n}',
      'struct Filled: LabelStyle {\n  func makeBody(configuration: Configuration) -> some View { configuration.title }\n}',
    ],
  },
  {
    id: 'spring-physics',
    must: false,
    skill: 'ordinary-motion',
    find(doc) {
      const out = [];
      for (const c of doc.calls) {
        if (!/^(\.|Animation\.)(spring|interactiveSpring|interpolatingSpring)$|^Spring$/.test(c.name)) continue;
        const get = (k) => number(doc, arg(c, k)), stiff = get('stiffness'), bounce = get('bounce'), mass = arg(c, 'mass') ? get('mass') : 1;
        const damping = get('dampingFraction') ?? get('dampingRatio') ?? (bounce === undefined ? get('damping') / (2 * Math.sqrt(stiff * mass)) : 1 - bounce);
        // How far it runs past its goal the first time. Below 0.5 it comes back a second and a third time.
        if (damping > 0 && damping < 0.5 && !SHAKES.test(doc.code.slice(Math.max(0, c.at - 600), c.at).split(/\bfunc\b/).at(-1).split('{')[0])) out.push({ at: c.at, say: `Runs ${Math.round(100 * Math.exp((-Math.PI * damping) / Math.sqrt(1 - damping * damping)))} percent past its goal and swings on. Once is enough.`, fix: '.spring(duration: 0.4, bounce: 0.15)' });
      }
      return out;
    },
    bad: [view('Text("Hello").offset(y: y).animation(.spring(response: 0.5, dampingFraction: 0.3), value: y)'), 'func a() { withAnimation(.interpolatingSpring(mass: 1, stiffness: 300, damping: 10)) { on = true } }', 'let a = Animation.spring(duration: 0.4, bounce: 0.7)'],
    good: ['let a = Animation.spring(response: 0.4, dampingFraction: 0.8)', 'let a = Animation.spring(duration: 0.4, bounce: 0.2)', 'let a = Animation.interpolatingSpring(stiffness: 100, damping: 10)', 'func a(d: Double) { withAnimation(.spring(response: 0.4, dampingFraction: d)) { on = true } }', 'let a = Animation.spring()', 'func animatePinFailure() { withAnimation(.spring(response: 0.1, dampingFraction: 0.3)) { offset = 0 } }'],
  },
  {
    id: 'easing-curves',
    must: false,
    skill: 'ordinary-motion',
    find(doc) {
      const out = [];
      for (const m of doc.code.matchAll(/(?<=(^|[\s(:,?=])(Animation)?)\.easeIn\b(?:\(\s*duration:\s*([\w.]+)\s*\))?/g)) {
        const at = m.index, call = doc.calls.find((c) => c.at === at || (c.at < at && c.end >= at && c.name === 'Animation.easeIn')), n = m[3] === undefined ? 0.35 : call ? number(doc, arg(call, 'duration')) : +m[3];
        // A curve that is only named: case .easeIn:, or a reader that turns "ease-in" into it.
        if (/\bcase\b[^\n{}]*$|\bcase\b[^\n{}]*:\s*(return\s+)?(Animation)?$|[=!]=\s*$/.test(doc.code.slice(Math.max(0, at - 160), at))) continue;
        // Too short to notice, or on its way out.
        if (!(n >= 0.25) || /\b(removal|dismiss\w*|clos\w*|hid\w*|out)\b[^\n]*$/i.test(doc.code.slice(Math.max(0, at - 80), at))) continue;
        // Nobody waits for the picture that opens the app.
        if (/splash|confetti|burst|launch|intro/i.test(doc.path)) continue;
        // SwiftUI writes into the binding of a sheet only when it closes.
        if (doc.calls.concat(doc.views).some((b) => b.name === 'Binding' && b.at < at && b.end > at)) continue;
        out.push({ at, say: 'Starts slowly, so it feels late.', fix: `.easeOut${m[3] ? `(duration: ${m[3]})` : ''}` });
      }
      return out;
    },
    bad: ['func a() { withAnimation(.easeIn(duration: 0.3)) { on = true } }', view('Text("Hello").animation(.easeIn, value: on)')],
    good: [{ 'SplashView.swift': view('Text("Hello").animation(.easeIn, value: on)') }, 'func a() { withAnimation(.easeOut(duration: 0.3)) { on = true } }', view('Text("Hello").animation(.easeInOut, value: on)'), 'func a() { withAnimation(.easeIn(duration: 0.1)) { on = true } }', view('Text("A").sheet(isPresented: Binding(get: { on }, set: { new in withAnimation(new ? .easeIn(duration: 0.5) : .easeOut) { on = new } })) { Text("B") }'), 'let a = AnyTransition.asymmetric(insertion: .opacity, removal: .move(edge: .top).animation(.easeIn(duration: 0.2)))', 'enum Curve { case easeIn, easeOut }', 'func at(_ x: Double) -> Double { switch curve { case .easeIn: return x * x\n  default: return x } }', 'func curve(_ s: String) -> Animation {\n  switch s {\n  case "ease-in":\n    return .easeIn\n  default: return .easeOut\n  }\n}'],
  },
  {
    id: 'verb-first-buttons',
    must: false,
    skill: 'ordinary-copy',
    // "OK" under a plain message is fine. Here it decides something.
    find(doc) {
      const out = [], tell = (at, word) => out.push({ at, say: `"${word}" says nothing by itself. The button has to say what happens.`, fix: 'The verb of the question, as in "Delete project"' });
      const word = (v) => (v.args[0] && !v.args[0].label ? said(doc, v.args[0])[0] ?? '' : ''), asks = (v) => ['.alert', '.confirmationDialog', '.actionSheet'].includes(v.place);
      for (const v of doc.views) {
        if (v.is !== 'Button' || !asks(v)) continue;
        const w = word(v), box = v.parent?.modifiers.find((m) => m.at <= v.at && m.end >= v.at), others = doc.views.filter((o) => o !== v && o.is === 'Button' && o.place === v.place && o.parent === v.parent && (!box || (o.at >= box.at && o.at <= box.end)));
        if (/^yes[.!]?$/i.test(w) || (/^(ok|okay|sure)[.!]?$/i.test(w) && others.some((o) => /^(no|cancel)$/i.test(word(o)) || /cancel/.test(arg(o, 'role') ? code(doc, arg(o, 'role')) : '')))) tell(v.at, w);
      }
      for (const m of doc.text.matchAll(/\bprimaryButton:\s*\.(?:default|destructive)\(\s*Text\(\s*"(Yes|OK|Ok|Okay|Sure)"/g)) if (doc.code.startsWith('primaryButton', m.index)) tell(m.index, m[1]);
      return out;
    },
    bad: [
      view('Text("A").confirmationDialog("Delete this project?", isPresented: $on) {\n      Button("Yes", role: .destructive) { delete() }\n    }'),
      view('Text("A").alert("Clear everything?", isPresented: $on) {\n      Button("OK") { clear() }\n      Button("Cancel", role: .cancel) {}\n    }'),
      'let a = Alert(title: Text("Clear the cache?"), primaryButton: .default(Text("OK")) { clear() }, secondaryButton: .cancel())',
    ],
    good: [
      view('Text("A").confirmationDialog("Delete this project?", isPresented: $on) {\n      Button("Delete project", role: .destructive) { delete() }\n    }'),
      view('Text("A").alert("Saved", isPresented: $on) {\n      Button("OK") {}\n    }'),
      view('Text("A").alert("Delete it?", isPresented: $on) {\n      Button("Delete", role: .destructive) { remove() }\n      Button("Cancel", role: .cancel) {}\n    }.alert("The offer has ended", isPresented: $late) {\n      Button("OK") { price = nil }\n    }'),
      'let a = Alert(title: Text("Saved"), dismissButton: .default(Text("OK")))',
      view('Button("Yes") { answer = true }'),
    ],
  },
  {
    id: 'no-string-concatenation',
    must: false,
    skill: 'ordinary-copy',
    find(doc) {
      const out = [];
      for (const v of doc.views) {
        const a = v.args[0];
        if (!['Text', 'Button', 'Label', 'Toggle', 'Section'].includes(v.is) || !a || a.label || a.kind !== 'code') continue;
        if (pieced(doc, a)) out.push({ at: v.at, say: 'Words put together with +. Other languages need another order.', fix: `${v.is}("… \\(name)")` });
      }
      return out;
    },
    bad: [view('Text("Hello, " + name)', 'let name: String'), view('Text("You have " + String(count) + " new messages")', 'let count: Int'), view('Text("created".localized + " " + date)', 'let date: String')],
    good: [
      view('Text("Hello, \\(name)")', 'let name: String'),
      view('Text("Upgrade to Books+")'),
      view('Text("Hello, ") + Text(name).bold()', 'let name: String'),
      view('Text("A long line " + "on two lines")'),
      view('Text(count > 99 ? "99+" : String(count))', 'let count: Int'),
      view('Text(verbatim: "@" + name)', 'let name: String'),
      view('Text("#" + tag)', 'let tag: String'),
      view('Text(NSLocalizedString("alias", comment: "") + ":")'),
      view('Text("Version: " + version)', 'let version: String'),
      view('Text("Version " + version)', 'let version: String'),
      view('Text(state + "\\n\\n" + "Encryption " + "on")', 'let state: String'),
      view('Text("https://" + host)', 'let host: String'),
      view('Text("\\(Int(NSDecimalNumber(decimal: grams).intValue)) " + Unit.spoken("g"))', 'let grams: Decimal'),
    ],
  },
];
