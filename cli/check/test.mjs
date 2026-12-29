// node cli/check/test.mjs [id or word]
// Every rule against its own examples, the readers against what is hard to read, and the command against a small project.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PLATFORMS, judge } from '../check.mjs';
import { KINDS, arg, certain, classes, inside, lacks, look, mods, project, prop, style, up, words } from './read.mjs';
import { colour, contrast, hex, ms, px, reach, split } from './tools.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), word = process.argv[2], start = performance.now();
let good = 0;
const bad = [];
const is = (ok, what) => { if (ok) good++; else bad.push(what); };
const same = (a, b, what) => is(JSON.stringify(a) === JSON.stringify(b), `${what}\n    is      ${JSON.stringify(a)}\n    wanted  ${JSON.stringify(b)}`);
const group = (name, run) => { if (word && !name.includes(word)) return; try { run(); } catch (e) { bad.push(`${name} fell over: ${e.stack.split('\n').slice(0, 4).join('\n    ')}`); } };

// ---- The rules
const PACKAGE = { 'React Native': '{"dependencies":{"react-native":"0.85.0","react":"19.2.0"}}', Web: '{"dependencies":{"react":"19.2.0","tailwindcss":"4.1.0"}}' };
/** A text becomes a file of the kind it looks like. An object is { path: text }. */
function files(example, platform) {
  if (typeof example !== 'string') return { 'package.json': PACKAGE[platform] ?? '{}', ...example };
  const path = platform === 'SwiftUI' ? 'Example.swift' : platform === 'React Native' ? 'Example.tsx' : /^\s*</.test(example) ? 'example.html' : /\b(import|export|const|function)\b|=>|className=/.test(example) ? 'Example.tsx' : 'example.css';
  return { 'package.json': PACKAGE[platform] ?? '{}', [path]: example };
}
const INDEX = join(ROOT, 'skills', 'ordinary-rule', 'RULE_INDEX.md'), ids = existsSync(INDEX) && new Set([...readFileSync(INDEX, 'utf8').matchAll(/^\| `([a-z0-9-]+)`/gm)].map((m) => m[1]));
for (const p of PLATFORMS) for (const r of p.rules) group(`${p.name} ${r.id}`, () => {
  const name = `${p.name}, ${r.id}`;
  is(!ids || ids.has(r.id), `${name}: there is no such rule in RULE_INDEX.md`);
  is(typeof r.must === 'boolean', `${name}: must is true or false`);
  is(!ids || existsSync(join(ROOT, 'skills', r.skill, 'SKILL.md')), `${name}: there is no skill ${r.skill}`);
  is(!!r.find !== !!r.whole, `${name}: needs find or whole, and only one of them`);
  is(r.bad.length >= 2 && r.good.length >= 4, `${name}: needs 2 bad and 4 good examples at least`);
  const run = (example, kind, n) => {
    const pr = project(files(example, p.name));
    for (const d of pr.docs) is(d.got && !d.failed, `${name}, ${kind} ${n}: ${d.path} cannot be read: ${d.failed.stack}`);
    is(pr.docs.some(p.takes), `${name}, ${kind} ${n}: no file in it is for this platform`);
    return judge(pr, { only: [r.id], strict: true }).findings;
  };
  r.bad.forEach((e, n) => {
    const found = run(e, 'bad', n + 1);
    is(found.length > 0, `${name}, bad ${n + 1}: nothing found`);
    for (const f of found) {
      is(/^[A-Z0-9“"'#.]/.test(f.say) && /[.?]$/.test(f.say) && f.say.length <= 120, `${name}: say is one short sentence: ${f.say}`);
      is(!/[–—!\n]/.test(f.say.replace(/!important/g, '')) && !/[–—\n]/.test(f.fix ?? ''), `${name}: no dashes, no exclamation marks, one line: ${f.say} / ${f.fix}`);
    }
  });
  r.good.forEach((e, n) => { const found = run(e, 'good', n + 1); is(!found.length, `${name}, good ${n + 1}: ${found.map((f) => `${f.line}:${f.column} ${f.say}`).join(' ')}`); });
});

// ---- The readers
const doc = (path, text, more) => { const d = project({ [path]: text, ...more }).doc(path); is(d.got && !d.failed, `${path} cannot be read: ${d.failed?.stack}`); return d; };
const names = (d) => d.tags.map((t) => t.name || '<>').join(' ');
const jsx = (text, want, what) => same(names(doc('a.tsx', text)), want, what ?? text);
group('jsx', () => {
  jsx('const f = <T,>(x: T) => x; const a = <b/>;', 'b');
  jsx('const f = <T extends object>(x: T): T => { return x }; const a = <T>x</T>;', 'T');
  jsx('const f = async <const T extends readonly string[]>(x: T) => <i>{x}</i>;', 'i');
  jsx('if (a < b && c > d) { x = a <b; y = c> d } const z = <a>{n < 3 ? <b/> : <i/>}</a>;', 'a b i');
  jsx('for (let i = 0; i<n; i++) {} const q = a</b/.exec(c) ? <u/> : null;', 'u');
  jsx('const [a, b] = useState<Map<string, () => void>>(new Map<string, X<Y>>()); return <a/>', 'a');
  jsx("const a = <p>don't <b>\"stop\" // not a comment</b> `it` /* nor this */</p>;", 'p b');
  jsx('const a = <p title="a > b" alt=\'{"\' x={`a ${b ? `<i>${`}`}` : "}"} c`} />;', 'p');
  jsx('const re = /<div class="a\'b">[/"]/g, n = a / b / c; const x = <a/>;', 'a');
  jsx('return (\n  <a /* why > */ b // and < this\n  c={/* { */ 1}>{/* <x> */}</a>\n)', 'a');
  jsx('<><Foo.Bar.Baz a:b="1" data-x-y {...(p as any)} /><svg:g></svg:g></>', '<> Foo.Bar.Baz svg:g');
  jsx('const a = <List<Item> items={x} render={(i) => <Row key={i} />}>{x.map((y) => (<Cell>{y}</Cell>))}</List>;', 'List Row Cell');
  jsx('const a = x as unknown as Foo<Bar>; const b = <i>1 > 0 } ok</i>', 'i');
  jsx('type A = { a: Array<B>; b?: C<D> }; interface E<F> extends G<F> { h: <T>(x: T) => T } const x = <a/>;', 'a');
  jsx('const a = cond ? <a>:</a> : <b>?</b>; const { b = 3 < 4 } = c; const d = <i {...{ a: 1 }}/>', 'a b i');
  jsx('const a = <a href="x>y" onClick={() => { if (a < b) return "}"; }}>x</a>; // <b>', 'a');
  jsx('const css = styled.div<{ a: string }>`color: ${(p) => p.a};`; const a = <a/>;', 'a');
  jsx('const a = <a>', '', 'an element without an end is given up');
  jsx('const a = <a><b></a>; const c = <i/>;', 'i', 'after a broken one it goes on');
  jsx("const a = 'it is <b>'; const b = \"<i>\"; const c = `<u>${1}</u>`; const d = <s/>", 's');
  is(!doc('a.ts', 'const a = <any>x; const b = <T>(y: T) => y;').tags.length, 'no elements in .ts');
  const d = doc('a.tsx', "import R, { useState as u, type T } from 'react'; import * as N from 'react-native'; import { Pressable as P } from 'react-native';\nconst AP = N.Animated.createAnimatedComponent(P);\nconst x = <N.View><P a b={3} c='d' e={'f'} g={h} {...i} j={-1.5} /><AP /><N.Animated.View /><motion.div /></N.View>;\nimport { motion } from 'motion/react';");
  same(d.tags.map((t) => t.is), ['View', 'Pressable', 'Pressable', 'View', 'div'], 'what an element really is');
  same(Object.values(d.tags[1].props).map((p) => [p.name, p.kind, p.value]), [['a', 'true', true], ['b', 'number', 3], ['c', 'string', 'd'], ['e', 'string', 'f'], ['g', 'code', 'h'], ['j', 'number', -1.5]], 'props');
  is(!prop(d.tags[1], 'a') && prop(d.tags[1], 'j') && !lacks(d.tags[1], 'z') && lacks(d.tags[2], 'z'), 'what stands before a spread may be replaced');
  same([d.imports.u.name, d.imports.R.name, d.imports.T.type], ['useState', 'default', true], 'imports');
  const c = doc('b.tsx', 'const a = <V i={<I/>}>{on && <A/>}{l.map((x) => <B/>)}{<C/>}<D/></V>;');
  same(c.tags.map((t) => [t.name, t.prop, !!t.maybe, !!t.many, t.parent?.name]), [['V', undefined, false, false, undefined], ['I', 'i', false, false, 'V'], ['A', undefined, true, false, 'V'], ['B', undefined, true, true, 'V'], ['C', undefined, false, false, 'V'], ['D', undefined, false, false, 'V']], 'how an element stands in its parent');
  const e = doc('c.tsx', 'a.b(1, "x,y", [2, 3]); foo<T>(x)?.then((r) => r!.go()); class A { m(a) { return n(a); } }');
  same(e.calls.map((x) => [x.name, x.args.length]), [['a.b', 3], ['foo', 1], ['.then', 1], ['r.go', 0], ['n', 1]], 'calls');
  same(doc('d.tsx', 'const a = "x<b>"; // hi\nconst b = <p>yo</p>;').code, 'const a = "····";      \nconst b = <p>··</p>;', 'code without words');
});
group('values', () => {
  const d = doc('a.tsx', "const A = 24, B = A * 2 - 4; let C = 3; const o = { a: { b: 7 }, 'c-d': 'x' } as const; const s = { ...o, z: 1 };\nfunction f(size) { return g(A, B, C, o.a.b, o['c-d'], s.z, s.a, size, Math.max(0, (44 - A) / 2), !0, 'a' + 'b', on ? 1 : 2, x ?? 3, `n`, -A, null, o.e); }");
  same(d.calls.find((c) => c.name === 'g').args.map((a) => certain(d, a) ?? `?${look(d, a).kind}`), [24, 44, '?name', 7, '?code', 1, '?name', '?name', 10, '?code', '?template', '?either', '?either', 'n', '?code', null, '?name'].map((x) => (x === null ? '?nothing' : x)), 'what is certain');
  const n = doc('b.tsx', 'const size = 3; const f = ({ size }) => g(size);');
  is(certain(n, n.calls[0].args[0]) === undefined, 'a name that is used twice is not followed');
});
group('names', () => {
  const d = doc('a.tsx', 'export function f(a) {} export default async function g() {} const h = ({ b, /* and c */ d }) => b; // e');
  same(['f', 'g', 'h', 'b', 'c', 'd', 'e'].map((n) => d.got.bound.get(n) ?? 0), [1, 1, 1, 1, 0, 1, 0], 'which names a file declares');
});
group('phone', () => {
  const RN = "import { Platform, Text, View } from 'react-native';\n", MOVE = "import { runOnJS, useAnimatedStyle, useDerivedValue, withTiming } from 'react-native-reanimated';\nimport { useCallback } from 'react';\n", L = '<View accessibilityRole="listbox" />';
  const ends = (want, example, what) => { const f = judge(project(files(example, 'React Native')), { only: ['unmarked-worklet', 'unknown-android-role'], strict: true }).findings; is(f.length === want, `${what}: ${f.length} found, ${want} wanted ${f.map((x) => x.say).join(' ')}`); };
  const role = (want, body, what, more) => ends(want, { 'Example.tsx': `${RN}${body}`, ...more }, what), calls = (want, top, body, what, more) => ends(want, { 'Example.tsx': `${MOVE}${top}\nexport const A = ({ x }) => { ${body} };`, ...more }, what);
  role(0, `export const A = () => { if (Platform.OS !== 'web') return null; return ${L}; };`, 'a way out before it');
  role(1, `export const A = () => { if (Platform.OS === 'web') { focus(); } return ${L}; };`, 'an if that goes on');
  role(0, `export const A = () => { switch (Platform.OS) { case 'web': return ${L}; default: return <View />; } };`, 'a switch');
  role(0, `import { useWide } from './wide';\nexport const A = () => { const { wide } = useWide(); return wide ? ${L} : <View />; };`, 'a question in another file', { 'wide.ts': "import { Platform } from 'react-native';\nexport function useWide() { return { wide: Platform.OS === 'web' }; }" });
  role(0, "const KIND = Platform.select({ web: 'listbox', default: 'list' });\nexport const A = () => <View accessibilityRole={KIND} />;", 'Platform.select');
  role(0, `export const A = () => ${L};`, 'only a file for the web opens it', { 'B.web.tsx': "import { A } from './Example';\nexport const B = () => <A />;" });
  role(1, `export const A = () => ${L};`, 'a phone opens it too', { 'B.web.tsx': "import { A } from './Example';\nexport const B = () => <A />;", 'C.tsx': "import { A } from './Example';\nexport const C = () => <A />;" });
  role(1, `export const A = () => ${L};`, 'a router opens it, nobody imports it');
  role(0, `const List = Platform.OS === 'web' ? Listbox : View;\nfunction Listbox() { return ${L}; }\nexport const A = () => <List />;`, 'picked by name before it is drawn');
  role(1, "enum Kind { Row = 'option', Go = 'button' }\nexport const A = () => <View accessibilityRole={Kind.Go}><View accessibilityRole={Kind.Row} /></View>;", 'an enum');
  role(0, "import { ROW } from './roles';\nexport const A = () => <View accessibilityRole={ROW} />;", 'the words of the file for phones', { 'roles.ts': "export const ROW = 'option';", 'roles.native.ts': "export const ROW = 'button';" });
  role(0, 'import V from "./V";\nexport const A = () => <V accessibilityRole="listbox" />;', 'written over in the component', { 'V.tsx': `${RN}export default function V(props) { return <View {...props} accessibilityRole="list" />; }` });
  calls(1, 'function f(n: number): { a: number } { return { a: n } }', 'const s = useDerivedValue(() => f(x.value));', 'braces in a type');
  calls(0, 'function f(n: number): { a: number } { /* fast */ "worklet"\n return { a: n } }', 'const s = useDerivedValue(() => f(x.value));', 'marked behind a comment');
  calls(0, '', 'const f = useCallback((n) => { "worklet"; return n; }, []); const s = useDerivedValue(() => f(x.value));', 'marked in useCallback');
  calls(0, 'const f = make((n) => n);', 'const s = useDerivedValue(() => f(x.value));', 'made by something nobody knows');
  calls(0, 'const f = (n) => n;', 'const g = () => { f(1); }; const s = useDerivedValue(() => { runOnJS(g)(); return [1].map((f) => f(2)); });', 'sent back, and a parameter with the same name');
  calls(1, 'const f = (n) => n;', 'const s = useDerivedValue(() => { runOnJS(() => { f(1); })(); });', 'React does not take a function that was written in there');
  calls(1, 'const f = (n) => n;', 'const s = useDerivedValue(() => { const g = () => f(1); runOnJS(g)(); });', 'the same with a name');
  calls(1, 'const f = (n) => n;', 'const s = useDerivedValue(() => [1].map(f)[0]);', 'a list calls it');
  calls(0, 'const f = (n) => n; const t = { f, g: (n) => { "worklet"; return n; } };', 'const s = useDerivedValue(() => t.g(1));', 'the marked one of two in an object');
  calls(1, 'const f = (n) => n; const t = { f, g: (n) => { "worklet"; return n; } };', 'const s = useDerivedValue(() => t.f(1));', 'the other one');
  calls(1, "import { f } from '@/lib';", 'const s = useDerivedValue(() => f(x.value));', 'over two files', { 'src/lib/index.ts': "export * from './f';", 'src/lib/f.ts': 'export default 1;\nexport async function f(n) { return n; }' });
  calls(0, "import { f } from './f';", 'const s = useDerivedValue(() => f(x.value));', 'the file for phones is marked', { 'f.ts': 'export const f = (n) => n;', 'f.native.ts': 'export const f = (n) => { "worklet"; return n; };' });
  calls(0, "import { f } from './f';", 'const s = useDerivedValue(() => f(x.value));', 'files that are there on both sides', { 'f.ts': 'export const f = (n) => n;', 'babel.config.js': "module.exports = { plugins: [['react-native-worklets/plugin', { importForwarding: { relativePaths: ['/'] } }]] };" });
});
group('style', () => {
  const RN = "import { View, StyleSheet } from 'react-native';\nconst s = StyleSheet.create({ row: { width: 24, height: 20, paddingHorizontal: 3, padding: 1 }, big: { width: 44 } });\n", look_ = (code) => { const d = doc('a.tsx', RN + code, { 'package.json': '{"dependencies":{"react-native":"1"}}' }); return style(d, d.tags[0]); };
  const all = (s, k) => s.all(k)?.map((v) => v.value ?? null);
  let s = look_('const a = <View style={[s.row, on && s.big, null]} />;');
  same([all(s, 'width'), s.get('height').value, all(s, 'top'), s.has('width'), s.has('top')], [[44, 24], 20, [], true, false], 'a condition gives two');
  same([s.edge('padding', 'left').value, s.edge('padding', 'top').value], [3, 1], 'the nearer padding wins');
  s = look_('const a = <View style={[s.row, props.style, { height: 9 }]} />;');
  same([all(s, 'width'), s.get('height').value, s.has('width'), s.has('top'), s.open], [undefined, 9, true, undefined, true], 'what comes from outside goes over what stands before it');
  s = look_('const a = <View style={on ? s.big : { ...s.row, width: x }} />;');
  same([all(s, 'width'), all(s, 'height')], [undefined, [null, 20]], 'one of two');
  is(look_('const a = <View style={s.row} {...rest} />;').get('width') === undefined, 'a spread behind it');
  const web = (cls, more = '', v = '4.1.0', extra) => { const d = doc('a.tsx', `const a = <a className=${cls} ${more} />;`, { 'package.json': `{"dependencies":{"tailwindcss":"${v}"}}`, ...extra }); return [style(d, d.tags[0]), classes(d, d.tags[0])]; };
  [s] = web('"size-6 h-8 p-2 px-4 text-sm leading-5 md:h-10 hover:bg-red-500 rounded-sm"');
  same([s.get('width').value, s.get('height').value, s.edge('padding', 'left').value, s.edge('padding', 'top').value, s.get('fontSize').value, s.get('lineHeight').value, s.get('borderRadius').value, s.on('height')[0].variants], [24, 32, 16, 8, 14, '20px', 4, ['md']], 'classes');
  same([web('"rounded-sm h-13"', '', '^3.4.0')[0].get('borderRadius')?.value, web('"rounded-sm"', '', 'latest')[0].get('borderRadius')?.value], [undefined, undefined], 'a class that 3 does not have, and a version nobody knows');
  is(web('"h-6 card"')[0].get('height') === undefined && web('"h-6 h-8"')[0].get('height') === undefined, 'a class of the project, and two that fight');
  for (const c of ['bg', 'text', 'border', 'bg-', 'text-[]', 'bg-red-500/[x]', 'h-[', '-', '!', 'hover:', '[&>a]:']) is(web(`"${c} h-6"`)[1].sure.some((x) => x.name === 'h-6'), `a class nobody means: ${c}`);
  is(web('"text-sm h-6"', '', '4.1.0', { 'a.css': '@import "tailwindcss"; @theme { --text-sm: 11px }' })[0].get('fontSize') === undefined, 'a size the project changed');
  const [t, c] = web('{cn("h-6", big && "h-10", { "w-3": on, "w-4": !on }, cls)}');
  same([t.get('height'), c.sure.map((x) => x.raw), c.maybe.map((l) => l.map((x) => x.raw)), c.open], [undefined, ['h-6'], [['h-10'], ['w-3'], ['w-4']], true], 'classes that may be there');
  const v = doc('a.tsx', "const v = cva('h-6', { variants: { size: { sm: 'h-8 px-2' } }, compoundVariants: [{ size: 'lg', class: 'w-4' }], defaultVariants: { size: 'sm' } }); const a = <a className={`p-${n} m-1 ${on ? 'x-1' : ''}`} />;", { 'package.json': '{"dependencies":{"tailwindcss":"4.0.0"}}' });
  same(v.classes.map((x) => x.raw).join(' '), 'h-6 h-8 px-2 w-4 m-1 x-1', 'every class in a file');
  same(v.classes.map((x) => v.text.slice(x.at, x.at + x.raw.length)).join(' '), 'h-6 h-8 px-2 w-4 m-1 x-1', 'and where it stands');
});
group('sheets behind a call', () => {
  const width = (head, use, more = '') => { const d = doc('a.tsx', `import { View, StyleSheet } from 'react-native';\n${head}\nexport const A = (p) => { ${use} return <View style={s.row} />; };\n${more}`, { 'package.json': PACKAGE['React Native'] }); return style(d, d.tags[0]).get('width')?.value; };
  is(width('const useStyles = () => { const c = useColors(); return StyleSheet.create({ row: { width: 24, color: c.ink } }); };', 'const s = useStyles();') === 24, 'useStyles()');
  is(width('const useStyles = makeStyles((theme) => ({ row: { width: 24, color: theme.ink } }));', 'const s = useStyles();') === 24, 'makeStyles((theme) => ({ … }))');
  is(width('', 'const s = getStyles(p.theme);', 'function getStyles(theme: Theme) { return StyleSheet.create({ row: { width: 24 } }); }') === 24, 'function getStyles(theme)');
  is(width('', 'const s = useMemo(() => StyleSheet.create({ row: { width: 24 } }), []);') === 24, 'useMemo(() => …)');
  is(width("import { useStyles } from './styles';", 'const s = useStyles();') === undefined, 'from another file: nobody can tell');
  is(width('const useStyles = () => ({ ...base, row: { width: 24 } });', 'const s = useStyles();') === undefined, 'with a spread: nobody can tell');
  is(width('const useStyles = (big) => (big ? { row: { width: 48 } } : { row: { width: 24 } });', 'const s = useStyles(p.big);') === undefined, 'one of two: nobody can tell');
});
group('css', () => {
  const d = doc('a.scss', '// a { b: c }\n.a, .b { color: red !important; /* ; */ &:hover { width: 1.5rem } .c & { x: $y } @media (min-width: 1px) { top: 0 } > i { @apply h-6 mt-2; } background: url(data:a;b) }\n@keyframes k { from { opacity: 0 } 50% { opacity: 1 } }\n@import "x"; .d::after { content: "}"; --a: {b:c}; margin: 1px 2px }');
  same(d.rules.map((r) => [r.selector, r.inside.length, r.decls.map((x) => `${x.prop}:${x.value}${x.sure ? '' : '?'}${x.important ? '!' : ''}`).join(' ')]), [['.a, .b', 0, 'color:red! background:url(data:a;b)'], ['.a:hover, .b:hover', 0, 'width:1.5rem'], ['.c .a, .c .b', 0, 'x:$y?'], ['.a, .b', 1, 'top:0'], ['.a > i, .b > i', 0, '@apply:h-6 mt-2'], ['@keyframes k', 1, ''], ['from', 1, 'opacity:0'], ['50%', 1, 'opacity:1'], ['.d::after', 0, 'content:"}" margin:1px 2px']], 'rules');
  same([style(d, d.rules[1]).get('width').value, style(d, d.rules.at(-1)).get('marginLeft').value], [24, 2], 'the look of a rule');
  is(d.rules.every((r) => r.decls.every((x) => d.text.slice(x.at).toLowerCase().startsWith(x.prop))), 'where a declaration stands');
  const s = doc('b.tsx', 'const B = styled.button`\n  height: 24px; width: ${(p) => p.w}px;\n  ${mixin}\n  &:hover { color: red; }\n`;');
  same(s.rules.map((r) => [r.selector, r.open, r.decls.map((x) => `${x.prop} ${x.sure}`)]), [['&', true, ['height true', 'width false']], ['&:hover', false, ['color true']]], 'css in a template');
});
group('html', () => {
  const d = doc('a.html', '<!doctype html><title>A</title><!-- <b> --><ul><li>One<li>Two</ul><p>a<br>b<p class=x>c <img src=a.png alt=""><script>if (a < 3) "</p>"</script><button disabled style="width:24px">Go &amp; do</button>');
  same(names(d), 'title ul li li p br p img script button', 'elements');
  same([d.tags[2].children.length, d.tags[3].parent.name, d.tags[6].children.length, d.tags[9].parent.name], [1, 'ul', 4, 'p'], 'what ends by itself');
  same([words(d, d.tags.at(-1)), style(d, d.tags.at(-1)).get('width').value], [{ text: 'Go & do', sure: true }, 24], 'words and style');
  const s = doc('a.svelte', '<script lang="ts">let a: Array<string> = [];</script>\n{#if a < 3}<button on:click={() => { a = "}" }} class="h-6 {b ? \'a\' : "c"}" {...rest} {id}>x {a}</button>{/if}<i>{@html "<b>"}</i>');
  same([names(s), Object.keys(s.tags[1].props), s.tags[1].spread], ['script button i', ['on:click', 'class', 'id'], true], 'Svelte');
  const v = doc('a.vue', '<template><a @click="go(1 > 2)" :class="{a: b}" class="c">{{ a < b ? "<i>" : "" }}</a></template><style>.a{color:red}</style>');
  same([names(v), v.tags[1].props.class.kind, v.rules.length], ['template a style', 'code', 1], 'Vue');
});
group('swift', () => {
  const d = doc('A.swift', `import SwiftUI
struct A<T: View>: View {
  @State private var on = false
  let size: CGFloat = 24 // "a
  var body: some View {
    VStack(spacing: 8) {
      Button { on.toggle() } label: { Image(systemName: "xmark").frame(width: size, height: 20) }
        .buttonStyle(.plain)
        #if os(iOS)
        .padding(4)
        #endif
        .accessibilityLabel("Close \\(name ?? "it")")
      if on, items.count > 3 { Text("Hi") } else { content.card() }
    }
    .overlay { Circle() }
    .animation(.easeIn(duration: 0.5), value: on)
  }
}`);
  same(d.views.map((v) => [v.name, v.is, v.parent?.name, v.place, v.modifiers.map((m) => m.name).join(' ')]), [['VStack', 'VStack', undefined, '', 'overlay animation'], ['Button', 'Button', 'VStack', '', 'buttonStyle padding accessibilityLabel'], ['on', undefined, 'Button', '', 'toggle'], ['Image', 'Image', 'Button', 'label', 'frame'], ['Text', 'Text', 'VStack', '', ''], ['content', undefined, 'VStack', '', 'card'], ['Circle', 'Circle', 'VStack', '.overlay', '']], 'views');
  const image = d.views[3], b = d.views[1];
  same([certain(d, arg(mods(image, 'frame')[0], 'width')), certain(d, arg(mods(image, 'frame')[0], 'height')), arg(mods(b, 'accessibilityLabel')[0], 0).sure, !!mods(b, 'padding')[0].maybe, d.views[5].strange], [24, 20, false, true, ['card']], 'arguments');
  same([up(image, 'Button') === b, inside(d.views[0], 'Text').length, d.calls.find((c) => c.name === '.easeIn').args[0].value, d.types[0].conforms], [true, 1, 0.5, ['View']], 'around and inside');
});
group('tools', () => {
  const c = (a, b) => Math.floor(contrast(colour(a), colour(b)) * 100) / 100;
  same([c('#777777', '#fff'), c('#767676', 'white'), c('rgb(0 0 0 / 50%)', '#fff')], [4.47, 4.54, 3.97], 'contrast');
  same([hex(colour('oklch(63.7% 0.237 25.331)')), hex(colour('hsl(210, 50%, 40%)')), colour('var(--a)'), colour('toString')], ['#fb2c36', '#336699', undefined, undefined], 'colours');
  is(contrast(reach(colour('#999'), colour('#fff'), 4.5), colour('#fff')) >= 4.5, 'the nearest colour that is enough');
  same([px('1.5rem'), px('2'), px(3), px('50%'), ms('.2s'), split('a, b(c, d)')], [24, undefined, 3, undefined, 200, ['a', 'b(c, d)']], 'sizes');
});
group('half a file', () => {
  // Cut anywhere, with a bracket too many: it may see less, it may not fall over or hang.
  const all = [['a.tsx', "import { View } from 'react-native'; const a = <View style={[s.a, { b: `c${d ? `<e>` : 'f'}` }]} {...g}>it's {h.map((i) => <I<J> k='l' />)} /* m */</View>; const n = /[/<]/g < 3;"], ['a.scss', '.a { b: c(d; "e") ; &:f { g: #{h} } } @i j { /* k */ l: m }'], ['a.vue', '<template><a :b="c > d">{{ e }}</a></template><script>const f = `${g}`</script><style lang="scss">.h { i: j }</style>'], ['a.svelte', '{#each a as b}<c {...d} e="f {g}">{h}</c>{/each}'], ['a.swift', 'struct A: View { var b: some View { C(d: "e \\(f("g"))") { h in I() } label: { J() }.k(.l(m: 1)) /* n */ } } func o() -> P<Q> { r? .s() : .t }']];
  for (const [path, text] of all) for (let i = 0; i <= text.length; i += 2) for (const cut of [text.slice(0, i), text.slice(i), `${text.slice(0, i)}}${text.slice(i)}`, `${text.slice(0, i)}\`${text.slice(i)}`]) { const p = project({ [path]: cut, 'package.json': PACKAGE.Web }), d = p.docs[0]; if (!d.got || d.failed) { bad.push(`${path} cut at ${i}: ${d.failed?.stack?.split('\n').slice(0, 3).join(' ')}`); return; } judge(p, { strict: true }); }
  const long = ['<a>', '`${', '{', 'a<b ', '<a b="', '/*', '"\\'];
  for (const t of long.map((s) => s.repeat(6000))) for (const ext of ['tsx', 'css', 'html', 'svelte', 'swift']) { const s = performance.now(); is(!!project({ [`a.${ext}`]: t }).docs[0].got, 'long'); is(performance.now() - s < 2500, `${ext}: ${t.slice(0, 6)}… takes ${Math.round(performance.now() - s)} ms`); }
});

// ---- Our own files: every one can be read
group('our own files', () => {
  let n = 0;
  const go = (dir) => { for (const f of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, f.name); if (f.name === 'node_modules' || f.name === '.git') continue; if (f.isDirectory()) go(p); else if (KINDS[f.name.split('.').pop()] && statSync(p).size < 1e6) { n++; doc(f.name, readFileSync(p, 'utf8')); } } };
  for (const d of ['components', 'skills', 'cli']) if (existsSync(join(ROOT, d))) go(join(ROOT, d));
  is(n > 20, 'there are some');
});

// ---- What holds the rules
group('frame', () => {
  const rules = PLATFORMS.find((p) => p.name === 'Web').rules, run = (rule, given = {}, strict = false) => { rules.push({ id: 'x', must: false, skill: 'x', ...rule }); try { return judge(project({ 'package.json': PACKAGE.Web, 'a.css': '.a { top: 0 }', 'b.tsx': 'const a = <p/>;', 'c.swift': 'struct A {}', ...given }), { only: ['x'], strict }); } finally { rules.pop(); } };
  const seen = (r) => r.findings.map((f) => [f.file, f.line, f.say, f.fix]);
  same(seen(run({ whole: (p) => { const css = p.docs.filter((d) => d.kind === 'css'); return p.apps[0].tailwind === 4 && css.length === 2 ? css.map((d) => ({ doc: d, at: d.rules[0].at, say: 'One.' })) : []; } }, { 'd.css': '\n.b { top: 1px }' })), [['a.css', 1, 'One.', null], ['d.css', 2, 'One.', null]], 'whole sees all of the project at once');
  same(run({ find: (d) => { if (d.kind === 'css') throw new Error('no'); return [{ at: 0, say: 'Two.' }, { at: 0, say: 'Two.' }]; } }).findings.map((f) => f.file), ['b.tsx'], 'a rule that breaks costs one file, and the same place counts once');
  is(run({ find: () => { throw new Error('no'); } }).skipped === 2, 'and the file is counted as not read');
  let threw = 0;
  for (const find of [() => { throw new Error('no'); }, () => [{ say: 'No place.' }], () => [{ at: 1e6, say: 'Outside.' }]]) try { run({ find }, {}, true); } catch { threw++; }
  is(threw === 3, 'in the tests it is an error, and so is a finding without a place');
});

// ---- The command
group('command', () => {
  const at = mkdtempSync(join(tmpdir(), 'ordinary-check-')), CLI = join(ROOT, 'cli', 'index.mjs');
  const put = (p, t) => { mkdirSync(dirname(join(at, p)), { recursive: true }); writeFileSync(join(at, p), t); };
  const run = (...args) => { const { cwd = at, env } = typeof args.at(-1) === 'object' ? args.pop() : {}; const r = spawnSync(process.execPath, [CLI, 'check', ...args], { cwd, encoding: 'utf8', env: { ...process.env, ...env } }); return { code: r.status, out: r.stdout, err: r.stderr }; };
  const git = (...a) => spawnSync('git', ['-c', 'user.name=a', '-c', 'user.email=a@example.com', '-c', 'commit.gpgsign=false', ...a], { cwd: at });
  const small = "<Pressable accessibilityLabel=\"Go\" onPress={go} style={{ width: 32, height: 32 }} />", row = (n, tag = small) => `import { Pressable } from 'react-native';\nexport const Row = () => (\n  <>\n${`    ${tag}\n`.repeat(n)}  </>\n);\n`;
  try {
    for (const [args, why] of [[[], 'nothing here to read'], [['nowhere'], 'no file or folder nowhere'], [['--nothing'], 'There is no --nothing'], [['--only', 'nothing'], 'no check for "nothing"'], [['--only', 'targets'], 'Did you mean touch-target?'], [['--only'], 'needs the id'], [['--changed'], 'needs a git repository'], [['--json'], 'nothing here to read']]) {
      const r = run(...args);
      is(r.code === 2 && !r.out && r.err.includes(why), `cannot run, check ${args.join(' ')}: ${r.code} ${r.out}${r.err}`);
    }
    put('package.json', '{"dependencies":{"react-native":"0.85.0"}}');
    put('src/Row.tsx', row(8)); put('src/Fine.tsx', row(1, '<Pressable accessibilityLabel="Go" onPress={go} />')); put('src/a.css', '.a { transition: all 1s }');
    put('node_modules/x/index.js', row(1)); put('src/Row.test.tsx', row(1)); put('testdata/Row.tsx', row(1)); put('src/stories.tsx', `import type { Meta } from '@storybook/react';\n${row(1)}`); put('src/gen.ts', '// @generated\n'); put('App/A.swift', 'struct A: View { var body: some View { Image("a").onTapGesture { close() } } }');
    let r = run();
    is(r.code === 1 && r.out.includes('\nsrc/Row.tsx\n  ! touch-target\n      4  32 by 32. A finger needs 44.\n         → hitSlop={6}\n         Also in lines 5, 6, 7, 8 and 3 more\n') && /\nsrc\/a\.css\n    transition-specificity\n      1  /.test(r.out) && /\n9 to fix, 1 to look at, in 4 files\. \d+\.\d s\n/.test(r.out), `what it prints:\n${r.out}`);
    is(r.out.split('\n').every((l) => l.length <= 80 || l.startsWith('/')) && !r.out.includes('\x1b') && r.out.trim().split('\n').at(-1) === '/ordinary-a11y fix what "npx github:finnmrtn/ordinary-interfaces check --only native-elements-first,touch-target" finds', 'at most 80 wide, no colour in a pipe, a line for an agent at the end');
    is(run('--all').out.includes('Also in lines 5, 6, 7, 8, 9, 10 and 11\n'), '--all');
    r = run('--json');
    const j = JSON.parse(r.out);
    same([Object.keys(j), Object.keys(j.findings[0]), j.files, j.skipped, j.findings.length, r.code], [['version', 'files', 'skipped', 'findings'], ['file', 'line', 'column', 'id', 'must', 'say', 'fix', 'skill'], 4, 0, 10, 1], '--json');
    is(run('src/a.css').code === 0 && run('src/a.css').out.includes('Nothing to fix, 1 to look at, in 1 file.') && run('src/Fine.tsx').out.startsWith('\nNothing found in 1 file.'), 'only one file');
    is(run('--only', 'transition-specificity').code === 0 && run('--only=touch-target', 'src').code === 1, '--only');
    is(run('--rules').out.includes('touch-target') && run('--rules').out.split('\n').every((l) => l.length <= 80) && JSON.parse(run('--rules', '--json').out).rules.length === PLATFORMS.reduce((n, p) => n + p.rules.length, 0) && run('help').out === run('--help').out && run('--help').out.split('\n').every((l) => l.length <= 80), '--rules and --help');
    same(JSON.parse(run('--json', '.', { cwd: join(at, 'src') }).out).findings[0].file, 'Row.tsx', 'from a folder inside');
    git('init', '-q'); is(run('--changed').code === 1, 'before the first commit everything is new');
    put('.gitignore', 'src/Out.tsx\nnode_modules\n'); put('src/Out.tsx', row(1)); git('add', '-A'); git('commit', '-qm', 'a'); git('branch', 'old');
    is(run('--changed').code === 0 && run('--changed').out.startsWith('\nNothing changed that it reads.') && !run().out.includes('Out.tsx'), 'nothing changed, and what git ignores');
    put('src/Row.tsx', row(8).replace(small, '<Pressable\n      accessibilityLabel="Go"\n      onPress={go}\n      style={{\n        width: 30,\n        height: 32,\n      }}\n    />')); put('src/New file.tsx', row(1));
    r = JSON.parse(run('--changed', '--json').out).findings.map((f) => [f.file, f.line, f.say]);
    same(r, [['src/New file.tsx', 4, '32 by 32. A finger needs 44.'], ['src/Row.tsx', 4, '30 by 32. A finger needs 44.']], '--changed sees new files and every line of a tag');
    git('add', '-A'); git('commit', '-qm', 'b');
    is(run('--changed').code === 0 && run('--changed', 'old').code === 1 && run('--changed=old', 'src/New file.tsx').code === 1 && run('--changed=nobody').code === 2 && run('--changed', 'nobody').err.includes('Git knows no "nobody"') && run('--changed', 'HEAD^').code === 1, '--changed with a branch');
    is(run('--changed', 'old', 'src/New file.tsx').out.endsWith("\n/ordinary-a11y fix 'src/New file.tsx:4'\n"), 'a name with a space in it');
    // Moved, taken away, a link, names git puts in quotes, and what cannot be read.
    git('mv', 'src/New file.tsx', 'src/Moved.tsx'); rmSync(join(at, 'src/Fine.tsx')); put('src/it "is".tsx', row(1)); git('add', '-A'); git('commit', '-qm', 'c'); put('src/it "is".tsx', row(2)); symlinkSync('Row.tsx', join(at, 'src/Link.tsx')); put('src/zero.tsx', '\0');
    same(JSON.parse(run('--changed', '--json').out).findings.map((f) => `${f.file}:${f.line}`), ['src/it "is".tsx:5'], 'only the new line');
    same(JSON.parse(run('--changed=HEAD^', '--json').out).findings.map((f) => `${f.file}:${f.line}`), ['src/it "is".tsx:4', 'src/it "is".tsx:5'], 'a file that only moved is not new');
    r = run(); is(!r.out.includes('Link.tsx') && !r.out.includes('Fine.tsx') && r.out.includes('\n1 file could not be read: src/zero.tsx\n'), `a link, a file that is gone, one that cannot be read:\n${r.out}`);
    rmSync(join(at, 'src/zero.tsx')); rmSync(join(at, 'src/Link.tsx')); rmSync(join(at, 'src/it "is".tsx'));
    put('src/Row.tsx', "import { Pressable } from 'react-native';\nexport const Row = () => (\n  <>\n    {/* ordinary-ignore touch-target: the row is the target */}\n    " + small + '\n    ' + small + ' {/* ordinary-ignore touch-target */}\n    {/* ordinary-ignore transition-specificity: another one */}\n    ' + small + '\n  </>\n);\n');
    same(JSON.parse(run('src/Row.tsx', '--json').out).findings.map((f) => f.line), [8], 'ordinary-ignore');
    put('src/Long.tsx', row(20000)); const begun = performance.now(); r = run('src/Long.tsx');
    is(r.out.includes('and 19,995 more') && performance.now() - begun < 8000, 'a very long file takes no longer than it should');
  } finally { rmSync(at, { recursive: true, force: true }); }
});

for (const b of bad.slice(0, 40)) console.log(`  ${b}`);
console.log(`${bad.length ? `\n${bad.length} wrong, ` : ''}${good} right. ${((performance.now() - start) / 1000).toFixed(1)} s`);
process.exit(bad.length ? 1 : 0);
