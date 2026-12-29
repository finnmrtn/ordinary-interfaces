// ordinary check: reads the code of an interface and says, with a number, where it breaks one of our rules.
// No dependencies, no config, nothing is sent anywhere. The rules stand in check/web.mjs, native.mjs and swift.mjs.
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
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

  check [paths]        read the interface here, or only these files and folders

  --changed [branch]   only the lines that differ from the last commit, or from
                       the point where you left a branch: --changed main
  --only <id,id>       only these rules
  --all                every finding, also when a file has many of one kind
  --json               the same for a machine
  --rules              what it can check, and how to silence one line

Exit code 1: something has to be fixed. 2: it could not run. 0: all the rest.
`;

// ---- Which files
const DIRS = /(^|\/)(node_modules|bower_components|jspm_packages|build|dist|out|coverage|[Vv]endor(ed)?|[Tt]hird[-_]?[Pp]arty|Pods|Carthage|DerivedData|SourcePackages|[Ff]ixtures|[Tt]est[-_]?[Dd]ata|[Tt]ests?|specs?|e2e|cypress|playwright|[Ss]torybook|__\w+__|[\w ]*(UI)?Tests|\.[^/]+)\//;
const FILES = /(\.(min|bundle|test|tests|spec|e2e|stories|story|generated|gen|g|pb|cy|d)\.\w+|(Tests?|Spec|Mocks?)\.swift|^\.[^/]*)$/;
const MADE = /@generated\b|\bdo not (edit|modify)\b|\bauto-?generated\b|\bautomatically generated\b/i;
const FACTS = /(^|\/)(package\.json|app\.json|ios\/[^/]+\/Info\.plist|tailwind\.config\.\w+)$/;
const READS = 'tsx, jsx, css, html, vue, svelte and swift';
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
/** The text of a file. null: it cannot be read. undefined: there is none, as with a link, or a file git still lists. */
function text(file) {
  try { const s = lstatSync(file); if (!s.isFile()) return undefined; if (s.size > 2_000_000) return null; const t = readFileSync(file, 'utf8'); return t.includes('\0') ? null : t; } catch (e) { return e.code === 'ENOENT' ? undefined : null; }
}
/** Written by a machine, or a story: a file that imports from Storybook shows a component, nobody uses it. */
const made = (path, t) => MADE.test(t.slice(0, 600)) || /\bfrom\s*['"]@storybook\//.test(t) || (/\.(m?js|cjs|css)$/.test(path) && t.length > 5000 && t.length / t.split('\n').length > 300);

/** Git puts a name with quotes, tabs or line breaks in it into quotes. */
const ESCAPED = { a: 7, b: 8, t: 9, n: 10, v: 11, f: 12, r: 13 };
const plain = (name) => (name.startsWith('"') ? name.slice(1, -1).replace(/\\(?:([0-7]{3})|(.))/g, (_, code, c) => (code ? String.fromCharCode(parseInt(code, 8)) : ESCAPED[c] ? String.fromCharCode(ESCAPED[c]) : c)) : name);

/** Lines that differ: path → [[from, to]], or true for a new file. A line taken out counts as the gap between two. */
function changes(root, ref) {
  const top = git(root, 'rev-parse', '--show-toplevel')?.trim();
  if (!top) {
    const r = spawnSync('git', ['rev-parse'], { cwd: root, encoding: 'utf8' });
    if (r.error) throw new Error('--changed needs git, and there is none on this computer.');
    if (r.stderr.includes('dubious')) throw new Error(`Git does not trust this folder, because it belongs to another user. If you do:\n  git config --global --add safe.directory ${root}`);
    throw new Error('--changed needs a git repository, and this is none.');
  }
  let base = git(root, 'rev-parse', '-q', '--verify', 'HEAD^{commit}')?.trim();
  if (ref) {
    const knows = (r) => git(root, 'rev-parse', '-q', '--verify', `${r}^{commit}`);
    if (!knows(ref)) throw new Error(`Git knows no "${ref}" here, and no file has that name.${knows(`origin/${ref}`) ? ` There is origin/${ref}.` : git(root, 'rev-parse', '--is-shallow-repository')?.trim() === 'true' ? ' This clone is shallow, so it may have to be fetched first.' : ''}`);
    base = git(root, 'merge-base', ref, 'HEAD')?.trim() ?? ref;
  }
  const map = new Map();
  for (const f of (git(top, 'ls-files', '-o', '--exclude-standard', '-z') ?? '').split('\0').filter(Boolean)) map.set(join(top, f), true);
  if (!base) { for (const f of (git(top, 'ls-files', '-z') ?? '').split('\0').filter(Boolean)) map.set(join(top, f), true); return map; }
  const diff = (git(top, 'diff', '--unified=0', '--no-color', '--no-ext-diff', '--no-textconv', '--inter-hunk-context=0', '-M', '--src-prefix=a/', '--dst-prefix=b/', base) ?? '').split('\n');
  let list;
  for (let i = 0; i < diff.length; i++) {
    if (diff[i].startsWith('+++ ')) { const p = plain(diff[i].slice(4).replace(/\t$/, '')); list = []; if (p.startsWith('b/')) map.set(join(top, p.slice(2)), list); continue; }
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
  const said = new Set();
  const note = (doc, rule, f) => {
    if (!(f.at >= 0 && f.at <= doc.text.length)) throw new Error(`${rule.id} names no place`);
    const key = `${f.at} ${rule.id} ${doc.path}`;
    if (!said.has(key)) { said.add(key); found.push({ doc, rule, f }); }
  };
  const attempt = (doc, what) => { try { what(); } catch (e) { if (strict) throw e; if (doc) failed.add(doc); } };
  let next = 0;
  const keep = () => {
    let last, hushed;
    for (; next < found.length; next++) {
      const x = found[next], { doc, rule, f } = x, at = place(doc.lines, f.at);
      if (doc !== last) { last = doc; hushed = silent(doc); }
      x.quiet = hushed.has(`${at.line} ${rule.id}`) || preview(doc, f.at);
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
  return { files: docs.length - failed.size, skipped: failed.size, lost: [...failed].map((d) => d.path), findings: order(findings) };
}
/** Files with something to fix first. In each the same. */
function order(list) {
  const heavy = new Set(list.filter((f) => f.must).map((f) => f.file));
  return list.sort((a, b) => heavy.has(b.file) - heavy.has(a.file) || (a.file < b.file ? -1 : a.file > b.file ? 1 : b.must - a.must || a.line - b.line || a.column - b.column || (a.id < b.id ? -1 : 1)));
}

/** The ids that share a word with one nobody knows. */
function near(id, known) {
  const words = id.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2), share = (k) => k.split('-').filter((a) => words.some((b) => a.startsWith(b) || b.startsWith(a))).length;
  const most = Math.max(...[...known].map(share)), got = [...known].filter((k) => most && share(k) === most);
  return got.length && got.length < 4 ? ` Did you mean ${list(got, 'or')}?` : '';
}

/**
 * Checks what lies on the disk. { paths, changed: true or a ref, only: [id] } → { files, skipped, findings, ms }.
 * Throws with a sentence for people when it cannot run.
 */
export function check(root, { paths = [], changed, only, strict } = {}) {
  const start = performance.now();
  const known = new Set(PLATFORMS.flatMap((p) => p.rules.map((r) => r.id)));
  for (const id of only ?? []) if (!known.has(id)) throw new Error(`There is no check for "${id}".${near(id, known)} See all of them with --rules.`);
  const here = realpathSync(resolve(root)), asked = (paths.length ? paths : ['.']).map((p) => { const f = resolve(root, p); if (!existsSync(f)) throw new Error(`There is no file or folder ${p} here.`); return realpathSync(f); });
  const inOf = (dir, f) => f === dir || f.startsWith(dir.endsWith(sep) ? dir : dir + sep);
  let base = home(isDir(asked[0]) ? asked[0] : dirname(asked[0]));
  while (!asked.every((a) => inOf(base, a))) base = dirname(base);
  // What somebody names is read, whatever it is called. Below that the usual folders are left out.
  const named = new Set(asked.filter((a) => !isDir(a))), dirs = asked.filter((a) => isDir(a)), wanted = new Map();
  for (const f of named) { if (!kind(f)) throw new Error(`${relative(here, f) || f} is no file it can read. It reads ${READS}.`); wanted.set(f, true); }
  const all = dirs.length === 1 && dirs[0] === base ? undefined : walk(base);
  for (const d of dirs) for (const f of all && !DIRS.test(`${slash(relative(base, d))}/`) ? all.filter((p) => inOf(d, join(base, p))).map((p) => slash(relative(d, join(base, p)))) : walk(d)) if (ours(f) && kind(f)) wanted.set(join(d, f), !FACTS.test(f));
  const diff = changed ? changes(here, changed === true ? undefined : changed) : undefined;
  const files = new Map(), scope = new Set(), lost = [], from = (p) => slash(relative(here, join(base, p)));
  const take = (f, asks) => {
    const p = slash(relative(base, f));
    if (files.has(p)) return;
    const t = text(f);
    if (t === null && asks) lost.push(p);
    if (t == null) return;
    if (!FACTS.test(p) && !named.has(f) && made(p, t)) return;
    files.set(p, t);
    if (asks) scope.add(p);
  };
  for (const [f, asks] of wanted) if (!diff || diff.has(f)) take(f, asks);
  if (!scope.size) return { files: 0, skipped: lost.length, lost: lost.map(from), findings: [], none: !wanted.size, ms: performance.now() - start };
  // The rest of the project, because what is right in one file may hang on another. So a part gets the same answer as the whole.
  for (const p of all ?? walk(base)) if (ours(p)) take(join(base, p), false);
  const above = [];
  for (let d = dirname(base); existsSync(d) && dirname(d) !== d && d !== homedir(); d = dirname(d)) { const t = existsSync(join(d, 'package.json')) && text(join(d, 'package.json')); if (t) above.push(t); if (existsSync(join(d, '.git'))) break; }
  const out = judge(build(files, { root: base, above }), { only, strict, scope: (d) => scope.has(d.path), changed: diff && ((d) => diff.get(join(base, d.path))) });
  for (const f of out.findings) f.file = from(f.file);
  lost.push(...out.lost);
  return { ...out, skipped: lost.length, lost: lost.map(from), ms: performance.now() - start };
}

// ---- What one sees
const paint = (n) => (s) => (process.stdout.isTTY && !process.env.NO_COLOR && process.env.TERM !== 'dumb' ? `\x1b[${n}m${s}\x1b[0m` : s);
const bold = paint(1), dim = paint(2), red = paint(31);
const LEAD = 9, HERE = 'npx github:finnmrtn/ordinary-interfaces check';
/** What comes out of a file may not steer the terminal. */
const tame = (s) => s.replace(/[\x00-\x1f\x7f-\x9f]/g, '?');
/** Breaks between words. One that is longer than the line stays whole. */
function wrap(s, wide) {
  const out = [''];
  for (const w of s.split(' ')) if (!out.at(-1)) out[out.length - 1] = w; else if (out.at(-1).length + 1 + w.length <= wide) out[out.length - 1] += ` ${w}`; else out.push(w);
  return out;
}
const count = (n) => n.toLocaleString('en');
const several = (n, one) => `${count(n)} ${one}${n === 1 ? '' : 's'}`;
const list = (l, and = 'and') => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ${and} ${l.at(-1)}` : String(l[0]));
const group = (l, by) => { const map = new Map(); for (const x of l) { const k = by(x), g = map.get(k); if (g) g.push(x); else map.set(k, [x]); } return map; };
/** One rule in one file: the id, below it each line with what stands there and what to do. The same twice is said once. */
function block(all, every, wide) {
  const { id, must } = all[0], shown = every ? all : all.slice(0, 5), more = all.length - shown.length, gap = ' '.repeat(LEAD);
  const out = [`  ${must ? red('!') : ' '} ${must ? bold(id) : id}`], same = [...group(shown, (f) => `${f.say}\n${f.fix}`).values()];
  for (const [f, ...others] of same) {
    const [first, ...rest] = wrap(tame(f.say), wide - LEAD), lines = [...new Set(others.map((x) => x.line))].filter((n) => n !== f.line).map(String), here = others.filter((x) => x.line === f.line).length;
    out.push(`${dim(String(f.line).padStart(LEAD - 2))}  ${first}`, ...rest.map((r) => gap + r));
    // A fix that says "this → that" has its arrow already.
    const arrow = f.fix?.includes('→') ? ['', ''] : ['→ ', '  '];
    if (f.fix) out.push(...wrap(tame(f.fix), wide - LEAD - 2).map((r, i) => gap + dim(arrow[i ? 1 : 0] + r)));
    if (here) out.push(`${gap}${here + 1} times in this line`);
    if (more && same.length === 1 && lines.length) lines.push(`${count(more)} more`);
    if (lines.length) out.push(...wrap(`Also in line${lines.length > 1 ? 's' : ''} ${list(lines)}`, wide - LEAD).map((r) => gap + r));
  }
  if (more && !/ more$/.test(out.at(-1))) out.push(`${gap}And ${count(more)} more`);
  return out;
}
/** `again`: what somebody asked for, so that the line for an agent asks for the same. */
function show({ files, lost, findings, ms }, { every, changed, again }) {
  const wide = Math.min(Math.max(process.stdout.columns || 80, 40), 100), out = [];
  for (const [file, mine] of group(findings, (f) => f.file)) out.push('', bold(tame(file)), ...[...group(mine, (f) => f.id).values()].flatMap((all) => block(all, every, wide)));
  const must = findings.filter((f) => f.must), rest = findings.length - must.length, where = several(files, changed ? 'changed file' : 'file');
  const said = findings.length ? `${must.length ? count(must.length) : 'Nothing'} to fix, ${rest ? count(rest) : 'nothing'} to look at, in ${where}.` : files ? `Nothing found in ${where}.` : changed && !lost.length ? 'Nothing changed that it reads.' : 'Nothing was read.';
  out.push('', `${bold(said)} ${dim(`${(Math.ceil(ms / 100) / 10).toFixed(1)} s`)}`);
  if (lost.length) out.push(...wrap(`${several(lost.length, 'file')} could not be read: ${list([...lost.slice(0, 3).map(tame), ...(lost.length > 3 ? [`${count(lost.length - 3)} more`] : [])])}`, wide));
  // One line for an agent: the skill with the most to do. The next run names the next one.
  if (must.length) {
    const [skill, all] = [...group(must, (f) => f.skill)].sort((a, b) => b[1].length - a[1].length)[0], places = [...new Set(all.map((f) => word(`${f.file}:${f.line}`)))];
    out.push('', dim('For your agent:'), places.length <= 5 ? `/${skill} fix ${list(places)}` : `/${skill} fix what "${HERE} --only ${[...new Set(all.map((f) => f.id))].join(',')}${again}" finds`);
  }
  return `${out.join('\n')}\n`;
}
/** A name with a space in it, in quotes. */
const word = (s) => (/^[^\s'"`$\\&|;<>*?!]+$/.test(s) ? s : `'${tame(s).replace(/'/g, "'\\''")}'`);
/** Every id once, with the platforms beside it. */
function rules() {
  const ids = [...group(PLATFORMS.flatMap((p) => p.rules.map((r) => ({ ...r, on: p.name }))), (r) => r.id)].sort(([a], [b]) => (a < b ? -1 : 1));
  const col = Math.max(...ids.map(([id]) => id.length)), cell = (s, name, look = (x) => x) => look(s) + ' '.repeat(name.length + 2 - s.length);
  const rows = ids.map(([id, all]) => `  ${id.padEnd(col)} ${PLATFORMS.map(({ name }) => { const r = all.find((x) => x.on === name); return cell(!r ? ' ' : r.must ? '!' : '·', name, r?.must ? red : undefined); }).join('')}${dim([...new Set(all.map((r) => `/${r.skill}`))].join(' '))}`);
  return `
  ${' '.repeat(col)} ${PLATFORMS.map((p) => bold(p.name)).join('  ')}
${rows.join('\n')}

  !  breaks for somebody and has to be fixed
  ·  worth a look

What a rule says and why: /ordinary-rule touch-target

To silence one, on its line or the one above. The reason is for the next reader:
  // ordinary-ignore touch-target: the row itself is the target
`;
}

/** The command. Gives back the exit code. */
export async function run(argv) {
  const say = (s, to = process.stdout) => new Promise((done) => to.write(s, done));
  // Whoever reads along may stop early, as head does.
  process.stdout.on('error', (e) => process.exit(e.code === 'EPIPE' ? 0 : 2));
  const opt = { paths: [] }, flags = {}, again = [];
  try {
    for (let i = 0; i < argv.length; i++) {
      const [name, inline] = argv[i].split(/=(.*)/s), next = argv[i + 1];
      if (!name.startsWith('-')) { opt.paths.push(argv[i]); again.push(word(argv[i])); continue; }
      if (name === '--only') {
        const v = inline ?? argv[++i];
        if (!v || v.startsWith('-')) throw new Error('--only needs the id of a rule. See all of them with --rules.');
        opt.only = [...(opt.only ?? []), ...v.split(',').map((s) => s.trim()).filter(Boolean)];
      } else if (name === '--changed') {
        // The next word is a branch when no file has that name.
        opt.changed = inline || (next && !next.startsWith('-') && !existsSync(next) ? argv[++i] : true);
        again.push(opt.changed === true ? name : `${name} ${word(opt.changed)}`);
      } else if (/^--(all|json|rules|help)$|^-h$/.test(name) && inline === undefined) flags[name.replace(/^-+/, '')] = true;
      else throw new Error(`There is no ${argv[i]}. See what there is with check --help.`);
    }
    if (flags.help || flags.h || (argv[0] === 'help' && !existsSync('help'))) { await say(`${HELP}\n`); return 0; }
    if (flags.rules) { await say(flags.json ? machine({ rules: PLATFORMS.flatMap((p) => p.rules.map((r) => ({ id: r.id, platform: p.name, must: r.must, skill: r.skill }))) }) : `${rules()}\n`); return 0; }
    const r = check(process.cwd(), opt);
    if (r.none) throw new Error(`There is nothing here to read. It reads ${READS}.\nRun it in your project, or name a folder: check src`);
    await say(flags.json ? machine({ files: r.files, skipped: r.skipped, findings: r.findings }) : show(r, { every: flags.all, changed: !!opt.changed, again: again.map((a) => ` ${a}`).join('') }));
    return r.findings.some((f) => f.must) ? 1 : 0;
  } catch (e) {
    await say(`\n${process.env.DEBUG ? e.stack : e.message}\n\n`, process.stderr);
    return 2;
  }
}
const machine = (o) => `${JSON.stringify({ version: 1, ...o }, null, 2)}\n`;
