// Turns a file into a Doc, and holds what a rule needs to ask it. Everything a rule imports comes from here and from
// tools.mjs (px, ms, colour, contrast, reach, over, hex, split, round).
//
// RULES FOR A RULE. Say only what is certain. Every question below has an answer for "nobody can tell": undefined.
// Take that as silence. Report the place where the value stands (`at`), or the element when nothing stands there.
//
//   find(doc, project)   runs once per file. Give back [{ at, say, fix }]
//   whole(project)       in place of find, runs once per project. Give back [{ doc, at, say, fix }]
//
// DOC
//   path, text, lines    `lines` for place(doc.lines, at) from tools.mjs → { line, column }
//   kind                 'jsx' (also .js and .ts) | 'css' (also .scss, .less) | 'html' (also .vue, .svelte) | 'swift'
//   code                 the text, same length: comments are blanks, what stands in strings and between tags is ·
//   app                  the facts of the package.json nearest to it, see APP
//   native, web          whom the file is for. native.mjs only gets files with native, web.mjs only those with web
//   comments, strings    [{ at, end }]. In a string without its quotes
//   imports              jsx: { Pressable: { from: 'react-native', name: 'Pressable', type: false, at } }
//   failed               it could not be read. Such a file reaches no rule
//
//   tags       (jsx, html) every element, in the order of the text
//     name       as it is written: 'View', 'Foo.Bar', 'motion.div', '' for <>
//     is         what it really is: 'div', or 'View', 'Pressable' … when it comes from react-native, gesture-handler or
//                reanimated, also under another name or animated. undefined: a component whose inside nobody here knows
//     from       the package or file it is imported from
//     icon       true when it comes from a set of icons
//     at, openEnd, end   where <Tag begins, where its first > ends, where all of it ends
//     props      { size: { at, end, kind, value, from, to } }. at: its name. from, to: its value without quotes and {}
//                kind 'string' | 'number' | 'true' | 'code' (value: the source). In Vue and Svelte as written: '@click', 'on:click'
//     spread     {...something} stands in it. What comes before that may be replaced: use prop() and lacks()
//     children   tags, { kind: 'text', at, value } and { kind: 'code', at, value, tags }
//     parent     the element around it. Also for one in a prop (`prop`: its name), behind a condition (`maybe`) or in a .map (`many`)
//   calls      (jsx) { name: 'Animated.timing', at, end, args: [{ from, to }], tag, parent: the call around it }
//              read an argument with look() or certain(). '.then' when what stands before it has no name
//   styles     (jsx, html) every object with styles: StyleSheet.create, style={{…}}, a const typed as one, style="…"
//              what style() gives, plus { name: 's.row', at, tag, from: 'sheet' | 'inline' | 'const' }
//   classes    (jsx, html, css with @apply) every Tailwind class in className, cn(), cva() …, whether it always applies or not
//              { raw, name, at, variants, important, set, known, tag, list: its neighbours in the same string }
//   rules      (css, <style>, styled`…`) { selector, own, inside: ['@media …'], decls, open, at, end, parent }
//              selector: with the ones around it and & filled in. decls: [{ prop, value, at, valueAt, important, sure }]
//   views      (swift) every chain: Name(args) { … } label: { … } .modifier(args) { … }
//     name       'Button', 'Font.system', 'Color.red', 'content', '#Preview'
//     is         the same name when it is SwiftUI's own, otherwise undefined
//     args       [{ label, at, end, kind: 'string' | 'number' | 'bool' | 'code' | 'closure', value, sure, chain }]
//     closures   [{ label, at, end, from, to }]: the first one has the label ''
//     modifiers  [{ name, at, end, args, closures, maybe: it stands in an #if }]
//     strange    names of modifiers that are not SwiftUI's own. They may do anything
//     parent     the view around it, `place` where in it: '' (its content), 'label', 'header' …, '.overlay' for a modifier
//     maybe      it stands behind an if or in a switch
//     children   the views in it
//   calls      (swift) also '.easeIn' and 'withAnimation': { name, at, end, args, closures, view, parent }
//   types      (swift) { kind: 'struct', name, conforms, at, end }
//
// APP       { dir, name, deps, native, expo, next, react, tailwind: false | true (some version) | 3 | 4, rem, turns: true (an iPhone may be held sideways) | 'only' (it has to) | false | undefined }
// PROJECT   { root, docs, apps, doc(path) }. docs holds every file, read only when somebody asks
//
// QUESTIONS (x: a prop, an argument, or a part of a value)
//   style(doc, tag)            all styles of an element in one: style={…} in every form, className, style="…"
//   style(doc, rule)           the same for a CSS rule
//     .get('width')              { value, at } when it is certain and only one. Lengths are numbers in px, times in ms
//     .all('width')              every value it can have (value undefined: sometimes not set). [] never set. undefined: nobody can tell
//     .has('width')              true, false, or undefined when nobody can tell
//     .edge('padding', 'top')    { value, at } from paddingTop, paddingVertical or padding
//     .on('width')               what classes with a variant set: [{ variants: ['hover'], value, at }]
//     .open                      something in it cannot be seen
//   classes(doc, tag)          { sure: [class], maybe: [[class]], open }
//   prop(tag, 'size')          the prop, when no {...spread} after it can replace it
//   lacks(tag, 'a', 'b')       true when it certainly has none of them
//   certain(doc, x)            the number, string, true, false or null behind it, also through a const of this file.
//                              undefined when it is not certain
//   look(doc, x)               the same, but as a tree: { kind: 'string' | 'number' | 'bool' | 'nothing' | 'object' | 'list' | 'either' |
//                              'maybe' | 'call' | 'function' | 'template' | 'tag' | 'name' | 'code', at, end, … }, see below
//   words(doc, it)             { text, sure }: what one can read in a tag or a view. sure: false when more may come
//   up(it, 'Modal', …)         the nearest parent with one of these names (as `is` or `name`), or for which a function says yes
//   inside(it, 'Text', …)      every element or view in it, however deep. Without names all of them
//   pieced(doc, x)             true when it is a sentence put together with + around something that changes
//   mods(view, 'frame', …)     its modifiers of these names, from the inside to the outside. Without names all of them
//   arg(call, 'width')         an argument of a swift view, call or modifier by its label. arg(call, 0) by its number
import { css, inline, HOLE } from './read-css.mjs';
import { html } from './read-html.mjs';
import { script } from './read-js.mjs';
import { swift } from './read-swift.mjs';
import { tw } from './tailwind.mjs';
import { colour, lines, ms, px, split } from './tools.mjs';

export const KINDS = { __proto__: null, tsx: 'jsx', jsx: 'jsx', js: 'jsx', ts: 'jsx', mjs: 'jsx', mts: 'jsx', cjs: 'jsx', css: 'css', scss: 'css', less: 'css', pcss: 'css', html: 'html', htm: 'html', vue: 'html', svelte: 'html', swift: 'swift' };
const NATIVE = /^(react-native|react-native-gesture-handler|react-native-reanimated|react-native-web)$/;
const ICONS = /(^|[/-])(icons?|lucide|heroicons|phosphor|feather|tabler|ionicons|hugeicons|iconoir|fontawesome|vector-icons|symbols)([/-]|$)/i;
const MOTION = /^(motion|framer-motion|@react-spring\/web|react-spring)(\/|$)/;
const JOINS_CLASSES = /^(cn|cx|clsx|classnames|classNames|twMerge|twJoin|tw|cva|tv)$/;
const SWIFTUI = new Set(('AnyView AsyncImage Button ButtonStyle Canvas Capsule Circle Color ColorPicker ContentUnavailableView ControlGroup DatePicker DisclosureGroup Divider EditButton Ellipse EllipticalGradient EmptyView '
  + 'ForEach Form GeometryReader Gauge Grid GridRow Group GroupBox HSplitView HStack Image Label LabeledContent LazyHGrid LazyHStack LazyVGrid LazyVStack LinearGradient Link List Map Menu MeshGradient '
  + 'MultiDatePicker NavigationLink NavigationSplitView NavigationStack NavigationView OutlineGroup Path PasteButton PhotosPicker Picker ProgressView RadialGradient Rectangle RenameButton RoundedRectangle ScrollView '
  + 'ScrollViewReader Section SecureField ShareLink Slider Spacer Stepper Tab TabSection TabView Table Text TextEditor TextField TimelineView Toggle ToolbarItem ToolbarItemGroup UnevenRoundedRectangle VStack VideoPlayer ViewThatFits WebView ZStack').split(' '));
const MODIFIERS = new Set(('accentColor accessibility accessibilityAction accessibilityActions accessibilityActivationPoint accessibilityAddTraits accessibilityAdjustableAction accessibilityChartDescriptor accessibilityChildren accessibilityCustomContent accessibilityDirectTouch accessibilityElement accessibilityFocused accessibilityHeading accessibilityHidden accessibilityHint accessibilityIdentifier '
  + 'accessibilityIgnoresInvertColors accessibilityInputLabels accessibilityLabel accessibilityLabeledPair accessibilityLargeContentViewer accessibilityLinkedGroup accessibilityRemoveTraits accessibilityRepresentation accessibilityRespondsToUserInteraction accessibilityRotor accessibilityScrollAction accessibilityShowsLargeContentViewer accessibilitySortPriority accessibilityValue accessibilityZoomAction '
  + 'alert alignmentGuide allowsHitTesting allowsTightening animation aspectRatio autocorrectionDisabled autocapitalization background backgroundStyle badge baselineOffset blendMode blur bold border brightness buttonBorderShape buttonRepeatBehavior buttonSizing buttonStyle clipShape clipped colorInvert colorMultiply colorScheme compositingGroup confirmationDialog containerBackground containerRelativeFrame containerShape contentMargins contentShape contentTransition '
  + 'contextMenu contrast controlGroupStyle controlSize coordinateSpace cornerRadius datePickerStyle defaultFocus defaultScrollAnchor deleteDisabled destination dialogIcon digitalCrownRotation disableAutocorrection disabled disclosureGroupStyle draggable drawingGroup dropDestination dynamicTypeSize edgesIgnoringSafeArea environment environmentObject equatable fileExporter fileImporter fill fixedSize flipsForRightToLeftLayoutDirection focusEffectDisabled focusScope focusable focused focusedSceneValue focusedValue '
  + 'font fontDesign fontWeight fontWidth foregroundColor foregroundStyle formStyle frame fullScreenCover gaugeStyle geometryGroup gesture glassEffect glassEffectID glassEffectTransition grayscale gridCellAnchor gridCellColumns gridCellUnsizedAxes gridColumnAlignment groupBoxStyle handlesExternalEvents headerProminence help hidden highPriorityGesture hoverEffect hueRotation id ignoresSafeArea imageScale inspector inspectorColumnWidth interactiveDismissDisabled interpolation italic itemProvider '
  + 'kerning keyboardShortcut keyboardType keyframeAnimator labelStyle labelsHidden labelsVisibility layoutPriority lineLimit lineSpacing listItemTint listRowBackground listRowInsets listRowSeparator listRowSeparatorTint listRowSpacing listSectionSeparator listSectionSpacing listStyle mask matchedGeometryEffect matchedTransitionSource menuIndicator menuOrder menuStyle minimumScaleFactor modifier monospaced monospacedDigit multilineTextAlignment navigationBarBackButtonHidden navigationBarHidden navigationBarItems '
  + 'navigationBarTitle navigationBarTitleDisplayMode navigationDestination navigationSplitViewColumnWidth navigationSplitViewStyle navigationSubtitle navigationTitle navigationTransition navigationViewStyle offset onAppear onChange onContinueUserActivity onContinuousHover onDelete onDisappear onDrag onDrop onGeometryChange onHover onInsert onKeyPress onLongPressGesture onMove onOpenURL onPreferenceChange onReceive onScrollGeometryChange onScrollPhaseChange onScrollTargetVisibilityChange onScrollVisibilityChange onSubmit onTapGesture opacity overlay overlayPreferenceValue '
  + 'padding persistentSystemOverlays phaseAnimator photosPicker pickerStyle popover position preference preferredColorScheme presentationBackground presentationBackgroundInteraction presentationCompactAdaptation presentationContentInteraction presentationCornerRadius presentationDetents presentationDragIndicator presentationSizing previewDevice previewDisplayName previewLayout privacySensitive progressViewStyle projectionEffect redacted refreshable renderingMode replaceDisabled resizable rotation3DEffect rotationEffect '
  + 'safeAreaBar safeAreaInset safeAreaPadding saturation scaleEffect scaledToFill scaledToFit scenePadding scrollBounceBehavior scrollClipDisabled scrollContentBackground scrollDisabled scrollDismissesKeyboard scrollEdgeEffectStyle scrollIndicators scrollIndicatorsFlash scrollPosition scrollTarget scrollTargetBehavior scrollTargetLayout scrollTransition searchable searchCompletion searchFocused searchPresentationToolbarBehavior searchScopes searchSuggestions sectionActions selectionDisabled sensoryFeedback shadow sheet simultaneousGesture sliderThumbVisibility '
  + 'speechAdjustedPitch speechAnnouncementsQueued speechSpellsOutCharacters spring statusBarHidden strikethrough stroke strokeBorder submitLabel submitScope swipeActions symbolEffect symbolEffectsRemoved symbolRenderingMode symbolVariant tabBarMinimizeBehavior tabItem tabViewStyle tableStyle tag task template textCase textContentType textEditorStyle textFieldStyle textInputAutocapitalization textRenderer textScale textSelection tint toggleStyle toolbar toolbarBackground toolbarBackgroundVisibility toolbarColorScheme toolbarTitleDisplayMode toolbarTitleMenu toolbarVisibility tracking transaction transformEffect transition trim truncationMode '
  + 'typesettingLanguage typeSelectEquivalent underline unredacted userActivity visualEffect writingToolsBehavior zIndex red blue primary secondary gradient inset rotation scale size').split(' '));

const LISTS = ['tags', 'calls', 'strings', 'comments', 'texts', 'tagged', 'rules', 'views', 'types', 'raw'];
export class Doc {
  #got; #code; #styles; #classes; #lines;
  constructor(path, text, app = APP) {
    this.path = path; this.text = text; this.app = app;
    this.ext = path.slice(path.lastIndexOf('.') + 1).toLowerCase();
    this.kind = KINDS[this.ext];
    this.failed = false;
    if (this.kind === 'html' && !app.tailwind && /cdn\.tailwindcss\.com|@tailwindcss\/browser/.test(text)) this.app = { ...app, tailwind: text.includes('cdn.tailwindcss.com') ? 3 : 4 };
  }
  get lines() { return (this.#lines ??= lines(this.text)); }
  /** Everything that was read, at the first question. */
  get got() {
    if (this.#got) return this.#got;
    const { text, kind, ext } = this;
    const fresh = () => ({ ...Object.fromEntries(LISTS.map((l) => [l, []])), pairs: new Map(), bound: new Map(), consts: new Map(), imports: Object.create(null), slashes: ext === 'scss' || ext === 'less' });
    let out = this.#got = fresh();
    try {
      if (kind === 'jsx') {
        script(text, 0, text.length, !/^[mc]?ts$/.test(ext), out);
        for (const t of out.tagged) if (/^(styled|css|keyframes|createGlobalStyle|injectGlobal)\b/.test(t.name)) css(text, t.at + 1, t.end - 1, out, root(t, out));
      } else if (kind === 'css') css(text, 0, text.length, out);
      else if (kind === 'html') html(text, ext === 'vue' || ext === 'svelte' ? ext : 'html', out);
      else if (kind === 'swift') swift(text, out);
      this.#name(out);
    } catch (error) { out = this.#got = fresh(); this.failed = error; }
    return out;
  }
  /** Forgets what was read. The next question reads again. */
  drop() { this.#got = this.#code = this.#styles = this.#classes = this.#lines = undefined; }

  #name(out) {
    for (const t of out.tags) {
      if (this.kind === 'html') { if (!/[-A-Z.:]/.test(t.name) || (this.ext !== 'svelte' && this.ext !== 'vue')) t.is = t.name.toLowerCase(); continue; }
      const [head, ...rest] = t.name.split('.'), from = out.imports[head]?.from;
      if (from) t.from = from;
      if (from && ICONS.test(from)) t.icon = true;
      t.is = this.#really(out, t.name, 0) ?? (rest.length === 1 && MOTION.test(from ?? '') && /^[a-z]/.test(rest[0]) ? rest[0] : !rest.length && /^[a-z]/.test(head) ? head : undefined);
      if (t.is === undefined) delete t.is;
    }
    if (this.kind === 'swift') {
      const mine = new Set(out.types.map((t) => t.name));
      for (const v of out.views) { if (SWIFTUI.has(v.name) && !mine.has(v.name)) v.is = v.name; v.strange = v.modifiers.map((m) => m.name).filter((n) => !MODIFIERS.has(n)); }
    }
  }
  /** 'Row' → 'Pressable' for `const Row = Animated.createAnimatedComponent(Pressable)`. */
  #really(out, name, deep) {
    const [head, part, more] = name.split('.'), it = out.imports[head];
    if (it) { if (!NATIVE.test(it.from)) return undefined; if (more) return it.name === '*' && part === 'Animated' ? more : undefined; return part ? (it.name === '*' || it.name === 'default' || it.name === 'Animated' ? part : undefined) : it.name === 'default' || it.name === '*' ? undefined : it.name; }
    const c = !part && deep < 4 && out.bound.get(head) === 1 && out.consts.get(head);
    const made = c && /^\s*(?:\w+\.)*createAnimatedComponent\(\s*([\w.]+)\s*\)\s*$/.exec(this.text.slice(c.at, c.end));
    return made ? this.#really(out, made[1], deep + 1) : undefined;
  }

  get code() {
    if (this.#code !== undefined) return this.#code;
    const { comments, strings, texts } = this.got, all = [...comments.map((c) => [c.at, c.end, ' ']), ...strings.concat(texts).map((c) => [c.at, c.end, '·'])].sort((a, b) => a[0] - b[0]), out = [];
    let i = 0;
    for (const [a, b, mark] of all) if (a >= i && b > a) { out.push(this.text.slice(i, a), this.text.slice(a, b).replace(/[^\n]/g, mark)); i = b; }
    return (this.#code = out.join('') + this.text.slice(i));
  }
  get native() {
    if (this.kind !== 'jsx' || /\.web\.\w+$/.test(this.path)) return false;
    return Object.values(this.imports).some((i) => /^(@?react-native|@?expo)([-/]|$)/.test(i.from) && i.from !== 'react-native-web') || (!!this.app.native && !this.#dom());
  }
  get web() { return this.kind === 'css' || this.kind === 'html' || (this.kind === 'jsx' && (!this.native || this.#dom())); }
  #dom() { return this.tags.some((t) => /^[a-z]/.test(t.is ?? '')); }

  get styles() { return (this.#styles ??= this.kind === 'jsx' || this.kind === 'html' ? gather(this) : []); }
  get classes() { return (this.#classes ??= allClasses(this)); }
}
for (const k of ['tags', 'calls', 'strings', 'comments', 'texts', 'rules', 'views', 'types', 'imports', 'tagged', 'raw']) Object.defineProperty(Doc.prototype, k, { get() { return this.got[k]; } });

/** The rule around everything in styled.a`…`. keyframes`…` holds rules, no declarations of its own. */
function root(t, out) {
  if (/^(keyframes|createGlobalStyle|injectGlobal)/.test(t.name)) return undefined;
  const rule = { at: t.at, end: t.end, own: '&', selector: '&', inside: [], decls: [], open: false, made: t.name };
  out.rules.push(rule);
  return rule;
}

// ---- Values. A tree over a piece of JavaScript, made only for what a rule looks at.
//   string    value, from: where its first letter stands
//   number, bool, nothing (null, undefined, void)
//   object    entries: [{ key, at, value: a tree }] in their order, with { spread: a tree } among them
//   list      items: [tree], a spread among them has spread: true
//   either    of: [tree, …]: one of them, from ?: or ||, ?? and Platform.select
//   maybe     value: a tree that counts only sometimes, from &&
//   call      name, args: [tree]
//   function  body: a tree of what it gives back, or undefined
//   template  parts: [tree], also for 'a' + b
//   tag       tag
//   name      value: 'props.size', when it cannot be followed
//   code      anything else
const tree = (kind, at, end, more) => ({ kind, at, end, ...more });
const OPERATORS = /=>|\?\?|\?\.|\|\||&&|[=!]==?|[<>]=?|\*\*|[-+*/%?:=,|&^]/y;

function parse(doc, from, to) {
  const { code, text } = doc, { pairs } = doc.got;
  while (from < to && /\s/.test(code[from])) from++;
  while (to > from && /[\s;]/.test(code[to - 1])) to--;
  if (from >= to) return tree('nothing', from, to, { value: undefined });
  const ops = [], spaces = [];
  let i = from, single = true;
  const tags = (doc.got.byPlace ??= new Map(doc.tags.map((t) => [t.at, t])));
  for (let first = true; i < to; first = false) {
    const c = code[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '(' || c === '[' || c === '{' || c === '"' || c === "'" || c === '`') { const e = pairs.get(i); if (e === undefined || e >= to) return tree('code', from, to); i = e + 1; continue; }
    if (c === '<' && tags.has(i)) { i = tags.get(i).end; continue; }
    if (/[\w$\u0080-\uffff]/.test(c) && c !== '·') {
      const m = /[\w$\u0080-\uffff]+(?:\.\d+)?/y; m.lastIndex = i;
      const w = m.exec(code)[0];
      if (code[i - 1] !== '.' && !first && (w === 'as' || w === 'satisfies')) { to = i; while (to > from && /\s/.test(code[to - 1])) to--; break; }
      if (/^(in|instanceof)$/.test(w)) spaces.push(i);
      i += w.length;
      continue;
    }
    OPERATORS.lastIndex = i;
    const op = OPERATORS.exec(code)?.[0];
    if (op && op !== '?.') { if (!(first && op === '-')) ops.push({ op, at: i }); i += op.length; } else i += op ? op.length : 1;
  }
  if (spaces.length) return tree('code', from, to);
  const cutAt = (o) => [parse(doc, from, o.at), parse(doc, o.at + o.op.length, to)];
  if (ops.length) {
    single = false;
    const arrow = ops.find((o) => o.op === '=>'), ask = ops.find((o) => o.op === '?');
    if (arrow && (!ask || arrow.at < ask.at)) return tree('function', from, to, { get body() { return giveBack(doc, arrow.at + 2, to); } });
    if (ask) {
      let deep = 0;
      for (const o of ops) if (o.at > ask.at) { if (o.op === '?') deep++; else if (o.op === ':' && !deep--) return tree('either', from, to, { of: [parse(doc, ask.at + 1, o.at), parse(doc, o.at + 1, to)], when: text.slice(from, ask.at).trim() }); }
      return tree('code', from, to);
    }
    const or = ops.find((o) => o.op === '||' || o.op === '??');
    if (or) return tree('either', from, to, { of: cutAt(or) });
    const and = ops.findLast?.((o) => o.op === '&&') ?? ops.filter((o) => o.op === '&&').at(-1);
    if (and) return tree('maybe', from, to, { value: parse(doc, and.at + 2, to), when: text.slice(from, and.at).trim() });
    if (ops.some((o) => !/^[-+*/%]$/.test(o.op))) return tree('code', from, to);
    // The last + or - first, so that 8 - 2 - 1 is 5. One right behind another operator is a sign.
    const real = ops.filter((o, n) => !(n && ops[n - 1].at + 1 >= o.at - (/^\s*$/.test(code.slice(ops[n - 1].at + 1, o.at)) ? o.at : 0)));
    const o = real.filter((x) => x.op === '+' || x.op === '-').at(-1) ?? real.at(-1);
    if (!o || o.at === from) return tree('code', from, to);
    const [left, right] = cutAt(o);
    return tree('math', from, to, { op: o.op, left, right });
  }
  const c = code[from], end = pairs.get(from);
  if (end === to - 1) {
    if (c === '(') return parse(doc, from + 1, end);
    if (c === '"' || c === "'") return tree('string', from, to, { value: unescape(text.slice(from + 1, end)), from: from + 1 });
    if (c === '`') {
      const parts = [];
      let s = from + 1;
      for (let k = s; k <= end; k++) {
        const hole = k < end && text[k] === '$' && text[k + 1] === '{' && text[k - 1] !== '\\' ? pairs.get(k + 1) : undefined;
        if (k < end && hole === undefined) continue;
        if (k > s || k === end) parts.push(tree('string', s, k, { value: unescape(text.slice(s, k)), from: s }));
        if (hole !== undefined) { parts.push(parse(doc, k + 2, hole)); k = hole; s = hole + 1; }
      }
      return parts.length === 1 ? { ...parts[0], at: from, end: to } : tree('template', from, to, { parts });
    }
    if (c === '[') return tree('list', from, to, { items: pieces(doc, from + 1, end).map(([a, b]) => (text.startsWith('...', a) ? { ...parse(doc, a + 3, b), spread: true } : parse(doc, a, b))) });
    if (c === '{') return tree('object', from, to, { entries: pieces(doc, from + 1, end).map(([a, b]) => entry(doc, a, b)) });
  }
  if (c === '<' && tags.get(from)?.end === to) return tree('tag', from, to, { tag: tags.get(from) });
  const src = code.slice(from, to);
  if (/^-?(?:\d[\d_]*\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(src)) return tree('number', from, to, { value: +src.replace(/_/g, '') });
  if (src === 'true' || src === 'false') return tree('bool', from, to, { value: src === 'true' });
  if (src === 'null' || src === 'undefined') return tree('nothing', from, to, { value: src === 'null' ? null : undefined });
  if (/^[A-Za-z_$][\w$]*!?(?:\??\.[\w$]+!?)*$/.test(src)) return tree('name', from, to, { value: src.replace(/[?!]/g, '') });
  const call = /^(?:new\s+)?([\w$]+(?:\??\.[\w$]+)*)\s*(?:<[^()]*>\s*)?\(/.exec(src);
  if (call) { const o = from + call[0].length - 1; if (pairs.get(o) === to - 1) return tree('call', from, to, { name: call[1].replace(/\?/g, ''), args: pieces(doc, o + 1, to - 1).map(([a, b]) => parse(doc, a, b)) }); }
  if (/^(?:async\s+)?function\b/.test(src)) return tree('function', from, to, { body: undefined });
  return tree('code', from, to);
}
/** The parts between commas, without empty ones. */
function pieces(doc, from, to) {
  const { code } = doc, { pairs } = doc.got, out = [], tags = doc.got.byPlace;
  let s = from;
  const push = (e) => { let a = s; while (a < e && /\s/.test(code[a])) a++; if (a < e) out.push([a, e]); s = e + 1; };
  for (let i = from; i < to; i++) {
    const c = code[i];
    if (c === ',') push(i);
    else if (c === '<' && tags?.has(i)) i = tags.get(i).end - 1;
    else if ('([{"\'`'.includes(c)) i = pairs.get(i) ?? i;
  }
  push(to);
  return out;
}
function entry(doc, a, b) {
  const { code, text } = doc;
  if (code.startsWith('...', a)) return { spread: parse(doc, a + 3, b), at: a };
  const m = /(?:([A-Za-z_$][\w$-]*|\d+)|(["'])[·\n]*\2)\s*(:?)/y; m.lastIndex = a;
  const k = m.exec(code);
  if (!k) return { key: undefined, at: a, value: tree('code', a, b) }; // [computed]: …
  const key = k[1] ?? text.slice(a + 1, code.indexOf(k[2], a + 1));
  if (k[3]) return { key, at: a, value: parse(doc, m.lastIndex, b) };
  return { key, at: a, value: code.slice(m.lastIndex, b).trim() ? tree('function', a, b, { body: undefined }) : parse(doc, a, b) };
}
/** What a function gives back, when there is only one way out of it. */
function giveBack(doc, from, to) {
  const { code } = doc;
  while (from < to && /\s/.test(code[from])) from++;
  if (code[from] !== '{') return parse(doc, from, to);
  const end = doc.got.pairs.get(from) ?? to, block = code.slice(from + 1, end), all = [...block.matchAll(/\breturn\b/g)];
  if (all.length !== 1 || /\b(if|for|while|switch|try)\b/.test(block.slice(0, all[0].index))) return undefined;
  return parse(doc, from + 1 + all[0].index + 6, end);
}
const unescape = (s) => (s.includes('\\') ? s.replace(/\\(?:u\{([\da-f]+)\}|u([\da-f]{4})|x([\da-f]{2})|([\s\S]))/gi, (_, a, b, c, d) => (d !== undefined ? { n: '\n', t: '\t', r: '\r', '\n': '' }[d] ?? d : String.fromCodePoint(Math.min(0x10ffff, parseInt(a ?? b ?? c, 16))))) : s);

/** The tree behind a prop, an argument or another tree, with the names of this file followed. */
export function look(doc, x, deep = 0) {
  if (!x) return undefined;
  if (doc.kind === 'swift') return x;
  let v = x;
  // A tree has its parts. A prop and an argument only have a from and a to.
  if (!('end' in x) || 'tags' in x) {
    if (x.kind === 'string') v = tree('string', x.from, x.to, { value: x.value, from: x.from });
    else if (x.kind === 'true') v = tree('bool', x.at, x.end, { value: true });
    else v = parse(doc, x.from, x.to);
  }
  if (deep > 12) return v;
  if (v.kind === 'name') return follow(doc, v, deep) ?? v;
  if (v.kind === 'math') {
    const l = look(doc, v.left, deep + 1), r = look(doc, v.right, deep + 1);
    if (l.kind === 'number' && r.kind === 'number') { const n = { '+': l.value + r.value, '-': l.value - r.value, '*': l.value * r.value, '/': l.value / r.value, '%': l.value % r.value }[v.op]; return Number.isFinite(n) ? tree('number', v.at, v.end, { value: n }) : tree('code', v.at, v.end); }
    const word = (t) => t.kind === 'string' || t.kind === 'template';
    if (v.op === '+' && (word(l) || word(r))) return tree('template', v.at, v.end, { parts: [l, r].flatMap((t) => (t.kind === 'template' ? t.parts : [t])) });
    return tree('code', v.at, v.end);
  }
  if (v.kind === 'call') {
    const m = /^Math\.(max|min|round|floor|ceil|abs)$/.exec(v.name);
    if (m) { const n = v.args.map((a) => look(doc, a, deep + 1)); if (n.length && n.every((a) => a.kind === 'number')) return tree('number', v.at, v.end, { value: Math[m[1]](...n.map((a) => a.value)) }); }
    if (v.name === 'Platform.select' && v.args.length === 1) { const o = look(doc, v.args[0], deep + 1); if (o.kind === 'object' && o.entries.every((e) => e.key)) return tree('either', v.at, v.end, { of: [...o.entries.map((e) => e.value), ...(o.entries.some((e) => e.key === 'default') ? [] : [tree('nothing', v.at, v.at, { value: undefined })])] }); }
  }
  return v;
}
/** `s.row` → the object in `const s = StyleSheet.create({ row: … })`. Only a const that has its name for itself. */
function follow(doc, v, deep) {
  const [head, ...rest] = v.value.split('.'), { consts, bound } = doc.got, c = consts.get(head);
  if (!c?.fixed || bound.get(head) !== 1 || deep > 8) return undefined;
  let t = look(doc, parse(doc, c.at, c.end), deep + 1);
  if (t.kind === 'call' && /(^|\.)(create|freeze)$/.test(t.name) && t.args.length === 1) t = look(doc, t.args[0], deep + 1);
  if (rest.length && (t.kind === 'call' || t.kind === 'function')) t = sheet(doc, t, deep) ?? t;
  for (const key of rest) {
    if (t.kind !== 'object') return undefined;
    const n = t.entries.findLastIndex?.((e) => e.key === key) ?? t.entries.map((e) => e.key).lastIndexOf(key);
    // A spread or a [computed] key behind it may replace it.
    if (n < 0 || t.entries.slice(n + 1).some((e) => !e.key)) return undefined;
    t = look(doc, t.entries[n].value, deep + 1);
  }
  return t.kind === 'code' ? undefined : t;
}
/** The sheet behind `useStyles()`, `getStyles(theme)`, `makeStyles((theme) => ({ … }))` and `useMemo(() => …)`. Only when every part of it is an object. */
function sheet(doc, t, deep) {
  const { consts, bound, pairs } = doc.got;
  for (let n = 0; t && n < 8; n++) {
    if (t.kind === 'object') return t.entries.length && t.entries.every((e) => e.key && e.value.kind === 'object') ? t : undefined;
    if (t.kind === 'function') { t = t.body && look(doc, t.body, deep + 1); continue; }
    if (t.kind !== 'call') return undefined;
    const first = t.args[0], c = consts.get(t.name);
    if (/(^|\.)(create|freeze)$/.test(t.name) || ((t.name === 'useMemo' || /style/i.test(t.name)) && first?.kind === 'function')) t = first && look(doc, first, deep + 1);
    else if (c) t = c.fixed && bound.get(t.name) === 1 ? look(doc, parse(doc, c.at, c.end), deep + 1) : undefined;
    else {
      const m = /^\w+$/.test(t.name) ? [...doc.code.matchAll(new RegExp(`\\bfunction\\s+${t.name}\\s*\\(`, 'g'))] : [], end = m.length === 1 ? pairs.get(m[0].index + m[0][0].length - 1) : undefined, open = end && /^\s*(?::[\s\w.<>[\]|]+)?\{/.exec(doc.code.slice(end + 1, end + 200));
      t = open ? giveBack(doc, end + open[0].length, doc.code.length) : undefined;
      if (t) t = look(doc, t, deep + 1);
    }
  }
  return undefined;
}
/** The number, string, true, false or null behind it. undefined when it is not certain. */
export function certain(doc, x) {
  if (doc.kind === 'swift') {
    if (!x) return undefined;
    if (x.sure) return x.value;
    const c = x.kind === 'code' && /^(?:self\.)?\w+$/.test(x.value) ? doc.got.consts.get(x.value.replace('self.', '')) : undefined;
    return c?.fixed && doc.got.bound.get(x.value.replace('self.', '')) === 1 ? c.value : undefined;
  }
  const v = look(doc, x);
  return v && (v.kind === 'string' || v.kind === 'number' || v.kind === 'bool' || (v.kind === 'nothing' && v.value === null)) ? v.value : undefined;
}

// ---- Styles
const LOGICAL = { paddingInline: 'paddingHorizontal', paddingBlock: 'paddingVertical', paddingInlineStart: 'paddingStart', paddingInlineEnd: 'paddingEnd', paddingBlockStart: 'paddingTop', paddingBlockEnd: 'paddingBottom', marginInline: 'marginHorizontal', marginBlock: 'marginVertical', marginInlineStart: 'marginStart', marginInlineEnd: 'marginEnd', marginBlockStart: 'marginTop', marginBlockEnd: 'marginBottom', inlineSize: 'width', blockSize: 'height', minInlineSize: 'minWidth', minBlockSize: 'minHeight', maxInlineSize: 'maxWidth', maxBlockSize: 'maxHeight' };
const camel = (p) => (p.startsWith('--') ? p : p.replace(/^-(?=(?:webkit|moz|ms)-)/, '').replace(/-(\w)/g, (_, c) => c.toUpperCase()));
class Look {
  constructor(from) { this.map = new Map(from?.map); this.open = from?.open ?? false; this.variants = from?.variants ?? []; }
  get(key) { const l = this.all(key); return l?.length === 1 && l[0].value !== undefined ? l[0] : undefined; }
  all(key) {
    const e = this.map.get(key);
    if (!e) return this.open ? undefined : [];
    if (!e.sure || e.values.some((v) => v.value === null)) return undefined;
    return e.values.filter((v, i, l) => l.findIndex((w) => w.value === v.value) === i);
  }
  has(key) { const e = this.map.get(key); return e?.values.every((v) => v.value !== undefined) ? true : e || this.open ? undefined : false; }
  edge(what, side) {
    const Side = side[0].toUpperCase() + side.slice(1), keys = [what + Side, ...(side === 'left' || side === 'right' ? [`${what}Start`, `${what}End`] : []), what + (side === 'top' || side === 'bottom' ? 'Vertical' : 'Horizontal'), what];
    for (const k of keys) { const h = this.has(k); if (h === false) continue; return h && !/(Start|End)$/.test(k) ? this.get(k) : undefined; }
    return undefined;
  }
  on(key) { return this.variants.filter((v) => key in v.set).map((v) => ({ variants: v.variants, value: v.set[key], at: v.at })); }
  keys() { return [...this.map.keys()]; }
  // From here on only for this file.
  put(key, values) { this.map.set(LOGICAL[key] ?? key, { values, sure: true }); }
  /** Something nobody can see comes on top: what was set before may be something else now. */
  hide() { this.open = true; for (const [k, e] of this.map) this.map.set(k, { ...e, sure: false }); }
  /** One of several ways. What they do not agree on has several values. */
  either(ways) {
    const all = ways.map((w) => { const l = new Look(this); w(l); return l; }), keys = new Set(all.flatMap((l) => l.keys())), map = new Map();
    for (const k of keys) { const e = all.map((l) => l.map.get(k) ?? { values: [{ value: undefined }], sure: !l.open }); map.set(k, { values: e.flatMap((x) => x.values).filter((v, i, l) => l.indexOf(v) === i), sure: e.every((x) => x.sure) }); }
    this.map = map; this.open = all.some((l) => l.open);
  }
}
/** '24px' and '1.5rem' become 24, '.2s' becomes 200. line-height stays: 1.5 is not 1.5px. */
function plain(key, value, app) {
  if (typeof value !== 'string') return value;
  const v = value.trim();
  if (v.includes(HOLE) || /\bvar\(|\bcalc\(|\benv\(/.test(v)) return null;
  if (/^-?(\d+\.?\d*|\.\d+)$/.test(v)) return +v;
  if (/^transition(Duration|Delay)$|^animation(Duration|Delay)$/.test(key)) return ms(v) ?? v;
  if (key === 'lineHeight') return v;
  if (/rem$/.test(v) && app.rem === null) return null;
  return (/(px|rem|pt)$/.test(v) ? px(v, { rem: app.rem ?? 16 }) : undefined) ?? v;
}
/** Every value one entry of a style can have. */
function values(doc, x, key, at) {
  const v = look(doc, x);
  if (v.kind === 'string' || v.kind === 'number' || v.kind === 'bool') return [{ value: plain(key, v.value, doc.app), at }];
  if (v.kind === 'nothing') return [{ value: undefined, at }];
  if (v.kind === 'either') return v.of.flatMap((o) => values(doc, o, key, at));
  if (v.kind === 'maybe') return [...values(doc, v.value, key, at), { value: undefined, at }];
  if (v.kind === 'object' || v.kind === 'list') return [{ value: v, at }];
  return [{ value: null, at }];
}
function apply(doc, s, x, deep = 0) {
  const v = look(doc, x);
  if (!v || deep > 12) { s.hide(); return; }
  if (v.kind === 'object') for (const e of v.entries) {
    if (e.spread) apply(doc, s, e.spread, deep + 1);
    else if (!e.key) s.hide();
    else s.put(e.key, values(doc, e.value, e.key, e.at));
  } else if (v.kind === 'list') for (const i of v.items) apply(doc, s, i, deep + 1);
  else if (v.kind === 'either') s.either(v.of.map((o) => (l) => apply(doc, l, o, deep + 1)));
  else if (v.kind === 'maybe') s.either([(l) => apply(doc, l, v.value, deep + 1), () => {}]);
  else if (v.kind === 'call' && /(^|\.)StyleSheet\.(flatten|compose)$/.test(v.name)) for (const a of v.args) apply(doc, s, a, deep + 1);
  else if (v.kind === 'function' && v.body) apply(doc, s, v.body, deep + 1);
  else if (v.kind !== 'nothing' && v.kind !== 'bool' && !(v.kind === 'string' && !v.value)) s.hide();
}
const FOUR = ['Top', 'Right', 'Bottom', 'Left'];
/** Declarations of CSS as the same names a style in React has. */
function declare(doc, s, decls) {
  for (const d of [...decls].sort((a, b) => a.important - b.important)) {
    if (d.prop.startsWith('--') || /^[$@]/.test(d.prop)) { if (d.prop === '@apply') dress(doc, s, classList(doc, d.value, d.valueAt)); continue; }
    const key = camel(d.prop), v = d.sure ? d.value : null, set = (k, value) => s.put(k, [{ value: value === null || value === undefined ? null : plain(k, value, doc.app), at: d.at }]), parts = v === null ? [] : split(v, ' ');
    if ((key === 'padding' || key === 'margin' || key === 'inset') && parts.length > 1) FOUR.forEach((x, i) => set(key === 'inset' ? x.toLowerCase() : key + x, parts[i] ?? parts[i - 2] ?? parts[0]));
    else if (/^(padding|margin)(Inline|Block)$/.test(key) && parts.length > 1) { const [a, b] = /Inline$/.test(key) ? ['Start', 'End'] : ['Top', 'Bottom'], k = key.replace(/Inline|Block/, ''); set(k + a, parts[0]); set(k + b, parts[1]); } else if (/^border(Top|Right|Bottom|Left)?$|^outline$/.test(key)) {
      const none = v !== null && /^(none|0|0px)$/.test(v);
      set(`${key}Width`, none ? 0 : parts.find((x) => px(x) !== undefined) ?? null); set(`${key}Style`, none ? 'none' : parts.find((x) => /^(solid|dashed|dotted|double|none|hidden)$/.test(x)) ?? null); if (!none) set(`${key}Color`, parts.find((x) => colour(x)) ?? null);
    } else if (key === 'background') { set('backgroundColor', v !== null && (colour(v) || v === 'none') ? (v === 'none' ? 'transparent' : v) : null); if (v === null || /\(/.test(v)) set('backgroundImage', null); } else if (key === 'font') for (const k of ['fontSize', 'lineHeight', 'fontWeight', 'fontFamily']) set(k, null);
    else if (key === 'gap' && parts.length > 1) { set('rowGap', parts[0]); set('columnGap', parts[1]); } else set(key, v);
  }
}
/** Everything that is certain about the look of an element or a CSS rule. */
export function style(doc, it, prop = 'style') {
  const s = new Look();
  if (it.decls) { if (it.open) s.hide(); declare(doc, s, it.decls); return s; }
  const known = (p) => p && !it.spreads.some((x) => x.at > p.at), cls = it.props.className ?? it.props.class;
  if (it.spread) s.hide();
  if (cls) dress(doc, s, classes(doc, it));
  // A style sheet in the page may reach it. Only style="…" is stronger than that.
  if (doc.kind === 'html' && (doc.rules.length || doc.tags.some((t) => t.is === 'link' && /stylesheet/i.test(t.props.rel?.value)))) s.hide();
  const p = it.props[prop];
  if (!p) return s;
  if (doc.kind === 'html' && p.kind === 'string') { const r = inline(doc.text, p.from, p.to, doc.got); if (r.open) s.hide(); declare(doc, s, r.decls); } else if (doc.kind === 'html') s.hide();
  else apply(doc, s, p);
  if (!known(p)) s.hide();
  return s;
}
/** Puts classes on, in the order Tailwind gives them. */
function dress(doc, s, { sure, maybe, open }) {
  if (open || [...sure, ...maybe.flat()].some((c) => !c.known)) s.open = true;
  const wear = (l, list) => {
    const mine = new Map();
    for (const c of [...list].filter((x) => !x.variants.length).sort((a, b) => a.important - b.important || a.rank - b.rank)) for (const k in c.set) {
      // Two for the same thing: which one wins is decided in the style sheet, not in this string.
      const was = mine.get(k), v = { value: plain(k, c.set[k], doc.app), at: c.at };
      if (was && was.c.rank === c.rank && was.c.important === c.important) { was.values.push(v); l.put(k, was.values); } else { const e = { c, values: [v] }; mine.set(k, e); l.put(k, e.values); }
    }
  };
  wear(s, sure);
  for (const list of maybe) s.either([(l) => wear(l, list), () => {}]);
  s.variants = [...s.variants, ...[...sure, ...maybe.flat()].filter((c) => c.variants.length)];
  if (s.open) s.hide();
}
const classList = (doc, value, from) => ({ sure: strip(doc, value, from), maybe: [], open: false });
/** 'a b' → its classes, each with its place. */
function strip(doc, value, from) { const list = []; for (const m of value.matchAll(/\S+/g)) list.push(tw(m[0], from + m.index, doc.app)); for (const c of list) c.list = list; return list; }

/** The classes of one element: those it always has, groups it may have, and whether more can come. */
export function classes(doc, tag) {
  const out = { sure: [], maybe: [], open: false }, p = tag.props.className ?? tag.props.class;
  if (p?.kind === 'string') out.sure = strip(doc, p.value, p.from);
  else if (p && doc.kind === 'html') { out.open = true; } else if (p) collect(doc, p, out, out.sure);
  if (p ? tag.spreads.some((x) => x.at > p.at) : tag.spread) out.open = true;
  return out;
}
function collect(doc, x, out, to, deep = 0) {
  const v = look(doc, x), sometimes = (w) => { const l = []; collect(doc, w, out, l, deep + 1); if (l.length) out.maybe.push(l); };
  if (!v || deep > 12) out.open = true;
  else if (v.kind === 'string') to.push(...strip(doc, v.value, v.from));
  else if (v.kind === 'template') v.parts.forEach((p, i) => {
    if (p.kind !== 'string') { collect(doc, p, out, to, deep + 1); return; }
    // `h-${n}`: half a class says nothing.
    const cut = p.value.replace(i ? /^\S+/ : /^$/, (s) => ' '.repeat(s.length)).replace(i < v.parts.length - 1 ? /\S+$/ : /$^/, '');
    if (cut.trim().length !== p.value.trim().length) out.open = true;
    to.push(...strip(doc, cut, p.from));
  });
  else if (v.kind === 'either') v.of.forEach(sometimes);
  else if (v.kind === 'maybe') sometimes(v.value);
  else if (v.kind === 'list') v.items.forEach((i) => collect(doc, i, out, to, deep + 1));
  else if (v.kind === 'object') for (const e of v.entries) { if (!e.key) { out.open = true; continue; } const on = certain(doc, e.value), l = strip(doc, e.key, e.at + (/["']/.test(doc.text[e.at]) ? 1 : 0)); if (on === true) to.push(...l); else if (on === undefined) out.maybe.push(l); } else if (v.kind === 'call' && JOINS_CLASSES.test(v.name) && v.name !== 'cva' && v.name !== 'tv') v.args.forEach((a) => collect(doc, a, out, to, deep + 1));
  else if (v.kind !== 'nothing' && v.kind !== 'bool') out.open = true;
}
/** Every class in the file, wherever it is certain that it is one. */
function allClasses(doc) {
  const out = [], seen = new Set();
  const add = (value, from, tag) => { if (seen.has(from)) return; seen.add(from); for (const c of strip(doc, value, from)) { if (tag) c.tag = tag; out.push(c); } };
  const dig = (x, tag, keys, deep = 0) => {
    const v = x.kind && 'end' in x && !('tags' in x) ? x : look(doc, x);
    if (!v || deep > 12) return;
    const on = (w) => dig(w, tag, keys, deep + 1);
    if (v.kind === 'string') add(v.value, v.from, tag);
    else if (v.kind === 'template') v.parts.forEach((p, i) => { if (p.kind !== 'string') on(p); else add(p.value.replace(i ? /^\S+/ : /^$/, (s) => ' '.repeat(s.length)).replace(i < v.parts.length - 1 ? /\S+$/ : /$^/, ''), p.from, tag); });
    else if (v.kind === 'math') { on(v.left); on(v.right); } else if (v.kind === 'either') v.of.forEach(on);
    else if (v.kind === 'maybe') on(v.value);
    else if (v.kind === 'list') v.items.forEach(on);
    else if (v.kind === 'call' && JOINS_CLASSES.test(v.name)) join(v, tag);
    else if (v.kind === 'object') for (const e of v.entries) if (keys && e.key) add(e.key, e.at + (/["']/.test(doc.text[e.at]) ? 1 : 0), tag); else if (!keys && e.value) on(e.value);
  };
  // cva('base', { variants, compoundVariants: [{ class }], defaultVariants }): the last one holds names, no classes.
  const join = (v, tag) => {
    const variants = /^(cva|tv)$/.test(v.name);
    for (const [i, a] of v.args.entries()) {
      if (!variants) dig(a, tag, true);
      else if (v.name === 'cva' && i === 0) dig(a, tag, false);
      else if (a.kind === 'object') for (const e of a.entries) if (/^(variants|slots|base)$/.test(e.key)) dig(e.value, tag, false); else if (e.key === 'compoundVariants') for (const o of e.value.items ?? []) for (const x of o.entries ?? []) if (/^class(Name)?$/.test(x.key)) dig(x.value, tag, false);
    }
  };
  for (const t of doc.tags) for (const k in t.props) {
    if (!/class(name)?s?$/i.test(k) || t.props[k].kind === 'number' || t.props[k].kind === 'true') continue;
    const p = t.props[k];
    if (p.kind === 'string') add(p.value, p.from, t); else if (doc.kind === 'jsx') dig(p, t, !/classnames$/i.test(k));
  }
  for (const c of doc.calls) if (JOINS_CLASSES.test(c.name)) { const v = parse(doc, c.at, c.end); if (v.kind === 'call') join(v, c.tag); }
  for (const t of doc.tagged) if (t.name === 'tw' && !doc.text.slice(t.at, t.end).includes('${')) add(doc.text.slice(t.at + 1, t.end - 1), t.at + 1, t.tag);
  for (const r of doc.rules) for (const d of r.decls) if (d.prop === '@apply') add(d.value, d.valueAt);
  return out.sort((a, b) => a.at - b.at);
}
/** Every object with styles in the file. */
function gather(doc) {
  const out = [];
  const take = (v, more) => { const s = new Look(); apply(doc, s, v); out.push(Object.assign(s, { name: '', at: v.at, ...more })); };
  const objects = (v, more, deep = 0) => {
    if (!v || deep > 12) return;
    if (v.kind === 'object') take(v, more);
    else for (const w of v.items ?? v.of ?? v.args ?? (v.kind === 'maybe' ? [v.value] : v.kind === 'function' && v.body ? [v.body] : [])) objects(w, more, deep + 1);
  };
  if (doc.kind === 'html') { for (const t of doc.tags) if (t.props.style?.kind === 'string') out.push(Object.assign(style(doc, { ...t, props: { style: t.props.style } }), { name: '', at: t.props.style.at, tag: t, from: 'inline' })); return out; }
  const consts = [...doc.got.consts];
  for (const c of doc.calls) if (/(^|\.)StyleSheet\.create$/.test(c.name) && c.args[0]) {
    const v = look(doc, c.args[0]), owner = consts.find(([, k]) => k.at <= c.at && k.end >= c.end && /^\s*$/.test(doc.text.slice(k.at, c.at)))?.[0];
    if (v.kind === 'object') for (const e of v.entries) if (e.key && e.value.kind === 'object') take(e.value, { name: owner ? `${owner}.${e.key}` : e.key, at: e.at, from: 'sheet' });
  }
  for (const t of doc.tags) for (const k in t.props) if (/^style$|Style$/.test(k) && t.props[k].kind === 'code') objects(parse(doc, t.props[k].from, t.props[k].to), { tag: t, prop: k, from: 'inline' });
  for (const [name, c] of consts) if (/(Style|CSSProperties)\b/.test(`${c.typed} ${/\bsatisfies\s+[\w.]+\s*$/.exec(doc.text.slice(c.at, c.end))?.[0] ?? ''}`)) { const v = parse(doc, c.at, c.end); if (v.kind === 'object') take(v, { name, from: 'const' }); }
  return out.sort((a, b) => a.at - b.at);
}

// ---- Elements and views
/** A prop that counts: no {...spread} behind it can replace it. */
export function prop(tag, name) { const p = tag.props[name]; return p && !tag.spreads.some((s) => s.at > p.at) ? p : undefined; }
export const lacks = (tag, ...names) => !tag.spread && names.every((n) => !(n in tag.props));
const named = (it, names) => !names.length || names.some((n) => (typeof n === 'function' ? n(it) : it.is === n || it.name === n));
export function up(it, ...names) { for (let p = it.parent; p; p = p.parent) if (named(p, names)) return p; return undefined; }
export function inside(it, ...names) {
  const out = [];
  const go = (list) => { for (const c of list ?? []) { if (c.kind === 'code') { go(c.tags); continue; } if (c.kind === 'text') continue; if (named(c, names)) out.push(c); go(c.children); } };
  go(it.children);
  return out;
}
export function words(doc, it) {
  const out = [];
  let sure = true;
  const tag = (t) => {
    if (t.icon || t.is === 'svg') return;
    if (!t.is && t.name) sure = false;
    for (const c of t.children) if (c.kind === 'text') out.push(c.value); else if (c.kind === 'tag') tag(c); else code(c);
    if ('dangerouslySetInnerHTML' in t.props || (t.spread && !t.children.length)) sure = false;
  };
  const code = (c) => {
    const v = doc.kind === 'jsx' ? look(doc, { from: c.from, to: c.to }) : undefined;
    if (v?.kind === 'string' || v?.kind === 'number') out.push(String(v.value));
    else if (v?.kind === 'tag') tag(v.tag);
    else if (v?.kind !== 'nothing' && v?.kind !== 'bool') { sure = false; for (const t of c.tags) tag(t); }
  };
  const view = (v) => {
    const known = ['Text', 'Label', 'Button', 'Toggle', 'NavigationLink', 'Link', 'Menu', 'Picker', 'Section', 'TextField', 'SecureField', 'Stepper', 'DisclosureGroup', 'GroupBox', 'LabeledContent', 'ShareLink', 'ProgressView'].includes(v.is);
    const a = v.args[0];
    if (known && a && (!a.label || a.label === 'verbatim') && a.kind !== 'closure') { if (a.kind === 'string') out.push(a.value); if (!a.sure) sure = false; }
    if (!v.is && /^[A-Z]/.test(v.name) ? !/^(Color|Font|Animation|Material|Gradient|Shape|UI|NS)\b/.test(v.name) : !v.is && !v.name.includes('.')) sure = false;
    for (const c of v.children) if (!c.place.startsWith('.') && (v.called !== false)) view(c);
  };
  if (it.kind === 'view') view(it); else tag(it);
  return { text: out.join(' ').replace(/\s+/g, ' ').trim(), sure };
}
/** "5 \(unit(n))" → "5 \u0001": what is put into a string, however deep its brackets go. */
function holes(t) {
  let out = '';
  for (let i = 0; i < t.length; i++) {
    const open = t.startsWith('\\(', i) ? '(' : t.startsWith('${', i) ? '{' : '';
    if (!open) { out += t[i]; continue; }
    let deep = 0;
    for (i++; i < t.length; i++) if (t[i] === open) deep++; else if (t[i] === (open === '(' ? ')' : '}') && !--deep) break;
    out += '\u0001';
  }
  return out;
}
/** Whether a sentence is put together with + around something that changes: "You have " + n + " new messages". */
export function pieced(doc, x) {
  const parts = [], a = x.from ?? x.at, b = x.to ?? x.end;
  let deep = 0, from = a;
  for (let i = a; i <= b; i++) {
    const c = doc.code[i];
    if (i === b || (c === '+' && !deep && doc.code[i + 1] !== '+' && doc.code[i - 1] !== '+')) { parts.push(doc.text.slice(from, i).trim()); from = i + 1; }
    else if ('([{'.includes(c)) deep++; else if (')]}'.includes(c)) deep--;
    // Not a sum, but a choice or a comparison with a sum in it.
    else if (!deep && ((c === '?' && doc.code[i + 1] !== '.') || c === '<' || c === '>' || c === '&' || c === '|')) return false;
  }
  if (parts.length < 2 || parts.some((p) => !p)) return false;
  const bits = parts.map((p) => { const t = /^(["'`])([\s\S]*)\1$/.exec(p)?.[2]; return { text: t, plain: t && holes(t), told: /^(NSLocalizedString|String\(\s*localized|i18n\.t|t|_|gettext|\$t)\s*\(|\bformatMessage\(|\.localized\w*(\(.*\))?$|^L10n\.|^Localizations\./.test(p) }; });
  const speaks = (p) => p?.text !== undefined && /\p{L}{2}/u.test(p.plain) && !/\\n|<\/?\w|:\/\//.test(p.text), name = (t) => !t.includes(',') && t.trim().split(/\s+/).every((w) => /^[^\p{Ll}]/u.test(w)), room = (p) => p?.text !== undefined && /^\s+$/.test(p.plain);
  // A space at the seam: it goes on as a sentence. "Name: " + name and "Version " + number are a word and its value.
  return bits.some((p, i) => { const l = bits[i - 1], r = bits[i + 1]; return p.text === undefined
    && ((speaks(l) && /\s$/.test(l.plain) && !/[:：]\s*$/.test(l.plain) && (r || !name(l.plain))) || (speaks(r) && /^\s/.test(r.plain))
      || (p.told && ((room(r) && bits[i + 2] && bits[i + 2].text === undefined) || (room(l) && bits[i - 2] && bits[i - 2].text === undefined) || (l?.text !== undefined && /\u0001\s+$/.test(l.plain) && !/\p{L}/u.test(l.plain))))); });
}
export const mods = (view, ...names) => view.modifiers.filter((m) => !names.length || names.includes(m.name));
export const arg = (call, which) => (typeof which === 'number' ? call.args[which] : call.args.find((a) => a.label === which));

// ---- The project
export const APP = { dir: '', name: '', deps: {}, native: false, expo: undefined, next: false, react: undefined, tailwind: false, rem: 16, theme: undefined, turns: undefined };
const major = (v) => { const m = /(\d+)(?:\.|$|\b)/.exec(typeof v === 'string' && !/^(workspace|catalog|file|link|git|http)/.test(v) ? v : ''); return m ? +m[1] : undefined; };
const FAMILY = { colors: 'color', fontSize: 'text', lineHeight: 'leading', letterSpacing: 'tracking', borderRadius: 'radius', transitionDuration: 'duration', transitionTimingFunction: 'ease', transitionDelay: 'delay' };

/**
 * A project from its files: { 'src/a.tsx': '…', 'package.json': '…' }. Nothing touches the disk here, so examples are read the same way.
 * `above`: package.json files from outside, the nearest first.
 */
export function project(files, { root = '', above = [] } = {}) {
  const packages = [], configs = [], docs = [], ways = [], dirOf = (p) => p.slice(0, Math.max(0, p.lastIndexOf('/')));
  const json = (t) => { try { return JSON.parse(t) ?? {}; } catch { return {}; } };
  for (const [path, text] of files instanceof Map ? files : Object.entries(files)) {
    if (/(^|\/)package\.json$/.test(path)) packages.push({ dir: dirOf(path), pkg: json(text) });
    else if (/(^|\/)tailwind\.config\.\w+$/.test(path)) configs.push(new Doc(path, text));
    else if (/(^|\/)(app\.json|Info\.plist)$/.test(path)) ways.push({ path, text });
    else if (KINDS[path.slice(path.lastIndexOf('.') + 1).toLowerCase()]) docs.push(new Doc(path, text));
  }
  const within = (dir, path) => !dir || path.startsWith(`${dir}/`);
  const outer = above.map(json);
  if (!packages.some((p) => !p.dir)) packages.push({ dir: '', pkg: outer.shift() ?? {} });
  packages.sort((a, b) => b.dir.length - a.dir.length);
  const apps = packages.map(({ dir, pkg }) => ({ dir, pkg }));
  const near = (path) => apps.find((a) => within(a.dir, path));
  const sheets = docs.filter((d) => d.kind === 'css');
  for (const a of apps) {
    const { pkg } = a, deps = { ...pkg.peerDependencies, ...pkg.devDependencies, ...pkg.dependencies };
    const around = [deps, ...apps.filter((b) => b !== a && within(b.dir, `${a.dir}/`)).map((b) => ({ ...b.pkg.devDependencies, ...b.pkg.dependencies })), ...outer.map((p) => ({ ...p.devDependencies, ...p.dependencies }))];
    const said = (name) => around.find((d) => name in d)?.[name];
    const css_ = sheets.filter((d) => within(a.dir, d.path));
    const css4 = (d) => /@import\s+(?:url\()?["']tailwindcss|@theme\b|@plugin\b/.test(d.text), css3 = (d) => /@tailwind\s+(base|components|utilities)/.test(d.text);
    const mine = configs.filter((d) => within(a.dir, d.path) && near(d.path) === a);
    let tailwind = false;
    const v = said('tailwindcss');
    if (v !== undefined) tailwind = major(v) ?? true;
    if (tailwind === false || tailwind === true) { if (said('@tailwindcss/vite') || said('@tailwindcss/postcss') || css_.some(css4)) tailwind = 4; else if (css_.some(css3)) tailwind = 3; else if (tailwind === false && (mine.length || said('nativewind'))) tailwind = true; }
    if (typeof tailwind === 'number' && tailwind !== 4) tailwind = tailwind === 3 ? 3 : true;
    const native = 'react-native' in deps || 'expo' in deps;
    Object.assign(a, { ...APP, dir: a.dir, name: pkg.name ?? '', deps, native, expo: major(said('expo')), next: !!said('next'), react: major(said('react')), tailwind, rem: native ? null : rootSize(css_) });
    if (tailwind) a.theme = themeOf(css_.some((d) => /@theme\b/.test(d.text)) ? css_ : sheets, mine.length ? mine : configs.filter((d) => within(dirOf(d.path), `${a.dir}/`)));
    if (native) a.turns = turnsOf(ways.filter((w) => near(w.path) === a), json, docs.some((d) => new RegExp(`^${a.dir ? `${a.dir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/` : ''}app\\.config\\.\\w+$`).test(d.path)));
    delete a.pkg;
  }
  for (const d of docs) { const a = near(d.path); d.app = d.app.tailwind ? { ...a, tailwind: d.app.tailwind } : a; }
  const byPath = new Map(docs.map((d) => [d.path, d]));
  return { root, docs, apps, doc: (p) => byPath.get(p) };
}
/** Whether an app can be used on an iPhone that is held sideways. What Xcode builds from counts first, then the settings of Expo, unless a program writes those. */
function turnsOf(files, json, written) {
  const of = (list) => (list.some((x) => /landscape/i.test(x)) ? (list.some((x) => /portrait/i.test(x)) ? true : 'only') : false);
  for (const { path, text } of files) if (path.endsWith('.plist')) { const m = /<key>UISupportedInterfaceOrientations<\/key>\s*<array>([\s\S]*?)<\/array>/.exec(text); if (m) return of([...m[1].matchAll(/<string>([^<]*)<\/string>/g)].map((x) => x[1])); }
  const expo = written ? undefined : files.map((f) => (f.path.endsWith('.json') ? json(f.text).expo : undefined)).find((e) => e && typeof e === 'object');
  return expo ? { portrait: false, landscape: 'only' }[expo.orientation] ?? true : undefined;
}
/** How many px one rem has. null when a style sheet changes it to something nobody can see. */
function rootSize(sheets) {
  let rem = 16;
  for (const d of sheets) {
    if (!/(html|:root)[^{}]*\{[^{}]*font-size/.test(d.text)) continue;
    for (const r of d.rules) if (/(^|,\s*)(html|:root)(\s*,|$)/.test(r.selector)) for (const x of r.decls) if (x.prop === 'font-size') { const p = /^([\d.]+)%$/.exec(x.value), n = p ? (16 * +p[1]) / 100 : x.sure && !r.inside.some((i) => i.startsWith('@media')) ? px(x.value) : undefined; if (n !== 16) rem = n ?? null; }
  }
  return rem;
}
/** Which of Tailwind's own names the project gives another value: (family, name) → true. */
function themeOf(sheets, configs) {
  const own = new Set(), names = { color: 'color', text: 'text', spacing: 'spacing', radius: 'radius', leading: 'leading', tracking: 'tracking', ease: 'ease', container: 'container', fontWeight: 'font-weight', duration: 'default-transition-duration' };
  for (const d of sheets) if (/@theme\b/.test(d.text)) for (const r of d.rules) if (r.inside.some((i) => i.startsWith('@theme'))) for (const x of r.decls) own.add(x.prop);
  const whole = new Set();
  for (const d of configs) {
    if (/\bpresets\s*:/.test(d.code) && !/nativewind\/preset/.test(d.text)) for (const f of Object.keys(names)) whole.add(f);
    const m = /\btheme\s*:\s*\{/.exec(d.code), v = m && parse(d, m.index + m[0].length - 1, (d.got.pairs.get(m.index + m[0].length - 1) ?? 0) + 1);
    const put = (e, all) => { if (!e.key) { for (const f of Object.keys(names)) whole.add(f); return; } const f = FAMILY[e.key] ?? e.key, o = look(d, e.value); if (all || o?.kind !== 'object') whole.add(f); else for (const x of o.entries) if (x.key) own.add(`${f}:${x.key}`); else whole.add(f); };
    if (m && v?.kind !== 'object') for (const f of Object.keys(names)) whole.add(f);
    for (const e of v?.entries ?? []) if (e.key === 'extend') { const o = look(d, e.value); if (o?.kind === 'object') o.entries.forEach((x) => put(x)); else put({}); } else put(e, true);
  }
  return (family, key) => whole.has(family) || own.has(`${family}:${key || 'DEFAULT'}`) || own.has(`--${names[family]}-*`) || own.has('--*') || own.has(family === 'duration' || !key ? `--${names[family]}` : `--${names[family]}-${key}`) || (family === 'text' && own.has(`--text-${key}--line-height`));
}
