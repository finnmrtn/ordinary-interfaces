// Rules for SwiftUI. What a Doc offers stands at the top of read.mjs.
import { arg, certain, inside, mods, up } from './read.mjs';

// What somebody draws a button from. A tap on a map, a field or a list means something else.
const DRAWN = ['Image', 'AsyncImage', 'Text', 'Label', 'HStack', 'VStack', 'ZStack', 'LazyHStack', 'LazyVStack', 'Circle', 'Capsule', 'RoundedRectangle', 'Group'];
const CONTROLS = ['Button', 'NavigationLink', 'Link', 'Menu', 'Toggle', 'Picker', 'ShareLink', 'PhotosPicker', 'DisclosureGroup'];
// Whoever speaks to VoiceOver about it has thought of it.
const TOLD = ['accessibilityAddTraits', 'accessibilityAction', 'accessibilityActions', 'accessibilityRepresentation', 'accessibilityHidden', 'accessibilityElement', 'accessibility'];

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
    ],
  },
];
