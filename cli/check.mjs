// ordinary check: reads the code of an interface and says, with a number, where it breaks one of our rules.
// No dependencies, no config, nothing is sent anywhere. The rules stand in check/web.mjs, native.mjs and swift.mjs.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import native from './check/native.mjs';
import { KINDS, project as build } from './check/read.mjs';
import swift from './check/swift.mjs';
import { place } from './check/tools.mjs';
import web from './check/web.mjs';

export const PLATFORMS = [
  { name: 'React Native', rules: native, takes: (doc) => doc.native },
  { name: 'SwiftUI', rules: swift, takes: (doc) => doc.kind === 'swift' },
  { name: 'Web', rules: web, takes: (doc) => doc.web },
];
const HELP = `
ordinary check

  check [paths]           read the interface here, or only in these files and folders

  --changed [ref]         only what differs from the last commit, or from a branch: --changed main
  --only <id,id>          only these rules
  --all                   every finding, also when a file has many of one kind
  --json                  the same for a machine
  --rules                 what it can check, and how to silence one line

It ends with 1 when something has to be fixed, with 2 when it could not run, otherwise with 0.
`;

// ---- Which files
const DIRS = /(^|\/)(node_modules|bower_components|jspm_packages|build|dist|out|coverage|vendor|vendored|third[-_]?party|Pods|Carthage|DerivedData|SourcePackages|fixtures|tests?|specs?|e2e|cypress|playwright|storybook|__\w+__|[\w ]*(UI)?Tests|\.[^/]+)\//;
const FILES = /(\.(min|bundle|test|tests|spec|e2e|stories|story|generated|gen|g|pb|cy|d)\.\w+|(Tests?|Spec|Mocks?)\.swift|^\.[^/]*)$/;
const MADE = /@generated\b|\bdo not (edit|modify)\b|\bauto-?generated\b|\bautomatically generated\b/i;
const FACTS = /(^|\/)(package\.json|tailwind\.config\.\w+)$/;
const kind = (f) => KINDS[f.slice(f.lastIndexOf('.') + 1).toLowerCase()];
const slash = (p) => (sep === '\\' ? p.replace(/\\/g, '/') : p);
const git = (cwd, ...args) => { const r = spawnSync('git', ['-c', 'core.quotePath=false', ...args], { cwd, encoding: 'utf8', maxBuffer: 1 << 29 }); return r.status === 0 ? r.stdout : undefined; };
const isDir = (p) => { try { return statSync(p).isDirectory(); } catch { return false; } };

/** Every file of ours below a folder, as paths from there. Git knows best what is ignored. */
function walk(dir) {
  const said = git(dir, 'ls-files', '-co', '--exclude-standard', '-z');
  if (said !== undefined) return [...new Set(said.split('\0'))].filter(Boolean);
  const out = [];
  const go = (at) => {
    let all;
    try { all = readdirSync(join(dir, at), { withFileTypes: true }); } catch { return; }
    for (const f of all) { const p = at ? `${at}/${f.name}` : f.name; if (f.isDirectory()) { if (!DIRS.test(`${f.name}/`)) go(p); } else if (f.isFile()) out.push(p); }
  };
  go('');
  return out;
}
const ours = (path) => (kind(path) && !DIRS.test(path) && !FILES.test(basename(path))) || (FACTS.test(path) && !/(^|\/)node_modules\//.test(path));
/** Where the project begins: the folder with the workspaces, or the nearest package.json. */
function home(from) {
  let at = from, near;
  for (let d = from; ; d = dirname(d)) {
    const pkg = join(d, 'package.json');
    if (existsSync(pkg)) { near ??= d; let w; try { w = JSON.parse(readFileSync(pkg, 'utf8')).workspaces; } catch { /* not ours to judge */ } if (w || existsSync(join(d, 'pnpm-workspace.yaml'))) { near = d; break; } }
    if (existsSync(join(d, '.git')) || dirname(d) === d || d === homedir()) break;
  }
  return near ?? at;
}
function text(file) {
  try { const s = statSync(file); if (!s.isFile() || s.size > 2_000_000) return null; const t = readFileSync(file, 'utf8'); return t.includes('\0') ? null : t; } catch { return null; }
}
const made = (path, t) => MADE.test(t.slice(0, 600)) || (/\.(m?js|cjs|css)$/.test(path) && t.length > 5000 && t.length / t.split('\n').length > 300);

/** Lines that differ: path → [[from, to]], or true for a new file. A line taken out counts as the gap between two. */
function changes(root, ref) {
  const top = git(root, 'rev-parse', '--show-toplevel')?.trim();
  if (!top) throw new Error('--changed needs a git repository, and this is none.');
  let base = git(root, 'rev-parse', '-q', '--verify', 'HEAD^{commit}')?.trim();
  if (ref) {
    if (!git(root, 'rev-parse', '-q', '--verify', `${ref}^{commit}`)) throw new Error(`Git knows no "${ref}".`);
    base = git(root, 'merge-base', ref, 'HEAD')?.trim() ?? ref;
  }
  const map = new Map();
  for (const f of (git(top, 'ls-files', '-o', '--exclude-standard', '-z') ?? '').split('\0').filter(Boolean)) map.set(join(top, f), true);
  if (!base) { for (const f of (git(top, 'ls-files', '-z') ?? '').split('\0').filter(Boolean)) map.set(join(top, f), true); return map; }
  const diff = (git(top, 'diff', '--unified=0', '--no-color', '--no-ext-diff', '--no-textconv', '--no-renames', '--src-prefix=a/', '--dst-prefix=b/', base) ?? '').split('\n');
  let list;
  for (let i = 0; i < diff.length; i++) {
    if (diff[i].startsWith('+++ ')) { const p = diff[i].slice(4).replace(/\t$/, ''); list = []; if (p.startsWith('b/')) map.set(join(top, p.slice(2)), list); continue; }
    const m = /^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(diff[i]);
    if (!m) continue;
    const out = +(m[1] ?? 1), at = +m[2], n = +(m[3] ?? 1);
    list?.push(n ? [at, at + n - 1] : [at + 0.5, at + 0.5]);
    i += out + n; // what stands in a diff may look like a header
    while (diff[i + 1]?.startsWith('\\')) i++;
  }
  return map;
}
/** The lines a finding belongs to: all of the tag it points at, or a view with its modifiers. */
function span(doc, f) {
  const out = [[f.at, f.at], ...(f.also ?? []).map((a) => [a, a])];
  if (doc.kind === 'swift') { const v = doc.views.find((x) => x.at === f.at); if (v) out.push([v.at, v.closures[0]?.at ?? v.headEnd ?? v.at], ...v.modifiers.map((m) => [m.at, m.closures[0]?.at ?? m.end])); }
  const t = doc.tags.find((x) => x.at === f.at);
  if (t) out.push([t.at, t.openEnd]);
  for (const r of doc.rules) for (const d of r.decls) if (d.at === f.at) out.push([d.at, d.end]);
  return out.map((r) => r.map((at) => place(doc.lines, at).line));
}

// ---- What may not be said
/** Lines where somebody wrote `ordinary-ignore <id>`: that line, and the next one with code on it. */
function silent(doc) {
  const map = new Map();
  if (!doc.text.includes('ordinary-ignore')) return map;
  const blank = (n) => { const a = doc.lines[n - 1], code = doc.code.slice(a, doc.lines[n] ?? doc.text.length); return a !== undefined && a < doc.text.length && /^[\s{}]*$/.test(code) && doc.comments.some((c) => c.at < (doc.lines[n] ?? Infinity) && c.end > a); };
  for (const c of doc.comments) {
    const m = /ordinary-ignore\s+([\w-]+(?:\s*,\s*[\w-]+)*)/.exec(doc.text.slice(c.at, c.end));
    if (!m) continue;
    const on = [], last = place(doc.lines, c.end - 1).line;
    for (let n = place(doc.lines, c.at).line; n <= last; n++) on.push(n);
    let next = last + 1;
    while (blank(next)) next++;
    for (const n of [...on, next]) for (const id of m[1].split(/\s*,\s*/)) map.set(`${n} ${id}`, true);
  }
  return map;
}
/** A preview is no screen anybody uses. */
const preview = (doc, at) => doc.kind === 'swift' && (doc.views.some((v) => v.name === '#Preview' && at >= v.at && at < v.end) || doc.types.some((t) => t.conforms.includes('PreviewProvider') && at >= t.at && at < t.end));

/** Runs the rules over a project and says what they found. `strict`: a rule that breaks is an error, for the tests. */
export function judge(project, { only, scope = () => true, changed, strict } = {}) {
  const found = [], docs = project.docs.filter(scope), failed = new Set();
  const pick = PLATFORMS.map((p) => ({ ...p, rules: p.rules.filter((r) => !only || only.includes(r.id)) })), whole = pick.some((p) => p.rules.some((r) => r.whole));
  const note = (doc, rule, f) => {
    if (!(f.at >= 0 && f.at <= doc.text.length)) throw new Error(`${rule.id} names no place`);
    if (!found.some((x) => x.doc === doc && x.rule.id === rule.id && x.f.at === f.at)) found.push({ doc, rule, f });
  };
  const attempt = (doc, what) => { try { what(); } catch (e) { if (strict) throw e; if (doc) failed.add(doc); } };
  const keep = () => {
    for (const x of found) {
      if (x.done) continue;
      const { doc, rule, f } = x, at = place(doc.lines, f.at);
      x.done = true;
      x.quiet = silent(doc).has(`${at.line} ${rule.id}`) || preview(doc, f.at);
      if (!x.quiet && changed) { const c = changed(doc); x.quiet = c !== true && !(c && span(doc, f).some(([a, b]) => c.some(([p, q]) => p <= b && q >= a))); }
      Object.assign(x, at);
    }
  };
  for (const doc of docs) {
    if (doc.got && doc.failed) { failed.add(doc); continue; }
    for (const p of pick) if (p.rules.length) attempt(doc, () => { if (p.takes(doc)) for (const r of p.rules) if (r.find) attempt(doc, () => { for (const f of r.find(doc, project) ?? []) note(doc, r, f); }); });
    keep();
    if (!whole) doc.drop();
  }
  if (whole) for (const p of pick) for (const r of p.rules) if (r.whole) attempt(null, () => { for (const f of r.whole(project) ?? []) if (scope(f.doc) && p.takes(f.doc)) note(f.doc, r, f); });
  keep();
  const findings = found.filter((x) => !x.quiet).map(({ doc, rule, f, line, column }) => ({ file: doc.path, line, column, id: rule.id, must: rule.must, say: f.say, fix: f.fix ?? null, skill: rule.skill }));
  return { files: docs.length, skipped: failed.size, findings: order(findings) };
}
/** Files with something to fix first. In each the same. */
function order(list) {
  const heavy = new Set(list.filter((f) => f.must).map((f) => f.file));
  return list.sort((a, b) => heavy.has(b.file) - heavy.has(a.file) || (a.file < b.file ? -1 : a.file > b.file ? 1 : b.must - a.must || a.line - b.line || a.column - b.column || (a.id < b.id ? -1 : 1)));
}

/**
 * Checks what lies on the disk. { paths, changed: true or a ref, only: [id] } → { files, skipped, findings, ms }.
 * Throws with a sentence for people when it cannot run.
 */
export function check(root, { paths = [], changed, only, strict } = {}) {
  const start = performance.now();
  const known = new Set(PLATFORMS.flatMap((p) => p.rules.map((r) => r.id)));
  for (const id of only ?? []) if (!known.has(id)) throw new Error(`There is no check for "${id}". See all of them with --rules.`);
  const here = realpathSync(resolve(root)), asked = (paths.length ? paths : ['.']).map((p) => { const f = resolve(root, p); if (!existsSync(f)) throw new Error(`There is no ${p} here.`); return realpathSync(f); });
  const inOf = (dir, f) => f === dir || f.startsWith(dir.endsWith(sep) ? dir : dir + sep);
  let base = home(isDir(asked[0]) ? asked[0] : dirname(asked[0]));
  while (!asked.every((a) => inOf(base, a))) base = dirname(base);
  // What somebody names is read, whatever it is called. Below that the usual folders are left out.
  const named = new Set(asked.filter((a) => !isDir(a))), dirs = asked.filter((a) => isDir(a)), wanted = new Map();
  for (const f of named) { if (!kind(f)) throw new Error(`${relative(here, f) || f} is no file this can read.`); wanted.set(f, true); }
  const all = dirs.length === 1 && dirs[0] === base ? undefined : walk(base);
  for (const d of dirs) for (const f of all && !DIRS.test(`${slash(relative(base, d))}/`) ? all.filter((p) => inOf(d, join(base, p))).map((p) => slash(relative(d, join(base, p)))) : walk(d)) if (ours(f) && kind(f)) wanted.set(join(d, f), !FACTS.test(f));
  const diff = changed ? changes(here, changed === true ? undefined : changed) : undefined;
  const whole = PLATFORMS.some((p) => p.rules.some((r) => r.whole && (!only || only.includes(r.id))));
  const files = new Map(), scope = new Set(), lost = [];
  const take = (f, asks) => {
    const p = slash(relative(base, f));
    if (files.has(p)) return;
    const t = text(f);
    if (t === null) { if (asks) lost.push(p); return; }
    if (!FACTS.test(p) && !named.has(f) && made(p, t)) return;
    files.set(p, t);
    if (asks) scope.add(p);
  };
  for (const [f, asks] of wanted) if (!diff || diff.has(f)) take(f, asks);
  // Facts about the project, and the rest of it when a rule wants to see all.
  for (const p of all ?? walk(base)) if (ours(p) && (whole || FACTS.test(p) || kind(p) === 'css')) take(join(base, p), false);
  const above = [];
  for (let d = dirname(base); existsSync(d) && dirname(d) !== d && d !== homedir(); d = dirname(d)) { const t = existsSync(join(d, 'package.json')) && text(join(d, 'package.json')); if (t) above.push(t); if (existsSync(join(d, '.git'))) break; }
  const out = judge(build(files, { root: base, above }), { only, strict, scope: (d) => scope.has(d.path), changed: diff && ((d) => diff.get(join(base, d.path))) });
  for (const f of out.findings) f.file = slash(relative(here, join(base, f.file)));
  return { ...out, skipped: out.skipped + lost.length, none: !wanted.size, ms: performance.now() - start };
}

// ---- What one sees
const paint = (n) => (s) => (process.stdout.isTTY && !process.env.NO_COLOR ? `\x1b[${n}m${s}\x1b[0m` : s);
const bold = paint(1), dim = paint(2), red = paint(31);
/** Breaks between words. One that is longer than the line stays whole. */
function wrap(s, wide) {
  const out = [''];
  for (const w of s.split(' ')) if (!out.at(-1)) out[out.length - 1] = w; else if (out.at(-1).length + 1 + w.length <= wide) out[out.length - 1] += ` ${w}`; else out.push(w);
  return out;
}
const several = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
const list = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0]);
function show({ files, skipped, findings, ms }, every, changed) {
  const wide = Math.min(Math.max(process.stdout.columns || 80, 60), 100), col = Math.max(0, ...findings.map((f) => f.id.length)), lead = 9 + col + 2, out = [];
  const time = `${(ms / 1000).toFixed(1)} s`, tail = skipped ? ` ${several(skipped, 'file')} could not be read.` : '';
  for (const file of new Set(findings.map((f) => f.file))) {
    out.push('', bold(file));
    const mine = findings.filter((f) => f.file === file), seen = new Map();
    for (const f of mine) {
      const n = (seen.get(f.id) ?? 0) + 1;
      seen.set(f.id, n);
      const more = mine.filter((x) => x.id === f.id).length - 5;
      if (!every && n > 5) { if (n === 6) out.push(' '.repeat(9) + dim(`${f.id.padEnd(col)}  and ${more} more`)); continue; }
      const [first, ...rest] = wrap(f.say, wide - lead);
      out.push(`${String(f.line).padStart(5)}  ${f.must ? red('!') : ' '} ${f.must ? bold(f.id.padEnd(col)) : f.id.padEnd(col)}  ${first}`, ...rest.map((r) => ' '.repeat(lead) + r));
      if (f.fix) out.push(...wrap(f.fix, wide - lead).map((r) => ' '.repeat(lead) + dim(r)));
    }
  }
  const must = findings.filter((f) => f.must), where = `in ${several(files, changed ? 'changed file' : 'file')}`;
  out.push('', findings.length ? `${must.length || 'Nothing'} to fix, ${findings.length - must.length || 'nothing'} to look at, ${where}. ${time}${tail && `.${tail}`}` : `Nothing found ${where}. ${time}${tail && `.${tail}`}`);
  // One line for an agent: the skill with the most to do. The next run names the next one.
  if (must.length) {
    const by = new Map();
    for (const f of must) by.set(f.skill, [...(by.get(f.skill) ?? []), f]);
    const [skill, all] = [...by].sort((a, b) => b[1].length - a[1].length)[0], places = [...new Set(all.map((f) => `${f.file}:${f.line}`))];
    out.push(places.length <= 5 ? `/${skill} fix ${list(places)}` : `/${skill} fix what "npx github:finnmrtn/ordinary-interfaces check --only ${[...new Set(all.map((f) => f.id))].join(',')}" finds`);
  }
  return `${out.join('\n')}\n`;
}
function rules() {
  const col = Math.max(...PLATFORMS.flatMap((p) => p.rules.map((r) => r.id.length)));
  const parts = PLATFORMS.map((p) => `${bold(p.name)}\n${[...new Map(p.rules.map((r) => [r.id, r])).values()].sort((a, b) => b.must - a.must || (a.id < b.id ? -1 : 1)).map((r) => `  ${r.must ? red('!') : ' '} ${r.id.padEnd(col)}  ${dim(`/${r.skill}`)}`).join('\n')}`);
  return `\n${parts.join('\n\n')}

! breaks for somebody and has to be fixed. The others are worth a look.
What a rule says and why: /ordinary-rule touch-target

To silence one, on its line or the one above. Say why, so that the next one knows:
  // ordinary-ignore touch-target: the row itself is the target
`;
}

/** The command. Gives back the exit code. */
export async function run(argv) {
  const say = (s) => new Promise((done) => process.stdout.write(s, done));
  const opt = { paths: [] }, flags = {};
  try {
    for (let i = 0; i < argv.length; i++) {
      const [name, inline] = argv[i].split(/=(.*)/s);
      if (!name.startsWith('-')) { opt.paths.push(argv[i]); continue; }
      if (name === '--only') {
        const v = inline ?? argv[++i];
        if (!v || v.startsWith('-')) throw new Error('--only needs the id of a rule. See all of them with --rules.');
        opt.only = [...(opt.only ?? []), ...v.split(',').map((s) => s.trim()).filter(Boolean)];
      } else if (name === '--changed') {
        opt.changed = inline || true;
        // The next word is a branch only when no file has that name.
        const next = argv[i + 1];
        if (!inline && next && !next.startsWith('-') && !existsSync(next) && git(process.cwd(), 'rev-parse', '-q', '--verify', `${next}^{commit}`)) { opt.changed = next; i++; }
      } else if (/^--(all|json|rules|help)$|^-h$/.test(name) && inline === undefined) flags[name.replace(/^-+/, '')] = true;
      else throw new Error(`There is no ${name}. Try check --help.`);
    }
    if (flags.help || flags.h) { await say(`${HELP}\n`); return 0; }
    if (flags.rules) { await say(`${rules()}\n`); return 0; }
    const r = check(process.cwd(), opt);
    if (r.none) throw new Error(`There is nothing here to read. It looks for ${[...new Set(Object.keys(KINDS))].filter((k) => /^(tsx|jsx|css|html|vue|svelte)$/.test(k)).join(', ')} and swift.`);
    await say(flags.json ? `${JSON.stringify({ version: 1, files: r.files, skipped: r.skipped, findings: r.findings }, null, 2)}\n` : show(r, flags.all, !!opt.changed));
    return r.findings.some((f) => f.must) ? 1 : 0;
  } catch (e) {
    console.error(`\n${process.env.DEBUG ? e.stack : e.message}\n`);
    return 2;
  }
}
