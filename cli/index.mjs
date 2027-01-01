#!/usr/bin/env node
// Adds Ordinary components to a React Native or SwiftUI project. The code is copied, not installed,
// so it belongs to the project from then on. No dependencies, nothing is sent anywhere.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The checker is a command of its own: it needs no ordinary.json and none of what follows.
if (process.argv[2] === 'check') process.exit(await (await import('./check.mjs')).run(process.argv.slice(3)));

const HOME = join(dirname(fileURLToPath(import.meta.url)), '..', 'components');
const CONFIG = 'ordinary.json';
const paint = (n) => (s) => (process.stdout.isTTY && !process.env.NO_COLOR ? `\x1b[${n}m${s}\x1b[0m` : s);
const bold = paint(1), dim = paint(2);
const fail = (m) => { console.error(`\n${m}\n`); process.exit(1); };
// Git on Windows writes its own line endings into a file nobody touched. That is no change.
const even = (s) => Buffer.from(s.toString('utf8').replace(/\r\n/g, '\n'));
const hash = (s) => createHash('sha256').update(even(Buffer.from(s))).digest('hex').slice(0, 16);
const json = (f, or) => { if (!existsSync(f)) return or; try { return JSON.parse(readFileSync(f, 'utf8')); } catch (e) { fail(`${f} can't be read: ${e.message}`); } };

const HELP = `
${bold('Ordinary components')}

  init [--style <code>]   set up the theme, in your style if you have one
  add <name...>           add components, with everything they need
  update [name...]        bring what you have to the newest version. Files you changed stay
  show <name...>          what would come with it, the packages and the props. Copies nothing
  remove <name...>        take components out again, with everything nothing else needs
  list                    show what there is
  check [paths]           read your interface and say where it breaks a rule. More with check --help

  --swift                 SwiftUI. Found by itself next to an Xcode project or Package.swift
  --path <folder>         where they go. Without it, next to the components you have
  --from <folder>         your Pro folder, for the Pro components. Once is enough on this computer
  --force                 also overwrite or remove files you changed
  --no-install            only copy and name the packages, install them yourself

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
let lost, from;
function pro() {
  const said = [flags['--from'], ...(flags['--from'] ? [] : [config.from, noted()])].filter(Boolean);
  for (from of said) {
    const at = [join(resolve(root, from), 'components'), resolve(root, from)].find((d) => existsSync(join(d, 'registry.json')));
    if (at) return { ...read(at), names: json(join(at, 'registry.json')).items };
  }
  lost = said[0];
  return null;
}
// ordinary.json is shared with the team, so it never holds the way to a folder on one computer.
// A Pro folder in the project or right beside it is noted there. Where any other lies is noted beside
// the packages, in a folder that belongs to this computer and that git looks away from.
const NOTE = 'node_modules/.cache/ordinary/pro.json';
function note() {
  if (swift) return;
  let at = root;
  // The packages of a project with several apps may lie further up.
  for (let d = root; ; d = dirname(d)) { if (existsSync(join(d, 'node_modules'))) { at = d; break; } if (existsSync(join(d, '.git')) || dirname(d) === d) break; }
  return spawnSync('git', ['check-ignore', '-q', NOTE], { cwd: at }).status === 1 ? undefined : join(at, NOTE);
}
function noted() { const f = note(); try { return f && JSON.parse(readFileSync(f, 'utf8')).from; } catch { return undefined; } }
/** Writes down where the Pro folder lies. True when it could, and was not known yet. */
function jot() {
  const f = existsSync(join(root, 'package.json')) && note(), at = resolve(root, from);
  if (!f) return false;
  if (noted() === at) return;
  try { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify({ from: at }, null, 2) + '\n'); return true; } catch { return false; }
}
function remember() {
  if (lost) { if (isAbsolute(config.from ?? '')) delete config.from; return; }
  if (!from) return;
  const short = way(resolve(root, from)) || '.';
  if (!isAbsolute(short) && !short.startsWith('../../')) { config.from = short; return; }
  delete config.from;
  const done = jot();
  if (done) return `Where the Pro folder lies is noted for this computer only, in ${dirname(NOTE)}. ${CONFIG} does not name it.`;
  if (done === false) return `${CONFIG} does not name the Pro folder, because it lies elsewhere on this computer. Say --from ${from} again next time.`;
}
const extra = pro();
// A Pro folder may be newer than this command, and then it has parts whose names are not in the list here yet.
if (extra) for (const i of extra.names) if (!all.some((x) => x.id === i.id)) all.push(i);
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
  Pro    all ${main.length} components, 407 icons and 7 more skills, $99 a year or $199 once

${BUY ? `Get it: ${BUY}` : 'Pro is not on sale yet.'}
${missing.length ? '' : `Have it already? Say where you unpacked it:\n  add ${closed.map((i) => i.id).join(' ')} --from ./ordinary-pro\n`}`);
}

const packages = new Set();
const wrote = [], renewed = [], same = [], kept = [], news = [], behind = [];
function put(file, text, older) {
  const to = join(target, file), was = existsSync(to);
  if (was) {
    const now = readFileSync(to);
    if (even(now).equals(even(Buffer.from(text)))) { config.files[file] = hash(text); same.push(file); return; }
    // Changed here: it stays. If the library has something new for it since then, that is said.
    if (hash(now) !== config.files[file] && !flags['--force']) { kept.push(file); if (config.files[file] && hash(text) !== config.files[file] && !older) news.push(file); return; }
    if (older && hash(now) === config.files[file]) { same.push(file); return; }
  }
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, text);
  config.files[file] = hash(text);
  (was ? renewed : wrote).push(file);
}
/** What somebody asked for by name. The rest came along with it. Before this was written down, everything there counts. */
const asked = () => config.parts ?? all.filter((i) => !i.shared && config.files[fileOf(i)]).map((i) => i.id);
const fileOf = (i) => (swift ? free.items.find((x) => x.id === i.id)?.file : i.file);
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
/** What stood here before and leans on something that is new now comes along. An old part would ask a new one for what has moved. */
function along() {
  const list = swift ? free.items : all, files = (i) => [i.file, ...(i.also ?? [])], by = new Map(list.map((i) => [i.id, i]));
  for (let n = -1; n !== renewed.length;) {
    n = renewed.length;
    const done = new Map(), fresh = (id) => { if (!done.has(id)) { done.set(id, false); const i = by.get(id); done.set(id, !!i && (files(i).some((f) => renewed.includes(f)) || i.needs.some(fresh))); } return done.get(id); };
    for (const i of list) {
      if (seen.has(i.id) || !config.files[i.file] || !existsSync(join(target, i.file)) || !i.needs.some(fresh)) continue;
      if (find(i.id)) add(i.id);
      else if (!i.shared && !behind.includes(i.name)) behind.push(i.name);
    }
  }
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

// These have a part written for the phone. What was just installed is asked itself.
const NATIVE = /^(react-native-(svg|reanimated|worklets|gesture-handler)|expo-font)$/;
const native = (p) => NATIVE.test(p) || ['ios', 'android', 'expo-module.config.json'].some((x) => existsSync(join(root, 'node_modules', p, x)));
const and = (l) => l.join(', ').replace(/, ([^,]*)$/, ' and $1');
const manager = () => (existsSync(join(root, 'pnpm-lock.yaml')) ? 'pnpm' : existsSync(join(root, 'yarn.lock')) ? 'yarn' : existsSync(join(root, 'bun.lock')) || existsSync(join(root, 'bun.lockb')) ? 'bun' : 'npm');
/** An install writes package.json anew. Only what it brought goes into the old text, so the rest of the file stays as it was. */
function tidy(file, was) {
  const now = existsSync(file) ? readFileSync(file, 'utf8') : was;
  if (now === was) return;
  const indent = /^[ \t]+(?=")/m.exec(was)?.[0] ?? '  ', line = was.includes('\r\n') ? '\r\n' : '\n', end = /\s*$/.exec(was)[0];
  try {
    const next = JSON.parse(now), same = (x) => JSON.stringify(x) === JSON.stringify(next);
    let text = was;
    for (const k of ['dependencies', 'devDependencies']) if (next[k]) text = text.replace(new RegExp(`("${k}"\\s*:\\s*)\\{[^{}]*\\}`), (_, head) => head + JSON.stringify(next[k], null, indent).replace(/\n/g, `${line}${indent}`));
    if (!same(JSON.parse(text))) text = JSON.stringify(next, null, indent).replace(/\n/g, line) + end;
    if (text !== now) writeFileSync(file, text);
  } catch { /* Not ours to mend. */ }
}
function install() {
  if (!packages.size) return;
  const pkg = json(join(root, 'package.json'));
  const have = { ...pkg.dependencies, ...pkg.devDependencies };
  const missing = [...packages].filter((p) => !have[p]);
  if (!missing.length) return;
  const expo = !!have.expo;
  const pm = manager();
  const line = expo ? ['npx', 'expo', 'install', ...missing] : [pm, pm === 'npm' ? 'install' : 'add', ...missing];
  if (flags['--no-install']) {
    const deep = missing.filter(native);
    return console.log(`\nStill to install:\n  ${line.join(' ')}${deep.length ? `\nWith native code: ${deep.join(', ')}` : ''}`);
  }
  console.log(`\nInstalling ${missing.join(', ')}\n`);
  const files = ['package.json', 'app.json'].map((f) => join(root, f)).filter(existsSync).map((f) => [f, readFileSync(f, 'utf8')]);
  const r = spawnSync(line[0], line.slice(1), { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
  for (const [f, was] of files) tidy(f, was);
  if (r.status !== 0) { store(); fail(`The files are in place, but installing did not work. Run it yourself:\n  ${line.join(' ')}`); }
  const deep = missing.filter(native);
  if (deep.length) rebuild = `${bold(`${and(deep)} ${deep.length > 1 ? 'have' : 'has'} native code, so the app has to be built anew`)}, for every phone and for the stores. A reload or an update over the air is not enough.${expo ? ' Only Expo Go has it already.' : ''}`;
}
let rebuild;
const write = () => writeFileSync(join(root, CONFIG), JSON.stringify(config, null, 2) + '\n');
/** Notes what is in the project now. Also when npm could not install: the files are there, and the next update has to know them. */
function store() {
  const far = remember(), top = [free, extra].filter(Boolean).map((x) => x.version).reduce((a, b) => (newer(b, a) ? b : a));
  if (!config.version || newer(top, config.version)) config.version = top;
  write();
  return far;
}
function report() {
  const far = store();
  const say = (list, word) => list.length && console.log(`${word} ${dim(list.join(', '))}`);
  console.log('');
  say(wrote, bold('Added   '));
  say(renewed, bold('Updated '));
  if (command === 'update') { if (same.length) console.log(`Same     ${dim(`${same.length} file${same.length > 1 ? 's' : ''}`)}`); } else say(same, 'Same    ');
  say(kept, 'Kept    ');
  if (wrote.length || renewed.length || chosen) console.log(`\nThey are in ${bold(config.path)}.${chosen ? ' Say --path for another place.' : ''}`);
  const yours = kept.filter((f) => f !== STYLE);
  if (yours.length < kept.length) console.log(`\nYour ${STYLE} stays as it is. --style with a code writes a new one.`);
  if (yours.length) console.log(`\nYou changed ${yours.join(', ')}, so ${yours.length > 1 ? 'they were' : 'it was'} left alone.${news.length ? ` There is something new for ${news.join(', ')}.` : ''} --force replaces ${yours.length > 1 ? 'them' : 'it'}.`);
  if (behind.length) console.log(`\n${and(behind)} ${behind.length > 1 ? 'are' : 'is'} from Ordinary Pro and ${behind.length > 1 ? 'lean' : 'leans'} on files that are new now. Say where the Pro folder is, and ${behind.length > 1 ? 'they come' : 'it comes'} along:\n  update --from ./ordinary-pro`);
  if (extra && newer(free.version, extra.version)) console.log(`\nYour Pro folder is ${extra.version}, the free parts are ${free.version}. Download the new one where you got it, so that both fit.`);
  if (rebuild) console.log(`\n${rebuild}`);
  if (!swift) hints();
  if (far) console.log(`\n${far}`);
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

// What a part takes, read from its own file. So it is always the truth, for the Pro ones too.
/** Cuts at these signs, but never inside brackets, words or comments. */
function cut(s, at) {
  const out = [], open = []; let from = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '/' && s[i + 1] === '*') { i = s.indexOf('*/', i + 2) + 1; if (i < 1) break; }
    else if (c === '/' && s[i + 1] === '/') { i = s.indexOf('\n', i); if (i < 0) break; }
    else if (/['"`]/.test(c)) { for (i++; i < s.length && s[i] !== c; i++) if (s[i] === '\\') i++; }
    // List<Item> is a bracket, n < 0 is none.
    else if (/[([{]/.test(c) || (c === '<' && /\w/.test(s[i - 1] ?? 'a') && /[\w'{([]/.test(s[i + 1]))) open.push(c);
    else if (/[)\]}]/.test(c) || (c === '>' && s[i - 1] !== '=' && (open.at(-1) === '<' || !/\s/.test(s[i - 1] ?? '')))) { if (!open.length) return [...out, s.slice(from, i)]; open.pop(); }
    if (!open.length && at.includes(c)) { out.push(s.slice(from, i)); from = i + 1; }
  }
  return [...out, s.slice(from)];
}
/** From this sign on to the one that closes it. */
const inside = (s, i) => cut(s.slice(i + 1), '\0')[0];
const flat = (s) => s.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '').replace(/\s+/g, ' ').trim();
const texts = new Map();
const source = (f) => { if (!texts.has(f)) texts.set(f, existsSync(f) ? readFileSync(f, 'utf8') : ''); return texts.get(f); };
/** A type by its name, also when it comes from the file next to it. */
function typeOf(f, name) {
  const s = source(f), m = new RegExp(`^(?:export )?(?:type ${name}(?:<[^\\n]*?>)?\\s*=\\s*|interface ${name}(?=\\s*\\{))`, 'm').exec(s);
  if (m) return { f, t: cut(s.slice(m.index + m[0].length), ';')[0] };
  for (const [, list, to] of s.matchAll(/import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*'\.\/([\w.]+)'/g)) { const real = new RegExp(`(?:([\\w$]+) as )?\\b${name}\\b(?! as)`).exec(list); if (!real) continue; const next = ['.tsx', '.ts'].map((e) => join(dirname(f), to + e)).find(existsSync); if (next && next !== f) return typeOf(next, real[1] ?? name); }
}
/** Every prop of a type, and the names of those that are not ours to list. */
function propsOf(f, text, more) {
  const t = text.trim().replace(/^[&|]\s*/, ''), all = cut(t, '&').filter((x) => x.trim()), any = cut(t, '|').filter((x) => x.trim());
  const join_ = (list) => { const got = new Map(); for (const x of list.flat()) got.set(x.name, x); return [...got.values()]; };
  if (all.length > 1) return join_(all.map((x) => propsOf(f, x, more)));
  // Either this or that: all of them, and which ones go together stands in the file.
  if (any.length > 1) { const each = any.map((x) => propsOf(f, x, more)), n = (k) => each.filter((l) => l.some((x) => x.name === k)).length; return join_(each).map((x) => (n(x.name) < each.length ? { ...x, may: true } : x)); }
  if (t[0] === '(') return propsOf(f, inside(t, 0), more);
  if (t[0] === '{') return cut(inside(t, 0), ';').flatMap((x) => { const said = [...x.matchAll(/\/\*[\s*]*([\s\S]*?)\s*\*\//g)].map((m) => m[1].replace(/\s*\n\s*\*?\s*/g, ' ')).join(' '), m = /^(?:readonly )?([\w$]+)(\??)\s*:\s*([\s\S]+)$/.exec(flat(x)); return m ? [{ name: m[1], may: !!m[2], type: m[3], said, f }] : []; });
  const m = /^(Omit|Pick|Partial)</.exec(t);
  if (m) { const [of, which = ''] = cut(inside(t, m[0].length - 1), ','), names_ = [...which.matchAll(/'([^']+)'/g)].map((x) => x[1]).concat(/keyof Fit/.test(which) ? ['testID', 'accessibilityHint'] : []); return propsOf(f, of, more).filter((x) => m[1] === 'Partial' || names_.includes(x.name) === (m[1] === 'Pick')).map((x) => (m[1] === 'Partial' ? { ...x, may: true } : x)); }
  const own = /^[\w$]+(<[^{]*>)?$/.test(t) && typeOf(f, t.replace(/<.*/s, ''));
  if (own) return propsOf(own.f, own.t, more);
  if (t && t !== 'Fit') more.add(t);
  return [];
}
/** One component of a file: what it is, its props, and what each one is without a word. */
function read1(f, name) {
  const s = source(f), m = new RegExp(`^export (?:function ${name}\\s*(?:<[^(]*>)?\\(|const ${name}\\s*=\\s*(?:memo|forwardRef)\\b)`, 'm').exec(s);
  if (!m) return;
  const above = /\/\*\*[\s*]*((?:(?!\*\/)[\s\S])*?)\s*\*\/\s*$/.exec(s.slice(0, m.index))?.[1].replace(/\s*\n\s*\*?\s*/g, ' '), ref = /forwardRef$/.test(m[0]), more = new Set();
  const open = ref ? s.indexOf('(', s.indexOf('{', s.indexOf('(', m.index + m[0].length)) - 3) : m.index + m[0].length - 1, args = inside(s, open), given = args.trim()[0] === '{' ? inside(args, args.indexOf('{')) : '';
  const type = ref ? cut(inside(s, s.indexOf('<', m.index)), ',')[1] : cut((given ? args.slice(args.indexOf('}', args.indexOf(given) + given.length) + 1) : args.replace(/^\s*[\w$]+/, '')).replace(/^\s*:/, ''), ',=')[0];
  // Some take them apart in their first line.
  const later = given || !/^\s*[\w$]+\s*:/.test(args) ? '' : (/^\)[^{\n]*\{\s*const (?=\{)/.exec(s.slice(open + args.length + 1)) ? inside(s, s.indexOf('{', s.indexOf('const ', open + args.length))) : '');
  const without = new Map(cut(given || later, ',').map((x) => /^([\w$]+)(?:\s*:\s*[\w$]+)?\s*=\s*([\s\S]+)$/.exec(flat(x))).filter(Boolean).map((x) => [x[1], x[2]]));
  return { name, above, props: type ? propsOf(f, type, more).map((x) => ({ ...x, without: without.get(x.name) })) : [], more: [...more], f };
}
/** The types the props speak of, each one once: Option = { id: string; label: string }. */
function spoken(f, props) {
  const got = new Map(), look = (at, text) => { for (const [n] of text.matchAll(/\b[A-Z]\w+\b/g)) { if (got.has(n)) continue; const t = typeOf(at, n); if (!t) continue; const own = /^Theme\['(\w+)'\]$/.exec(flat(t.t)), th = own && typeOf(t.f, 'Theme'), one = (th && new RegExp(`^\\s*${own[1]}:.*? as ([^,\\n]+),`, 'm').exec(source(th.f))?.[1]) || flat(t.t); got.set(n, one); look(t.f, one); } };
  for (const p of props) look(p.f ?? f, p.type);
  return [...got];
}
function show(item) {
  const have = find(item.id), list = swift ? free.items : all, by = (id) => find(id) ?? list.find((x) => x.id === id), came = [], packs = new Set(), done = new Set();
  const go = (id) => { const x = by(id); if (!x || done.has(id)) return; done.add(id); x.needs.forEach(go); x.packages.forEach((p) => packs.add(p)); came.push(...[x.file, ...(x.also ?? [])]); };
  go(item.id);
  console.log(`\n${bold(item.name)}, ${item.pro ? 'Pro' : 'free'}`);
  if (!came.length) return console.log(`There is no SwiftUI version of it yet.\n`);
  const file = have && join(have.at, have.file), code = have && !swift ? [...new Set([item.name, ...have.exports.filter((x) => /^[A-Z][a-z]/.test(x))])].map((n) => read1(file, n)).filter(Boolean) : [];
  if (code[0]?.above) console.log(code[0].above);
  const own = [by(item.id).file, ...(by(item.id).also ?? [])], there = came.filter((f) => existsSync(join(target, f))), fresh = came.filter((f) => !there.includes(f));
  console.log(`\nFiles, for ${config.path}. Nothing was copied.`);
  if (fresh.length) console.log(`  would come   ${[...own.filter((f) => fresh.includes(f)), ...fresh.filter((f) => !own.includes(f)).sort()].join(', ')}`);
  if (there.length) console.log(`  there        ${there.sort().join(', ')}`);
  if (packs.size) {
    const pkg = json(join(root, 'package.json'), {}), has = { ...pkg.dependencies, ...pkg.devDependencies }, missing = [...packs].filter((p) => !has[p]), in_ = [...packs].filter((p) => has[p]);
    console.log('\nPackages');
    if (missing.length) console.log(`  would come   ${missing.join(', ')}${missing.some(native) ? `\n               with native code: ${missing.filter(native).join(', ')}. The app has to be built anew for ${missing.filter(native).length > 1 ? 'them' : 'it'}` : ''}`);
    if (in_.length) console.log(`  there        ${in_.join(', ')}`);
  }
  if (!have) return console.log(`\nIts props stand in its file, in the Pro folder${lost ? `, and there are no components in ${lost}` : ''}. Say where that is: show ${item.id} --from ./ordinary-pro\n`);
  if (swift) { const s = source(file), i = s.lastIndexOf('#Preview'); console.log(i < 0 ? '' : `\nHow to use it\n${s.slice(i).trim().split('\n').slice(1, -1).join('\n')}\n`); return; }
  for (const c of code) {
    const wide = Math.min(20, Math.max(0, ...c.props.map((p) => p.name.length + 1))) + 2, lines = [...c.props.filter((p) => !p.may), ...c.props.filter((p) => p.may)];
    if (c !== code[0] && !c.props.length) continue;
    console.log(`\n${c === code[0] ? 'Props' : bold(c.name) + (c.above ? `: ${c.above}` : '')}`);
    for (const p of lines) console.log(`  ${(p.name + (p.may ? '?' : '')).padEnd(wide)}${p.type}${p.without !== undefined ? `, without it ${p.without}` : ''}${p.said ? dim(`  ${p.said}`) : ''}`);
    if (c.more.length) console.log(`  and what ${c.more.join(', ')} has`);
  }
  const types = spoken(file, code.flatMap((c) => c.props));
  if (types.length) console.log(`\nTypes\n${types.map(([n, t]) => `  ${n} = ${t}`).join('\n')}`);
  console.log(`\nimport { ${have.exports.join(', ')} } from './${config.path}/${have.name}';\n`);
}

// Taking parts out again.
const stem = (f) => f.replace(/(\.(web|native|ios|android))?\.[cm]?[jt]sx?$/, '');
const imports = (s) => [...s.matchAll(/(?:\bfrom|\bimport|\brequire\(|\bimport\(|\bmock\()\s*['"]([^'"\n]+)['"]/g)].map((m) => ({ to: m[1], line: s.slice(0, m.index).split('\n').length }));
function remove(items) {
  const files = [...new Set([...Object.keys(config.files), ...(existsSync(target) ? readdirSync(target) : [])])].filter((f) => existsSync(join(target, f)) && statSync(join(target, f)).isFile());
  const partOf = new Map(all.flatMap((i) => [fileOf(i), ...(i.also ?? [])].filter(Boolean).map((f) => [f, i]))), ownOf = (i) => files.filter((f) => stem(f) === stem(fileOf(i) ?? '\0'));
  const here = all.filter((i) => !i.shared && ownOf(i).length), away = items.filter((i) => !here.includes(i));
  if (away.length === items.length) fail(`${and(away.map((i) => i.name))} ${away.length > 1 ? 'are' : 'is'} not in ${config.path}. ${here.length ? `There ${here.length > 1 ? 'are' : 'is'} ${here.map((i) => i.id).join(', ')}.` : 'There are no components.'}`);
  items = items.filter((i) => here.includes(i));
  // Which file leans on which, read from the files themselves, because somebody may have changed them.
  const leans = new Map(files.map((f) => {
    if (swift) return [f, (free.items.find((x) => x.file === f)?.needs ?? []).map((id) => free.items.find((x) => x.id === id)?.file).filter((x) => files.includes(x))];
    if (!/\.[cm]?[jt]sx?$/.test(f)) return [f, []];
    const to = imports(readFileSync(join(target, f), 'utf8')).filter((x) => x.to.startsWith('./')).map((x) => x.to.slice(2));
    return [f, files.filter((g) => to.some((x) => x === g || stem(x) === stem(g)))];
  }));
  const reach = (list) => { const got = new Set(), go = (f) => { if (got.has(f)) return; got.add(f); leans.get(f).forEach(go); }; [...list].forEach(go); return got; };
  // Where the app itself asks for one of these files, and for which packages.
  const used = new Map(), wants = new Set(), folder = config.path.split('/').pop();
  (function walk(d) {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const at = join(d, e.name);
      if (e.isDirectory()) { if (!/^(\..*|node_modules|ios|android|Pods|build|dist|coverage)$/.test(e.name) || (swift && /^(ios|build)$/.test(e.name))) walk(at); continue; }
      if (!(swift ? /\.swift$/ : /\.([cm]?[jt]sx?|mdx)$/).test(e.name) || (dirname(at) === target && config.files[e.name])) continue;
      const s = readFileSync(at, 'utf8'), hit = (f, line) => { if (!used.has(f)) used.set(f, []); used.get(f).push(`${way(at)}:${line}`); };
      if (swift) { for (const f of files) { const m = new RegExp(`\\b${f.replace(/\.swift$/, '').replace(/\W/g, '.')}`).exec(s); if (m && partOf.has(f)) hit(f, s.slice(0, m.index).split('\n').length); } continue; }
      for (const { to, line } of imports(s)) {
        const near = to.startsWith('.') ? way(resolve(d, to)) : to, deep = near.startsWith(`${config.path}/`) ? near.slice(config.path.length + 1) : !to.startsWith('.') && new RegExp(`(^|/)${folder.replace(/\W/g, '\\$&')}/([\\w./-]+)$`).exec(to)?.[2];
        if (deep) for (const f of files) { if (stem(f) === stem(deep)) hit(f, line); } else wants.add(to);
      }
    }
  })(root);
  const own = new Set(items.flatMap(ownOf)), still = items.filter((i) => ownOf(i).some((f) => used.has(f)));
  if (still.length && !flags['--force']) fail(`${still.map((i) => { const at = [...new Set(ownOf(i).flatMap((f) => used.get(f) ?? []))]; return `${i.name} is still used in ${at.slice(0, 6).join(', ')}${at.length > 6 ? ` and ${at.length - 6} more` : ''}.`; }).join('\n')}\nNothing was removed. Take ${still.length > 1 ? 'them' : 'it'} out there first. --force removes ${still.length > 1 ? 'them' : 'it'} all the same.`);
  const wanted = asked().filter((id) => !items.some((i) => i.id === id)), may = reach(own), why = new Map();
  for (const f of may) {
    const part = partOf.get(f);
    if (!flags['--force'] && hash(readFileSync(join(target, f))) !== config.files[f]) why.set(f, 'you changed it');
    else if (own.has(f)) continue;
    else if (f === STYLE || part?.id === 'theme') why.set(f, '');
    else if (part && !part.shared && wanted.includes(part.id)) why.set(f, 'you asked for it by name');
    else if (used.has(f)) why.set(f, `${used.get(f)[0]} uses it`);
  }
  const stay = reach([...files.filter((f) => !may.has(f)), ...why.keys()]), go = [...may].filter((f) => !stay.has(f));
  for (const f of may) if (stay.has(f) && !why.has(f) && partOf.get(f) && !partOf.get(f).shared) why.set(f, `${and([...stay].filter((g) => g !== f && leans.get(g).includes(f)).map((g) => stem(g)).sort().slice(0, 4))} needs it`);
  const packs = (list) => new Set(list.flatMap((f) => (/\.[cm]?[jt]sx?$/.test(f) ? imports(readFileSync(join(target, f), 'utf8')).map((x) => x.to) : []))), left = new Set([...packs([...stay]), ...[...stay].flatMap((f) => partOf.get(f)?.packages ?? [])]), pkg = json(join(root, 'package.json'), {}), has = { ...pkg.dependencies, ...pkg.devDependencies };
  // Another package may lean on it as well.
  const under = (p) => Object.keys(has).some((x) => { const y = json(join(root, 'node_modules', x, 'package.json'), {}); return { ...y.dependencies, ...y.peerDependencies }[p]; });
  const idle = [...packs(go)].filter((p) => has[p] && !left.has(p) && ![...wants].some((x) => x === p || x.startsWith(`${p}/`)) && !under(p));
  for (const f of go) { rmSync(join(target, f)); delete config.files[f]; }
  // Lines of files that somebody took out by hand.
  for (const i of items) for (const f of [fileOf(i), ...(i.also ?? [])]) if (f && !existsSync(join(target, f))) delete config.files[f];
  config.parts = wanted;
  write();
  console.log('');
  if (go.length) console.log(`${bold('Removed ')} ${dim(go.sort().join(', '))}`);
  const kept_ = [...why].filter(([, w]) => w);
  if (kept_.length) console.log(`Stays    ${kept_.map(([f, w]) => `${f} (${w})`).join(', ')}`);
  const mine = kept_.filter(([, w]) => w === 'you changed it');
  if (mine.length) console.log(`\nYou changed ${and(mine.map((x) => x[0]))}, so ${mine.length > 1 ? 'they stay' : 'it stays'} with everything ${mine.length > 1 ? 'they need' : 'it needs'}. --force removes ${mine.length > 1 ? 'them' : 'it'} too.`);
  if (away.length) console.log(`\n${and(away.map((i) => i.name))} ${away.length > 1 ? 'were' : 'was'} not here.`);
  if (idle.length) { const pm = manager(); console.log(`\nNothing asks for ${and(idle)} any more. If you agree:\n  ${pm} ${pm === 'npm' ? 'uninstall' : 'remove'} ${idle.join(' ')}`); }
  if (![...stay].some((f) => partOf.get(f) && !partOf.get(f).shared) && go.length) console.log(`\nOnly the theme is left in ${config.path}.`);
  console.log('');
}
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
    config.parts = [...new Set([...asked(), ...open.map((i) => i.id)])];
    open.forEach((i) => add(i.id));
    along();
    install();
    report();
    if (swift) console.log(`\nHow to use each one is at the bottom of its file.\n`);
    else console.log(`\n${open.map((i) => `import { ${i.exports.join(', ')} } from './${config.path}/${i.name}';`).join('\n')}\n`);
  }
  if (closed.length) { wall(closed); process.exitCode = 1; }
} else if (command === 'update') {
  project();
  if (!saved) fail(`There is no ${CONFIG} here, so nothing was added yet.`);
  const strange = names.filter((n) => !byName(n));
  if (strange.length) unknown(strange);
  if (lost && flags['--from']) fail(`There are no components in ${lost}. Point --from at the unpacked ordinary-pro folder.`);
  const there = (i) => config.files[fileOf(i)] && existsSync(join(target, fileOf(i))), items = names.length ? [...new Set(names.map(byName))] : all.filter((i) => !i.shared && there(i)), away = items.filter((i) => !there(i));
  if (away.length) fail(`${and(away.map((i) => i.name))} ${away.length > 1 ? 'are' : 'is'} not in ${config.path}. Get ${away.length > 1 ? 'them' : 'it'} with: add ${away.map((i) => i.id).join(' ')}`);
  add('theme');
  for (const i of items) if (find(i.id)) add(i.id); else behind.push(i.name);
  along();
  install();
  report();
  if (!wrote.length && !renewed.length && !kept.some((f) => f !== STYLE)) console.log('\nEverything is up to date.');
  console.log('');
} else if (command === 'show') {
  if (!names.length) fail('Which one? For example: show switch. See all of them with: list');
  const strange = names.filter((n) => !byName(n));
  if (strange.length) unknown(strange);
  if (lost && flags['--from']) fail(`There are no components in ${lost}. Point --from at the unpacked ordinary-pro folder.`);
  if (flags['--from'] && extra) jot();
  for (const i of new Set(names.map(byName))) show(i);
} else if (command === 'remove') {
  project();
  if (!names.length) fail('Which one? For example: remove switch');
  if (!saved) fail(`There is no ${CONFIG} here, so nothing was added yet.`);
  const strange = names.filter((n) => !byName(n));
  if (strange.length) unknown(strange);
  remove([...new Set(names.map(byName))]);
} else fail(`There is no "${command}". Try --help.`);
