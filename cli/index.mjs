#!/usr/bin/env node
// Adds Ordinary components to a React Native or SwiftUI project. The code is copied, not installed,
// so it belongs to the project from then on. No dependencies, nothing is sent anywhere.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOME = join(dirname(fileURLToPath(import.meta.url)), '..', 'components');
const CONFIG = 'ordinary.json';
const paint = (n) => (s) => (process.stdout.isTTY && !process.env.NO_COLOR ? `\x1b[${n}m${s}\x1b[0m` : s);
const bold = paint(1), dim = paint(2);
const fail = (m) => { console.error(`\n${m}\n`); process.exit(1); };
const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const json = (f, or) => { if (!existsSync(f)) return or; try { return JSON.parse(readFileSync(f, 'utf8')); } catch (e) { fail(`${f} can't be read: ${e.message}`); } };

const HELP = `
${bold('Ordinary components')}

  init [--style <code>]   set up the theme, in your style if you have one
  add <name...>           add components, with everything they need
  list                    show what there is

  --swift                 SwiftUI. Found by itself next to an Xcode project or Package.swift
  --path <folder>         where they go. Without it, next to the components you have
  --from <folder>         your Pro folder, for the Pro components
  --force                 also overwrite files you changed
  --no-install            only copy, install the packages yourself

Get a style code at the end of "Find your style" on the Ordinary Interfaces page.
`;

// Arguments
const FLAGS = { '--style': 1, '--path': 1, '--from': 1, '--swift': 0, '--force': 0, '--no-install': 0, '--help': 0, '-h': 0 };
const flags = {}, words = [];
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (!a.startsWith('-')) { words.push(a); continue; }
  const [name, inline] = a.split(/=(.*)/s);
  if (!(name in FLAGS)) fail(`There is no ${name}. Try --help.`);
  if (!FLAGS[name]) flags[name] = true;
  else {
    flags[name] = inline ?? argv[++i];
    if (!flags[name] || flags[name].startsWith('--')) fail(`${name} needs a value.`);
  }
}
const [command, ...names] = words;
if (!command || flags['--help'] || flags['-h']) { console.log(HELP); process.exit(0); }

const root = process.cwd();
const saved = existsSync(join(root, CONFIG));
const config = json(join(root, CONFIG), {});
config.files ??= {};
const here = readdirSync(root);
const xcode = here.find((f) => f.endsWith('.xcodeproj'));
const swift = !!flags['--swift'] || (saved ? !!config.swift : !here.includes('package.json') && (!!xcode || here.includes('Package.swift')));
if (saved && flags['--swift'] && !config.swift) fail(`${CONFIG} in this folder is for React Native. Run this in the folder of your Xcode project.`);
if (swift) config.swift = true;
const dir = (d) => existsSync(join(root, d)) && statSync(join(root, d)).isDirectory();
/** The way from here to there, written the same on every computer. */
const way = (to) => relative(root, to).replace(/\\/g, '/');
// Next to the app's own code: Xcode 16 and newer pick up new files there by themselves.
function home() {
  if (!swift) {
    // With Expo Router every file below app is a page, so nothing goes in there.
    const pkg = json(join(root, 'package.json'), {}), pages = !!{ ...pkg.dependencies, ...pkg.devDependencies }['expo-router'];
    const place = ['src/components', ...(pages ? [] : ['app/components']), 'components'].find(dir) ?? (dir('src') ? 'src/components' : 'components');
    return `${place}/ordinary`;
  }
  const app = xcode?.replace(/\.xcodeproj$/, '');
  if (app && dir(app)) return `${app}/Ordinary`;
  const targets = dir('Sources') ? readdirSync(join(root, 'Sources')).filter((d) => dir(join('Sources', d))) : [];
  return targets.length === 1 ? `Sources/${targets[0]}/Ordinary` : 'Ordinary';
}
const chosen = !config.path && !flags['--path'];
config.path ??= home();
if (flags['--path']) config.path = way(resolve(root, flags['--path'])) || '.';
const target = resolve(root, config.path);
if (/^\.\.(\/|$)/.test(way(target)) || isAbsolute(way(target))) fail('--path has to be inside the project.');

// Each kind of project has its own list and its own folder of files.
const read = (at) => { const r = json(join(at, 'registry.json')); return swift ? { at: join(at, 'swift'), version: r.version, items: r.swift ?? [] } : { at, version: r.version, items: r.items }; };
const all = json(join(HOME, 'registry.json')).items;
const free = read(HOME);
// Only somebody who names a Pro part is asked where the Pro folder is.
let lost;
function pro() {
  const from = flags['--from'] ?? config.from;
  if (!from) return null;
  const at = [join(resolve(root, from), 'components'), resolve(root, from)].find((d) => existsSync(join(d, 'registry.json')));
  if (!at) { lost = from; return null; }
  return read(at);
}
// ordinary.json is shared with the team, so it never holds the way to a folder on one computer.
// A Pro folder in the project or right beside it is noted, any other has to be said again.
function remember() {
  const from = flags['--from'] ?? config.from;
  if (lost) { if (isAbsolute(config.from ?? '')) delete config.from; return; }
  if (!from) return;
  const short = way(resolve(root, from)) || '.';
  if (isAbsolute(short) || short.startsWith('../../')) { delete config.from; return from; }
  config.from = short;
}
const extra = pro();
// Both folders have the shared files. The newer set wins, so theme and components always fit.
const newer = (a, b) => a.split('.').map(Number).reduce((r, v, i) => r || v - (Number(b.split('.')[i]) || 0), 0) > 0;
const sets = extra ? (newer(free.version, extra.version) ? [free, extra] : [extra, free]) : [free];
const find = (id) => { for (const s of sets) { const x = s.items.find((i) => i.id === id); if (x && existsSync(join(s.at, x.file))) return { ...x, at: s.at, version: s.version }; } };
const byName = (word) => { const w = word.toLowerCase().replace(/\.(tsx?|swift)$/, '').replace(/^ordinary/, ''); return all.find((i) => !i.shared && (i.id === w || i.name.toLowerCase() === w)); };
// What other libraries call it.
const ALSO = { snackbar: 'toasts', notification: 'toasts banner', modal: 'dialog sheet', alert: 'confirmdialog banner', bottomsheet: 'sheet', actionsheet: 'menu sheet', tabs: 'segmented tabbar', dropdown: 'menu select', picker: 'select', autocomplete: 'combobox', input: 'textfield', loader: 'spinner skeleton', activityindicator: 'spinner', otp: 'code', pincode: 'code', fab: 'floating', tag: 'badge tags', collapsible: 'accordion', calendar: '', datepicker: '' };
const plain = (w) => w.toLowerCase().replace(/\.(tsx?|swift)$/, '').replace(/[^a-z0-9]/g, '');
/** How many letters are different. */
function apart(a, b) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); row = next; }
  return row[b.length];
}
function nearest(word) {
  const w = plain(word), one = w.replace(/s$/, ''), known = ALSO[w] ?? ALSO[one];
  if (known !== undefined) return known.split(' ').filter(Boolean).map((id) => all.find((i) => i.id === id)).filter(Boolean);
  const far = (n) => (n === w || n.replace(/s$/, '') === one ? 0 : one.length > 2 && (n.includes(one) || (n.length > 3 && w.includes(n))) ? 1 + Math.abs(n.length - w.length) / 10 : apart(w, n) <= Math.max(1, Math.floor(w.length / 3)) ? 1 + apart(w, n) : 99);
  const got = all.filter((i) => !i.shared).map((i) => ({ i, d: Math.min(far(i.id), far(i.name.toLowerCase())) })).filter((x) => x.d < 99).sort((a, b) => a.d - b.d);
  return got.filter((x) => x.d === 0 || got[0].d > 0).slice(0, 3).map((x) => x.i);
}
function unknown(words) {
  const said = words.map((w) => { const near = nearest(w); return `There is no "${w}".${near.length ? ` Did you mean ${near.map((i) => (i.name.toLowerCase() === i.id ? i.id : `${i.id} (${i.name})`)).join(' or ')}?` : ''}`; });
  fail(`${said.join('\n')}\nSee all of them with: list`);
}

// What Pro is, for anyone who asks for something from it. BUY gets the link once checkout is open.
const BUY = '';
function wall(closed) {
  if (lost) return console.error(`\n${closed.map((i) => i.name).join(', ')} ${closed.length > 1 ? 'are' : 'is'} part of Ordinary Pro, and there are no components in ${lost}.\nPoint --from at the unpacked ordinary-pro folder.\n`);
  const main = all.filter((i) => !i.shared), four = main.filter((i) => !i.pro);
  const missing = swift ? closed.filter((i) => !free.items.some((x) => x.id === i.id)) : [];
  const names = (l) => l.map((i) => i.name).join(', ');
  console.error(`
${bold(`${names(closed)} ${closed.length > 1 ? 'are' : 'is'} part of Ordinary Pro.`)}
${missing.length ? `There is no SwiftUI version of ${names(missing)} yet. Pro has ${missing.length > 1 ? 'them' : 'it'} for React Native.\n` : ''}
  Free   ${four.map((i) => i.id).join(', ')}
  Pro    all ${main.length} components and 6 more skills, $99 a year or $179 once

${BUY ? `Get it: ${BUY}` : 'Pro is not on sale yet.'}
${missing.length ? '' : `Have it already? Say where you unpacked it:\n  add ${closed.map((i) => i.id).join(' ')} --from ./ordinary-pro\n`}`);
}

const packages = new Set();
const wrote = [], same = [], kept = [], news = [];
function put(file, text, older) {
  const to = join(target, file);
  if (existsSync(to)) {
    const now = readFileSync(to);
    if (now.equals(Buffer.from(text))) { config.files[file] = hash(text); same.push(file); return; }
    // Changed here: it stays. If the library has something new for it since then, that is said.
    if (hash(now) !== config.files[file] && !flags['--force']) { kept.push(file); if (config.files[file] && hash(text) !== config.files[file] && !older) news.push(file); return; }
    if (older && hash(now) === config.files[file]) { same.push(file); return; }
  }
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, text);
  config.files[file] = hash(text);
  wrote.push(file);
}
const seen = new Set();
function add(id) {
  if (seen.has(id)) return;
  seen.add(id);
  const x = find(id);
  x.needs.forEach((n) => add(n));
  x.packages.forEach((p) => packages.add(p));
  // Without the Pro folder at hand its newer files stay, an older one never goes over them.
  const older = !!config.version && newer(config.version, x.version);
  // The file, and what stands beside it for one kind of phone or for the browser: over.web.tsx.
  for (const f of [x.file, ...(x.also ?? [])]) put(f, readFileSync(join(x.at, f), 'utf8'), older);
}

// Style: button-radius-motion-icons-font-colour, for example solid-18-1-1-0-232322. -outline or -plain and -p75 may follow.
// Controls stand on a grey ground. -outline or -plain at the end changes that.
const MOTION = [[[480, 1], [560, 0.9]], [[420, 0.86], [520, 0.58]], [[480, 0.7], [640, 0.42]]];
const STROKE = [1.6, 2.1, 2.6, 2.1];
const FONT = [['HostGrotesk_500Medium', '@expo-google-fonts/host-grotesk'], null, ['Nunito_500Medium', '@expo-google-fonts/nunito'], ['BricolageGrotesque_500Medium', '@expo-google-fonts/bricolage-grotesque'], ['Newsreader_500Medium', '@expo-google-fonts/newsreader'], ['JetBrainsMono_500Medium', '@expo-google-fonts/jetbrains-mono'], ['Rubik_500Medium', '@expo-google-fonts/rubik'], ['Fredoka_500Medium', '@expo-google-fonts/fredoka'], ['Allo-StraightMedium'], ['Allo-FriendlyMedium'], ['Allo-RoundMedium']];
function style(code) {
  const m = /^(solid|soft|line|raised)-(\d{1,2})-([0-2])-(\d|1[01])-(\d|10)-([0-9a-f]{6})(?:-(filled|outline|plain))?(?:-p(\d{2,3}))?$/i.exec(code);
  if (!m || +m[2] > 40 || (m[8] && (+m[8] < 60 || +m[8] > 150))) fail(`"${code}" is not a style code. It looks like solid-18-1-1-0-232322.`);
  const [, button, radius, mo, ic, fo, hex, look = 'filled', room = '100'] = m;
  const space = +room / 100;
  // Light text as long as the eye sees it well. The same rule as onColor in theme.tsx (APCA 0.1.9).
  const sum = [0, 2, 4].reduce((s, i, n) => s + (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.4 * [0.2126729, 0.7151522, 0.072175][n], 0);
  const white = (1.0000001 ** 0.62 - (sum < 0.022 ? sum + (0.022 - sum) ** 1.414 : sum) ** 0.65) * 1.14 - 0.027 >= 0.5;
  const font = FONT[fo];
  // The icon number holds two answers: the weight, and how round they are.
  const ends = ['round', 'sharp', 'pill'][Math.floor(ic / 4)];
  if (swift) {
    const letters = ['default', 'default', 'rounded', 'default', 'serif', 'monospaced', 'rounded', 'rounded', 'default', 'default', 'rounded'][fo];
    const spring = ([d, z]) => `.spring(response: ${d / 1000}, dampingFraction: ${z})`;
    return { text: `import SwiftUI

extension OrdinaryStyle {
    /// Your style. Change it here and every component follows.
    static let app = OrdinaryStyle(
        accent: Color(hex: 0x${hex.toUpperCase()}),
        onAccent: ${white ? '.white' : 'Color(hex: 0x1B1B1D)'},
        radius: ${+radius},
        space: ${space},
        letters: .${letters},
        stroke: ${STROKE[ic % 4]},
        ends: .${ends === 'sharp' ? 'butt' : 'round'},
        spring: ${spring(MOTION[mo][0])},
        bounce: ${spring(MOTION[mo][1])}
    )
}
` };
  }
  const spring = ([d, z]) => `{ duration: ${d}, dampingRatio: ${z} }`;
  if (font) packages.add('expo-font');
  if (font?.[1]) packages.add(font[1]);
  // Allo is not on Google Fonts, so its file and its licence come along.
  else if (font) for (const f of [`${font[0]}.ttf`, 'Allo-OFL.txt']) put(`fonts/${f}`, readFileSync(join(HOME, 'fonts', f)));
  return {
    font,
    text: `import type { ThemeValues } from './theme';

/** Your style. Change it here and every component follows. */
export const style: ThemeValues = {
  accent: '#${hex.toLowerCase()}',
  onAccent: '${white ? '#ffffff' : '#1b1b1d'}',
  radius: ${+radius},
  space: ${space},
  button: '${button.toLowerCase()}',
  look: '${look.toLowerCase()}',
  stroke: ${STROKE[ic % 4]},
  ends: '${ends}',
${font ? `  // Load it once with useFonts${font[1] ? ` from ${font[1]}` : `({ '${font[0]}': require('./fonts/${font[0]}.ttf') }) from expo-font`}.\n  font: '${font[0]}',\n` : ''}  spring: ${spring(MOTION[mo][0])},
  bounce: ${spring(MOTION[mo][1])},
};
`,
  };
}

function install() {
  if (!packages.size) return;
  const pkg = json(join(root, 'package.json'));
  const have = { ...pkg.dependencies, ...pkg.devDependencies };
  const missing = [...packages].filter((p) => !have[p]);
  if (!missing.length) return;
  const expo = !!have.expo;
  const pm = existsSync(join(root, 'pnpm-lock.yaml')) ? 'pnpm' : existsSync(join(root, 'yarn.lock')) ? 'yarn' : existsSync(join(root, 'bun.lock')) || existsSync(join(root, 'bun.lockb')) ? 'bun' : 'npm';
  const line = expo ? ['npx', 'expo', 'install', ...missing] : [pm, pm === 'npm' ? 'install' : 'add', ...missing];
  if (flags['--no-install']) return console.log(`\nStill to install:\n  ${line.join(' ')}`);
  console.log(`\nInstalling ${missing.join(', ')}\n`);
  const r = spawnSync(line[0], line.slice(1), { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0) fail(`The files are in place, but installing did not work. Run it yourself:\n  ${line.join(' ')}`);
}
function report() {
  const far = remember(), top = [free, extra].filter(Boolean).map((x) => x.version).reduce((a, b) => (newer(b, a) ? b : a));
  if (!config.version || newer(top, config.version)) config.version = top;
  writeFileSync(join(root, CONFIG), JSON.stringify(config, null, 2) + '\n');
  const say = (list, word) => list.length && console.log(`${word} ${dim(list.join(', '))}`);
  console.log('');
  say(wrote, bold('Added   '));
  say(same, 'Same    ');
  say(kept, 'Kept    ');
  if (wrote.length || chosen) console.log(`\nThey are in ${bold(config.path)}.${chosen ? ' Say --path for another place.' : ''}`);
  const yours = kept.filter((f) => f !== STYLE);
  if (yours.length < kept.length) console.log(`\nYour ${STYLE} stays as it is. --style with a code writes a new one.`);
  if (yours.length) console.log(`\nYou changed ${yours.join(', ')}, so ${yours.length > 1 ? 'they were' : 'it was'} left alone.${news.length ? ` There is something new for ${news.join(', ')}.` : ''} --force replaces ${yours.length > 1 ? 'them' : 'it'}.`);
  if (!swift) hints();
  if (far) console.log(`\n${CONFIG} does not name the Pro folder, because it lies elsewhere on this computer. Say --from ${far} again next time.`);
}
// One line each, and only when it is about this project.
function hints() {
  const beside = wrote.filter((f) => /\.(web|native|ios|android)\.tsx?$/.test(f));
  if (beside.length) console.log(`\n${beside.join(', ')} ${beside.length > 1 ? 'stand' : 'stands'} in for the file of the same name in the browser or on one kind of phone. Import the plain name, the bundler picks.`);
  // The ignore list is the app's own file, so it is only said and not written.
  const pkg = json(join(root, 'package.json'), {}), lint = readdirSync(root).filter((f) => /^(eslint\.config\.|\.eslintrc|\.eslintignore$|biome\.jsonc?$)/.test(f)), rules = lint.map((f) => readFileSync(join(root, f), 'utf8')).join('\n') + JSON.stringify(pkg.eslintConfig ?? '');
  const main = lint.find((f) => f !== '.eslintignore') ?? (pkg.eslintConfig ? 'package.json' : undefined), name = config.path.split('/').pop();
  if (wrote.length && main && !rules.includes(name)) console.log(`\nYour lint rules read ${config.path} too. Put it on the ignore list${main.startsWith('eslint.config') ? ` in ${main}: { ignores: ['${config.path}/**'] }` : main.startsWith('biome') ? ` in ${main}` : ', .eslintignore'}.`);
}
const project = () => { if (!swift && !existsSync(join(root, 'package.json'))) fail('There is no app here. Run this in the folder with your package.json, or with your Xcode project.'); };

const STYLE = swift ? 'OrdinaryStyle+App.swift' : 'style.ts';
if (command === 'list') {
  const has = (i) => free.items.some((x) => x.id === i.id), shown = all.filter((x) => !x.shared), wide = (k) => Math.max(...shown.map((i) => i[k].length)) + 2;
  if (lost && flags['--from']) fail(`There are no components in ${lost}. Point --from at the unpacked ordinary-pro folder.`);
  for (const [title, pro] of [['Free', false], ['Pro', true]]) {
    console.log(`\n${bold(title)}`);
    for (const i of shown.filter((x) => !!x.pro === pro)) { const more = swift && !has(i) ? 'not in SwiftUI yet' : pro && find(i.id) ? 'ready' : ''; console.log(`  ${i.id.padEnd(wide('id'))}${more ? i.name.padEnd(wide('name')) + dim(more) : i.name}`); }
  }
  console.log('');
} else if (command === 'init') {
  project();
  add('theme');
  const s = style(flags['--style'] ?? 'solid-18-1-1-1-232322');
  if (existsSync(join(target, STYLE)) && !flags['--style']) kept.push(STYLE);
  else { delete config.files[STYLE]; writeFileSync(join(target, STYLE), s.text); wrote.push(STYLE); }
  install();
  report();
  if (swift) console.log(`\nIf Xcode does not show them, drag that folder into your project.\n\nNow put your style on the first view once:\n\n  ContentView()\n      .ordinaryStyle(.app)\n\nThen: add switch\n`);
  else console.log(`\nNow wrap your app once:\n\n  <GestureHandlerRootView style={{ flex: 1 }}>\n    <ThemeProvider theme={style}>...</ThemeProvider>\n  </GestureHandlerRootView>\n\nThen: add switch\n`);
} else if (command === 'add') {
  project();
  if (!names.length) fail('Which one? For example: add switch. See all of them with: list');
  const strange = names.filter((n) => !byName(n));
  if (strange.length) unknown(strange);
  const items = [...new Set(names.map(byName))];
  const open = items.filter((i) => find(i.id)), closed = items.filter((i) => !find(i.id));
  // What is free still arrives, even if something next to it is not.
  if (open.length) {
    open.forEach((i) => add(i.id));
    install();
    report();
    if (swift) console.log(`\nHow to use each one is at the bottom of its file.\n`);
    else console.log(`\n${open.map((i) => `import { ${i.exports.join(', ')} } from './${config.path}/${i.name}';`).join('\n')}\n`);
  }
  if (closed.length) { wall(closed); process.exitCode = 1; }
} else fail(`There is no "${command}". Try --help.`);
