#!/usr/bin/env node
// Adds Ordinary components to a React Native project. The code is copied, not installed,
// so it belongs to the project from then on. No dependencies, nothing is sent anywhere.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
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

  --path <folder>         where they go. Default: components/ordinary
  --from <folder>         your Pro folder, for the Pro components
  --force                 also overwrite files you changed
  --no-install            only copy, install the packages yourself

Get a style code at the end of "Find your style" on the Ordinary Interfaces page.
`;

// Arguments
const FLAGS = { '--style': 1, '--path': 1, '--from': 1, '--force': 0, '--no-install': 0, '--help': 0, '-h': 0 };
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
const config = json(join(root, CONFIG), { path: 'components/ordinary', files: {} });
config.files ??= {};
if (flags['--path']) config.path = flags['--path'];
const target = resolve(root, config.path);
if (relative(root, target).startsWith('..')) fail('--path has to be inside the project.');

const free = json(join(HOME, 'registry.json'));
function pro() {
  const from = flags['--from'] ?? config.from;
  if (!from) return null;
  const at = [join(resolve(root, from), 'components'), resolve(root, from)].find((d) => existsSync(join(d, 'registry.json')));
  if (!at) { if (flags['--from']) fail(`There are no components in ${from}. Point --from at the unpacked ordinary-pro folder.`); return null; }
  return { at, ...json(join(at, 'registry.json')) };
}
const extra = pro();
// Both folders have the shared files. The newer set wins, so theme and components always fit.
const newer = (a, b) => a.split('.').map(Number).reduce((r, v, i) => r || v - (Number(b.split('.')[i]) || 0), 0) > 0;
const sets = extra ? (newer(free.version, extra.version) ? [{ at: HOME, ...free }, extra] : [extra, { at: HOME, ...free }]) : [{ at: HOME, ...free }];
const find = (id) => { for (const s of sets) { const x = s.items.find((i) => i.id === id); if (x && existsSync(join(s.at, x.file))) return { ...x, at: s.at }; } };
const byName = (word) => { const w = word.toLowerCase().replace(/\.tsx?$/, ''); return free.items.find((i) => i.id === w || i.name.toLowerCase() === w); };

const packages = new Set();
const wrote = [], same = [], kept = [];
function put(file, text) {
  const to = join(target, file);
  if (existsSync(to)) {
    const now = readFileSync(to, 'utf8');
    if (now === text) { config.files[file] = hash(text); same.push(file); return; }
    if (hash(now) !== config.files[file] && !flags['--force']) { kept.push(file); return; }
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
  put(x.file, readFileSync(join(x.at, x.file), 'utf8'));
}

// Style: button-radius-motion-icons-font-colour, for example solid-18-1-1-0-232322
const MOTION = [[[480, 1], [560, 0.9]], [[420, 0.86], [520, 0.58]], [[480, 0.7], [640, 0.42]]];
const STROKE = [1.25, 1.75, 2.5, 1.75];
const FONT = [['HostGrotesk_500Medium', '@expo-google-fonts/host-grotesk'], null, ['Nunito_500Medium', '@expo-google-fonts/nunito'], ['BricolageGrotesque_500Medium', '@expo-google-fonts/bricolage-grotesque'], ['Newsreader_500Medium', '@expo-google-fonts/newsreader'], ['JetBrainsMono_500Medium', '@expo-google-fonts/jetbrains-mono']];
function style(code) {
  const m = /^(solid|soft|line|raised)-(\d{1,2})-([0-2])-([0-3])-([0-5])-([0-9a-f]{6})$/i.exec(code);
  if (!m || +m[2] > 40) fail(`"${code}" is not a style code. It looks like solid-18-1-1-0-232322.`);
  const [, button, radius, mo, ic, fo, hex] = m;
  const lum = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const font = FONT[fo];
  const spring = ([d, z]) => `{ duration: ${d}, dampingRatio: ${z} }`;
  if (font) packages.add(font[1]).add('expo-font');
  return {
    font,
    text: `import type { Theme } from './theme';

/** Your style. Change it here and every component follows. */
export const style: Partial<Theme> = {
  accent: '#${hex.toLowerCase()}',
  onAccent: '${1.05 / (lum + 0.05) >= 4.5 ? '#ffffff' : '#1b1b1d'}',
  radius: ${+radius},
  button: '${button.toLowerCase()}',
  stroke: ${STROKE[ic]},
${font ? `  // Load it once with useFonts from ${font[1]}.\n  font: '${font[0]}',\n` : ''}  spring: ${spring(MOTION[mo][0])},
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
  writeFileSync(join(root, CONFIG), JSON.stringify(config, null, 2) + '\n');
  const say = (list, word) => list.length && console.log(`${word} ${dim(list.join(', '))}`);
  console.log('');
  say(wrote, bold('Added   '));
  say(same, 'Same    ');
  say(kept, 'Kept    ');
  if (kept.length) console.log('\nYou changed these, so they were left alone. Use --force to replace them.');
}
const project = () => { if (!existsSync(join(root, 'package.json'))) fail('There is no package.json here. Run this in the folder of your app.'); };

if (command === 'list') {
  for (const i of free.items.filter((x) => !x.shared)) console.log(`${i.id.padEnd(12)}${i.name.padEnd(14)}${i.pro ? (find(i.id) ? 'Pro, ready' : 'Pro') : 'Free'}`);
} else if (command === 'init') {
  project();
  add('theme');
  const s = style(flags['--style'] ?? 'solid-18-1-1-1-232322');
  if (existsSync(join(target, 'style.ts')) && !flags['--style']) kept.push('style.ts');
  else { delete config.files['style.ts']; writeFileSync(join(target, 'style.ts'), s.text); wrote.push('style.ts'); }
  install();
  report();
  console.log(`\nNow wrap your app once:\n\n  <GestureHandlerRootView style={{ flex: 1 }}>\n    <ThemeProvider theme={style}>...</ThemeProvider>\n  </GestureHandlerRootView>\n\nThen: add switch\n`);
} else if (command === 'add') {
  project();
  if (!names.length) fail('Which one? For example: add switch. See all of them with: list');
  const items = names.map((n) => byName(n) ?? fail(`There is no "${n}". See all of them with: list`));
  const closed = items.filter((i) => !find(i.id));
  if (closed.length) fail(`${closed.map((i) => i.name).join(', ')} ${closed.length > 1 ? 'are' : 'is'} part of Ordinary Pro.\nHave it already? Add --from with the path to your unpacked ordinary-pro folder.`);
  if (flags['--from']) config.from = flags['--from'];
  new Set(items.map((i) => i.id)).forEach((id) => add(id));
  install();
  report();
  console.log(`\n${items.map((i) => `import { ${i.exports.join(', ')} } from './${config.path}/${i.name}';`).join('\n')}\n`);
} else fail(`There is no "${command}". Try --help.`);
