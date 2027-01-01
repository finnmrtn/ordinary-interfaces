// Adds, changes and updates components in an empty project, with a library that is made newer on the way. node cli/test.mjs
import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOME = join(dirname(fileURLToPath(import.meta.url)), '..'), box = mkdtempSync(join(tmpdir(), 'ordinary-')), lib = join(box, 'lib'), app = join(box, 'app'), pro = join(box, 'pro');
let bad = 0, n = 0;
const ok = (yes, what, more = '') => { n++; if (!yes) { bad++; console.log('FAIL', what, more); } };
for (const d of ['cli', 'components']) cpSync(join(HOME, d), join(lib, d), { recursive: true });
mkdirSync(app);
const LIST = join(lib, 'components/registry.json'), registry = JSON.parse(readFileSync(LIST, 'utf8')), packages = [...new Set(registry.items.flatMap((i) => i.packages))];
writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'app', dependencies: Object.fromEntries(['react-native', ...packages].map((p) => [p, '*'])) }));
const run = (...a) => { const r = spawnSync('node', [join(lib, 'cli/index.mjs'), ...a], { cwd: app, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } }); return { code: r.status, text: r.stdout + r.stderr }; };
const has = (r, word, file) => new RegExp(`^${word} .*\\b${file.replace('.', '\\.')}`, 'm').test(r.text), at = (f) => join(app, 'components/ordinary', f), text = (f) => readFileSync(at(f), 'utf8');
const release = (version, files) => { registry.version = version; writeFileSync(LIST, JSON.stringify(registry)); for (const f of files) appendFileSync(join(lib, 'components', f), `\n// ${version}\n`); };

let r = run('init');
ok(r.code === 0 && existsSync(at('theme.tsx')) && existsSync(at('style.ts')), 'init brings the theme and the style', r.text);
r = run('add', 'stepper', 'badge');
ok(r.code === 0 && has(r, 'Added', 'Stepper.tsx') && has(r, 'Added', 'Badge.tsx'), 'add', r.text);
ok(run('update').text.includes('Everything is up to date.'), 'nothing to update');

// A shared file has changed. Whoever adds one part gets the parts that lean on it as well, though only one was named.
release('90.0.0', ['theme.tsx', 'Stepper.tsx', 'Badge.tsx']);
r = run('add', 'switch');
ok(has(r, 'Added', 'Switch.tsx') && has(r, 'Updated', 'theme.tsx') && has(r, 'Updated', 'Stepper.tsx') && has(r, 'Updated', 'Badge.tsx'), 'old parts come along with a new theme', r.text);
ok(['theme.tsx', 'Stepper.tsx', 'Badge.tsx'].every((f) => text(f).includes('// 90.0.0')), 'and are the new ones');

// What somebody changed stays, and that there is something new for it is said.
appendFileSync(at('Stepper.tsx'), '\n// mine\n');
release('91.0.0', ['theme.tsx', 'Stepper.tsx', 'Badge.tsx']);
r = run('update');
ok(r.code === 0 && has(r, 'Updated', 'Badge.tsx') && has(r, 'Kept', 'Stepper.tsx') && /something new for Stepper\.tsx/.test(r.text), 'a changed file stays, and is named', r.text);
ok(text('Stepper.tsx').includes('// mine') && !text('Stepper.tsx').includes('// 91.0.0'), 'not a letter of it is lost');
r = run('update', 'stepper', '--force');
ok(has(r, 'Updated', 'Stepper.tsx') && !text('Stepper.tsx').includes('// mine'), 'with --force it goes', r.text);
release('92.0.0', ['Badge.tsx', 'Switch.tsx']);
r = run('update', 'badge');
ok(has(r, 'Updated', 'Badge.tsx') && !text('Switch.tsx').includes('// 92.0.0'), 'only the one that was named', r.text);
r = run('update', 'slider');
ok(r.code === 1 && r.text.includes('add slider'), 'what is not there is said, with the way to get it', r.text);

// A Pro part whose folder is out of reach is named, and comes along once the way to it is said.
const one = registry.items.find((i) => i.pro && !i.shared && i.needs.every((id) => !registry.items.find((x) => x.id === id).pro));
cpSync(join(lib, 'components'), join(pro, 'components'), { recursive: true });
writeFileSync(join(pro, 'components', one.file), `import { useTheme } from './theme';\nexport const ${one.name} = () => useTheme();\n`);
r = run('add', one.id, '--from', '../pro');
ok(r.code === 0 && has(r, 'Added', one.file), 'a Pro part', r.text);
cpSync(pro, join(box, 'kept'), { recursive: true }); rmSync(pro, { recursive: true });
release('93.0.0', ['theme.tsx']);
r = run('add', 'chip');
ok(new RegExp(`${one.name} is from Ordinary Pro and leans on files that are new now`).test(r.text), 'a Pro part that stays behind is named', r.text);
r = run('update', '--from', '../kept');
ok(/Your Pro folder is 92\.0\.0, the free parts are 93\.0\.0/.test(r.text), 'an old Pro folder is named', r.text);

// A part that is newer than the command: only the Pro folder knows its name.
{ const list = join(box, 'kept/components/registry.json'), own = JSON.parse(readFileSync(list, 'utf8')); own.items.push({ ...one, id: 'newcomer', name: 'Newcomer', file: 'Newcomer.tsx', exports: ['Newcomer'] }); writeFileSync(list, JSON.stringify(own));
  writeFileSync(join(box, 'kept/components/Newcomer.tsx'), `import { useTheme } from './theme';\nexport const Newcomer = () => useTheme();\n`); }
r = run('add', 'newcomer', '--from', '../kept');
ok(r.code === 0 && has(r, 'Added', 'Newcomer.tsx') && existsSync(at('Newcomer.tsx')), 'a part only the Pro folder knows', r.text);

// Git on Windows gives every file its own line endings. Nobody has changed anything then.
for (const f of ['theme.tsx', 'Badge.tsx']) writeFileSync(at(f), text(f).replace(/\n/g, '\r\n'));
r = run('update', '--from', '../kept');
ok(!has(r, 'Kept', 'Badge.tsx') && !has(r, 'Kept', 'theme.tsx') && /up to date/.test(r.text), 'Windows line endings are no change', r.text);

// npm can't install a package. The files are there all the same, and the next update knows them.
const poor = join(box, 'poor'), none = join(box, 'none');
for (const d of [poor, none]) mkdirSync(d);
writeFileSync(join(poor, 'package.json'), '{"name":"poor","dependencies":{"react-native":"*"}}');
for (const f of ['npm', 'npm.cmd']) writeFileSync(join(none, f), f === 'npm' ? '#!/bin/sh\nexit 1\n' : '@exit /b 1\r\n', { mode: 0o755 });
const there = (...a) => { const r = spawnSync(process.execPath, [join(lib, 'cli/index.mjs'), ...a], { cwd: poor, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1', PATH: none + delimiter + process.env.PATH } }); return { code: r.status, text: r.stdout + r.stderr }; };
r = there('add', 'badge');
ok(r.code === 1 && /installing did not work/.test(r.text) && existsSync(join(poor, 'ordinary.json')), 'installing fails, what was added is noted', r.text);
r = there('update', '--no-install');
ok(r.code === 0 && /up to date/.test(r.text), 'and update works after that', r.text);

rmSync(box, { recursive: true });
console.log(bad ? `${bad} of ${n} wrong` : `${n} right`);
process.exit(bad ? 1 : 0);
