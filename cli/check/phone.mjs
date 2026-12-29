// What ends an app on a phone while a browser shows nothing. The rules that ask here stand in native.mjs:
//   unmarked(project)               calls inside an animation that go to a function that is not made for it
//   asked(project, doc, at)         whether somebody asked on the way here what this runs on
//   away(project, doc, at)          whether everybody who uses the component or function around a place asks that
//   phone(project, doc)             whether a phone ever draws what stands in this file
//   hands(project, doc, tag, prop)  whether a component gives this prop on to one of React Native's own
//   worn(doc, tag, prop)            the values of a prop that reach the element, also out of {...a const}
//   said(project, doc, prop)        the words it can have on a phone
// The names of a file are followed to where they are declared, also into other files. What cannot be followed is nobody's fault.
import { certain, look } from './read.mjs';

// ---- Brackets
/** The brackets around a place, the outermost first, as [open, close]. */
function around(doc, at) {
  const all = (doc.got.nest ??= (() => {
    const list = [...doc.got.pairs].filter(([a]) => '([{'.includes(doc.code[a])).sort((a, b) => a[0] - b[0]), open = [];
    // The third is the number of the one around it.
    return list.map(([a, b], n) => { while (open.length && list[open.at(-1)][1] < a) open.pop(); const up = open.at(-1) ?? -1; open.push(n); return [a, b, up]; });
  })()), out = [];
  let lo = 0, hi = all.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (all[m][0] < at) lo = m + 1; else hi = m; }
  for (let n = lo - 1; n >= 0; n = all[n][2]) if (all[n][1] > at) out.unshift(all[n]);
  return out;
}
const skip = (code, i) => { while (i < code.length && code.charCodeAt(i) <= 32) i++; return i; };
const before = (code, i) => { while (i > 0 && code.charCodeAt(i - 1) <= 32) i--; return i; };
/** Goes on from `i` past whole brackets, until `stop` says so. */
function walk(doc, i, to, stop) {
  const { code } = doc, { pairs } = doc.got;
  for (; i < to; i++) { if (stop(code[i], i)) return i; if ('([{"\'`'.includes(code[i])) i = pairs.get(i) ?? i; }
  return to;
}

// ---- What does this run on?
const ASKS = /(?<![a-z])[wW]eb(?![a-z])|Web(?![a-z])|WEB|(?<!Gesture\.|[a-z])[nN]ative(?![a-zA-Z])|(?<!Gesture\.)Native(?![a-zA-Z])|NATIVE|(?<![a-z])i[oO][sS](?![a-z])|I[oO][sS](?![a-z])|[aA]ndroid|ANDROID|[dD]esktop|DESKTOP|[bB]rowser|BROWSER|\bPlatform\b|\btypeof\s+(?:global|navigator|location|localStorage|[A-Z])|[rR]untime|RUNTIME|_WORKLET|[iI]sWorklet|\b(window|document|DOM)\b/;
/** Whether a piece of code asks that, by itself or with a name that holds the answer: `const web = Platform.OS === 'web'`. The name it only declares does not count. */
const asks = (project, doc, said, at) => ASKS.test(said) || (said.replace(/\b(const|let|var|function)\s+[\w$]+/, '').match(/(?<![\w$.])[A-Za-z_$][\w$]*(?!\s*:)/g) ?? []).some((w) => doc.got.bound.has(w) && answers(project, doc, w, at));
const answers = (project, doc, name, at) => once((doc.got.answers ??= new Map()), name, () => {
  const { code } = doc, it = doc.imports[name];
  if (it?.type) return false;
  if (/platform|(^|\/)env|device|detect/i.test(it?.from ?? '')) return true;
  const all = follow(project, doc, name, at);
  if (!all.length) { const from = new RegExp(`\\bconst\\s*\\{[^{}]*(?<![\\w$])${name.replace(/\$/g, '\\$')}(?![\\w$])[^{}]*\\}\\s*=\\s*([\\w$]+)\\(`).exec(code)?.[1]; return !!from && !!answers(project, doc, from, at); }
  return all.some((f) => {
    if (f.setter !== undefined) return false;
    // A long function does more than ask.
    if (f.fn) { const to = f.fn.close ?? ends(f.fn); return to - f.fn.body < 400 && ASKS.test(f.fn.doc.text.slice(f.fn.body, to)); }
    // What stands in brackets was only worked out with it.
    const d = f.doc, to = walk(d, f.value, d.code.length, (c, i) => c === ';' || c === ',' || (c === '\n' && !/^[?:&|]/.test(d.code.slice(skip(d.code, i), skip(d.code, i) + 1)) && !/[=?:&|(]$/.test(d.code.slice(f.value, i).trimEnd())));
    let said = '';
    for (let i = f.value; i < to && said.length < 400; i++) { const c = d.code[i]; if ('([{'.includes(c) && /[\w$)\]]/.test(d.code[i - 1] ?? '')) i = d.got.pairs.get(i) ?? i; else said += d.text[i]; }
    return asks(project, d, said, f.value);
  });
});
const tagAt = (doc, at) => (doc.got.at ??= new Map(doc.tags.map((t) => [t.at, t]))).get(at);
/** Whether a branch goes no further. A return in a function that only stands in it does not count. */
function leaves(doc, i, to) {
  const { code } = doc, { pairs } = doc.got;
  if (code[i] === '{') i++;
  for (; i < to; i++) if ('([{'.includes(code[i])) i = pairs.get(i) ?? i; else if (/^(return|throw|continue|break)\b/.test(code.slice(i, i + 9)) && !/[\w$.]/.test(code[i - 1])) return true;
  return false;
}
/** Whether an if, a ? or an && around a place, or a way out before it, asks what this runs on. */
export function asked(project, doc, at) {
  const all = [[-1], ...around(doc, at)];
  return all.some(([open], n) => { const to = all[n + 1]?.[0] ?? at; return once((doc.got.asked ??= new Map()), `${open} ${to}`, () => askedIn(project, doc, open + 1, to)); });
}
/** The same for one pair of brackets, from where they open to the place, or to the next ones around it. */
function askedIn(project, doc, from, to) {
  const { code, text } = doc, { pairs } = doc.got, ask = (a, b) => asks(project, doc, text.slice(a, b), to);
  for (let i = from; i < to; i++) {
    const c = code[i], word = (c === 'i' || c === 's' || c === 't') && !/[\w$.]/.test(code[i - 1] ?? '') ? /^(if|switch|try)\b/.exec(code.slice(i, i + 7))?.[1] : undefined;
    // It expects that something goes wrong.
    if (word === 'try' && skip(code, i + 3) === to) return true;
    if (word === 'if' || word === 'switch') {
      const head = skip(code, i + word.length), end = pairs.get(head);
      if (code[head] === '(' && end < to) {
        // The whole of `if … else if … else`: in it, or after one that leaves.
        let known = ask(head, end), out = false, j = skip(code, end + 1);
        for (;;) {
          const stop = code[j] === '{' ? pairs.get(j) ?? to : walk(doc, j, code.length, (x) => x === ';' || x === '\n');
          if (known && to >= j && to <= stop) return true;
          if (known && leaves(doc, j, stop)) out = true;
          const next = skip(code, stop + 1);
          if (stop >= to || !/^else\b/.test(code.slice(next, next + 5))) { i = Math.max(i, Math.min(stop, to)); break; }
          j = skip(code, next + 4);
          if (/^if\b/.test(code.slice(j, j + 3))) { const h = skip(code, j + 2), e = pairs.get(h) ?? h; if (ask(h, e)) known = true; j = skip(code, e + 1); }
        }
        if (out) return true;
        from = i + 1;
        continue;
      }
    }
    const e = '([{"\'`'.includes(c) ? pairs.get(i) : undefined;
    if (e !== undefined && e < to) { i = e; continue; }
    // A new statement, or the next thing in a list.
    if (c === ';' || c === ',' || (c === '\n' && !/([=(,?:&|+*/<>!~-]|\b(return|else|await))$/.test(code.slice(Math.max(from, i - 40), i).trimEnd()) && !/^([?:&|+*/<>=.)-]|instanceof\b|in\b)/.test(code.slice(skip(code, i), skip(code, i) + 12)))) from = i + 1;
  }
  // What stands before it in the same expression, without long brackets in between.
  let said = '';
  for (let i = from; i < to; i++) {
    // The props of an element decide nothing about what comes after it, only its name may: <OnWeb>.
    const tag = code[i] === '<' ? tagAt(doc, i) : undefined, e = '([{'.includes(code[i]) ? pairs.get(i) : undefined;
    if (tag && tag.openEnd <= to) { if (tag.end <= to) i = tag.end - 1; else { said += ` ${tag.name} `; i = tag.openEnd - 1; } } else if (e !== undefined && e < to && (e - i > 80 || (code[i] === '{' && /[>}]/.test(code[before(code, i) - 1] ?? '')))) i = e; else said += text[i];
  }
  return asks(project, doc, said, to);
}

// ---- From file to file
const EXT = ['tsx', 'ts', 'jsx', 'js', 'mjs'], SYSTEMS = ['ios', 'android'];
const kept = (project) => (project.phone ??= { opens: new Map(), names: new Map(), roots: new Map(), files: new Map() });
const once = (map, key, make) => { if (!map.has(key)) { map.set(key, undefined); map.set(key, make()); } return map.get(key); };
/** 'src/ui' and '../lib/a' → 'src/lib/a' */
function join(dir, from) {
  const out = dir ? dir.split('/') : [];
  for (const s of from.split('/')) if (s === '..') { if (!out.length) return undefined; out.pop(); } else if (s && s !== '.') out.push(s);
  return out.join('/');
}
/** The file a system opens for a path without its ending. .ios goes before .native, and that before none. */
function opens(project, base, system) {
  for (const b of [base, base ? `${base}/index` : 'index']) for (const s of [`.${system}`, '.native', '']) for (const e of EXT) { const d = project.doc(`${b}${s}.${e}`); if (d) return d; }
  return undefined;
}
/** The files a phone opens for an import, one or one for each system. Only our own: './x', or '@/x' when only one file can be meant. */
function sources(project, doc, from) {
  return once(kept(project).opens, `${doc.path}\n${from}`, () => {
    const dir = doc.path.slice(0, Math.max(0, doc.path.lastIndexOf('/'))), plain = from.replace(/\.[jt]sx?$/, ''), short = /^(?:[@~#]\/|src\/)(.+)/.exec(plain)?.[1];
    const only = SYSTEMS.find((s) => doc.path.includes(`.${s}.`)), all = (base) => [...new Set((only ? [only] : SYSTEMS).map((s) => opens(project, base, s)).filter(Boolean))];
    if (/^\.\.?(\/|$)/.test(from)) { const base = join(dir, plain); return base === undefined ? [] : all(base); }
    if (!short) return [];
    const hits = [join(doc.app.dir, short), join(doc.app.dir, `src/${short}`)].map(all).filter((l) => l.length);
    return hits.length === 1 ? hits[0] : [];
  });
}
/** What a website is built with. */
const SITE = ['next', 'gatsby', 'astro', 'vite', 'react-scripts', '@docusaurus/core'];
/** Whether a phone ever draws what stands in this file. Not when it has a sister for phones, and not when only files for the web import it. */
export const phone = (project, doc) => doc.native && opened(project, doc) !== false;
function opened(project, doc) {
  return once(kept(project).files, doc.path, () => {
    if (/(^|[/._-])(web|website|docs|desktop|electron|storybook)([/._-]|$)/i.test(doc.path) || /(^|\/)Web[A-Z]|[a-z]Web\.\w+$/.test(doc.path)) return false;
    const { deps } = doc.app, base = doc.path.replace(/\.\w+$/, ''), has = (s) => EXT.some((e) => project.doc(`${base}.${s}.${e}`));
    if (!('expo' in deps) && (('react-native-web' in deps && !('react-native' in deps)) || SITE.some((k) => k in deps))) return false;
    if (has('native') || (has('ios') && has('android'))) return false;
    // Who opens it? When all of them are for the web, so is this one.
    const name = base.replace(/\/index$/, '').replace(/\.(ios|android|native)$/, '').split('/').at(-1), used = [];
    for (const d of project.docs) {
      if (d === doc || d.kind !== 'jsx' || !d.text.includes(name)) continue;
      for (const m of d.text.matchAll(/(?:\bfrom|\bimport|\brequire)\s*\(?\s*(["'])([^"'\n]+)\1/g)) if (m[2].includes(name) && sources(project, /\.web\.\w+$/.test(d.path) ? { path: d.path.replace('.web.', '.'), app: d.app } : d, m[2]).includes(doc)) { used.push(d); break; }
    }
    return !used.length || used.some((d) => opened(project, d) !== false);
  });
}

/** What a file declares at its top, one after the other: { at, end, name }. end: where the next one begins. */
const tops = (doc) => (doc.got.tops ??= [...doc.code.matchAll(/(?<![\w$.])(?:function\s*\*?|class|const|let|var)\s+([A-Za-z_$][\w$]*)|(?<![\w$.])export\s+default\b(?!\s+(?:async\s+)?(?:function|class)\s+[A-Za-z_$]|\s+[\w$]+\s*(?:;|\n|$))/g)]
  .filter((m) => !around(doc, m.index).length && !/=\s*(async\s*)?$/.test(doc.code.slice(Math.max(0, m.index - 12), m.index))).map((m, n, all) => ({ at: m.index, end: all[n + 1]?.index ?? doc.code.length, name: m[1] })));
/** Whether everybody who uses the component or function around a place asks what this runs on: `web ? <Listbox /> : <Sheet />`, here or in another file. */
export function away(project, doc, at) {
  const own = tops(doc).findLast((t) => t.at <= at), { code } = doc;
  if (!own) return false;
  return !!once((doc.got.away ??= new Map()), own.at, () => {
    const N = own.name?.replace(/\$/g, '\\$'), says = (re) => !!N && new RegExp(re).test(code), names = new Set(), uses = [];
    /** Every place where a file uses a name. Not where it is imported, exported, closed, or given something: Row.displayName = …. */
    const seen = (d, name) => { for (const m of d.code.matchAll(new RegExp(`(?<![\\w$.]|</|\\btypeof\\s+)${name.replace(/\$/g, '\\$')}(?![\\w$]|\\.\\w+\\s*=[^=>])`, 'g'))) if (!(d === doc && m.index >= own.at && m.index < own.end) && !(/[{,]/.test(d.code[before(d.code, m.index) - 1]) && d.code[skip(d.code, m.index + name.length)] === ':') && !/\b(import|export)\b[^;'"()=]*$/.test(d.code.slice(Math.max(0, m.index - 600), m.index))) uses.push([d, d.code[m.index - 1] === '<' ? m.index - 1 : m.index]); };
    if (own.name) seen(doc, own.name);
    if (!own.name || says(`\\bexport\\s+default\\s+(?:async\\s+)?(?:(?:function\\s*\\*?|class)\\s+)?${N}(?![\\w$])`)) names.add('default');
    if (says(`\\bexport\\s+(?:async\\s+)?(?:const|class|function\\s*\\*?)\\s*${N}(?![\\w$])`)) names.add(own.name);
    for (const m of code.matchAll(/\bexport\s*\{([^}]*)\}(?!\s*from\b)/g)) for (const x of m[1].split(',')) { const y = /^\s*([\w$]+)(?:\s+as\s+([\w$]+))?\s*$/.exec(x); if (y && y[1] === own.name) names.add(y[2] ?? y[1]); }
    const file = doc.path.replace(/(\/index)?(\.\w+)+$/, '').split('/').at(-1);
    for (const d of names.size ? project.docs : []) {
      if (d === doc || d.kind !== 'jsx' || ![file, ...names].some((n) => d.text.includes(n))) continue;
      for (const [local, it] of Object.entries(d.imports)) {
        const from = it.type ? [] : sources(project, d, it.from);
        if (from.includes(doc) ? it.name === '*' || names.has(it.name) : it.name !== '*' && from.some((s) => given(project, s, it.name).some((f) => (f.fn?.doc ?? f.doc) === doc && (f.fn?.at ?? f.value) >= own.at && (f.fn?.at ?? f.value) < own.end))) seen(d, local);
      }
      for (const m of d.text.matchAll(/\b(?:import|require)\s*\(\s*(["'])([^"'\n]+)\1/g)) if (sources(project, d, m[2]).includes(doc)) uses.push([d, m.index]);
    }
    return uses.length > 0 && uses.every(([d, i]) => !phone(project, d) || asked(project, d, i) || away(project, d, i));
  });
}

// ---- Functions
/** The function that begins at a place: { doc, at, params, open, close, marked }. open: where its block begins, when it has one. undefined when it is none. method: it stands behind its name in an object. */
function functionAt(doc, i, method) {
  const { code } = doc, { pairs } = doc.got, at = (i = skip(code, i));
  if (/^async\b(?!\s*=>)/.test(code.slice(i, i + 7))) i = skip(code, i + 5);
  const word = method ? [''] : /^function\b\s*\*?\s*([\w$]*)\s*/.exec(code.slice(i, i + 200));
  if (word) i += word[0].length;
  if (code[i] === '<') { let deep = 0; for (; i < code.length; i++) if (code[i] === '<') deep++; else if (code[i] === '>' && code[i - 1] !== '=' && !--deep) break; i = skip(code, i + 1); }
  let params = [i, i], j;
  if (code[i] === '(') { const e = pairs.get(i); if (e === undefined) return undefined; params = [i + 1, e]; j = skip(code, e + 1); } else {
    const name = !word && /^[\w$]+/.exec(code.slice(i, i + 100))?.[0];
    if (!name) return undefined;
    params = [i, i + name.length]; j = skip(code, params[1]);
    if (!code.startsWith('=>', j)) return undefined;
  }
  let open;
  if (word) {
    // The block is the last {…} in the head. One before it belongs to the type of what it gives back.
    for (; j < code.length; j++) { if (code[j] === ';') return undefined; if (code[j] === '{') { const next = code[skip(code, (pairs.get(j) ?? j) + 1)]; if (!'{|&[>'.includes(next ?? ';')) { open = j; break; } } if ('([{'.includes(code[j])) j = pairs.get(j) ?? j; }
    if (open === undefined) return undefined;
  } else {
    if (code[j] === ':') { let deep = 0; for (; j < code.length && !(code.startsWith('=>', j) && !deep); j++) { if (code.startsWith('=>', j)) j++; else if (code[j] === '<') deep++; else if (code[j] === '>') deep--; else if ('([{'.includes(code[j])) j = pairs.get(j) ?? j; else if (code[j] === ';') return undefined; } }
    // ((x) => y) as Type
    if (!code.startsWith('=>', j)) return code[i] === '(' && !word && at === i && /^(as\b|satisfies\b|[;,)!]|$|\n)/.test(code.slice(j, j + 10)) ? functionAt(doc, i + 1) : undefined;
    j = skip(code, j + 2);
    if (code[j] === '{') open = j;
  }
  const close = open === undefined ? undefined : pairs.get(open);
  if (open !== undefined && close === undefined) return undefined;
  return { doc, at, params, body: open ?? j, open, close, marked: open !== undefined && told(doc, open + 1) };
}
/** Where the function in `{ onEnd() {} }` or `{ onEnd: () => {} }` begins, as functionAt wants it. */
const entryAt = ({ key, at, value }) => (value.kind === 'function' && value.at === at ? [at + key.length, true] : [value.at]);
/** Whether 'worklet' stands among the first lines. */
function told(doc, i) {
  const { code, text } = doc, { pairs } = doc.got;
  for (;;) {
    i = skip(code, i);
    const e = code[i] === '"' || code[i] === "'" ? pairs.get(i) : undefined;
    if (e === undefined) return false;
    if (text.slice(i + 1, e) === 'worklet') return true;
    i = skip(code, e + 1);
    if (code[i] === ';') i++;
  }
}
/** Where the value of `const name: Type = value` begins. */
function valueOf(doc, i) {
  const { code } = doc;
  const e = walk(doc, i, code.length, (c, n) => (c === '=' && code[n + 1] !== '>') || c === ';' || c === ',' || c === ')');
  return code[e] === '=' ? e + 1 : undefined;
}
/** Where a name is declared as it is seen from a place: { value } where its value begins, { fn }, { setter }, or { from, name } for an import. Only when every declaration of that name in the file is understood. */
function declared(doc, name, at) {
  const all = once((doc.got.declared ??= new Map()), name, () => {
    const { code } = doc, n = doc.got.bound.get(name), out = [], it = doc.imports[name];
    if (!n || n > 6) return undefined;
    if (it) out.push({ scope: [-1, Infinity], from: it.from, name: it.name, type: it.type });
    const N = name.replace(/\$/g, '\\$'), inside = (a) => around(doc, a).at(-1) ?? [-1, Infinity];
    let count = out.length;
    for (const m of code.matchAll(new RegExp(`(?<![\\w$.])(?:(const|let|var)\\s+${N}|function\\s*\\*?\\s*${N}|const\\s*(\\[\\s*[\\w$]*\\s*,\\s*${N}\\s*\\])\\s*=\\s*(?:React\\.)?(useState|useReducer)\\b)(?![\\w$])`, 'g'))) {
      const scope = inside(m.index);
      count++;
      if (m[3]) { out.push({ scope, setter: doc.imports[m[3]]?.from === 'react' || /React\.use/.test(m[0]) }); continue; }
      if (m[1]) { if (code[scope[0]] === '(') return undefined; out.push({ scope, value: m[1] === 'const' ? valueOf(doc, m.index + m[0].length) : undefined }); continue; }
      const start = /\basync\s*$/.exec(code.slice(Math.max(0, m.index - 10), m.index))?.index, own = start === undefined ? m.index : Math.max(0, m.index - 10) + start, last = before(code, own);
      // `= function name()`: only the function itself knows this name.
      if (/[=(,:?&|[]/.test(code[last - 1] ?? '') || /(=>|\breturn|\bdefault)$/.test(code.slice(Math.max(0, last - 8), last))) { if (!/\bdefault$/.test(code.slice(Math.max(0, last - 8), last))) { const f = functionAt(doc, own); if (!f) return undefined; out.push({ scope: [f.open, f.close], fn: f }); continue; } }
      out.push({ scope, fn: functionAt(doc, own) });
    }
    return count === n ? out : undefined;
  });
  return all?.filter((d) => d.scope[0] < at && at < d.scope[1]).sort((a, b) => b.scope[0] - a.scope[0])[0];
}
/** What a name stands for, wherever that is: a list of { fn }, { setter } or { value, doc }, one for each file a phone may open. */
function follow(project, doc, name, at, deep = 0) {
  const d = deep < 6 ? declared(doc, name, at) : undefined;
  if (!d || d.type) return [];
  if (d.fn) return [d];
  if (d.setter !== undefined) return d.setter ? [d] : [];
  if (d.from) return d.name === '*' ? [] : sources(project, doc, d.from).flatMap((s) => given(project, s, d.name, deep + 1));
  return d.value === undefined ? [] : valued(project, doc, d.value, deep);
}
function valued(project, doc, at, deep) {
  const { code } = doc, i = skip(code, at), fn = functionAt(doc, i);
  if (fn) return [{ fn }];
  const same = /^([A-Za-z_$][\w$]*)\s*(?:;|\n|$)/.exec(code.slice(i, i + 80));
  if (same) return follow(project, doc, same[1], i, deep + 1);
  const call = /^((?:React\.)?useCallback)\s*(?:<[^()]*>\s*)?\(/.exec(code.slice(i, i + 400));
  if (call && (doc.imports.useCallback?.from === 'react' || call[1].startsWith('React.'))) { const f = functionAt(doc, i + call[0].length); return f ? [{ fn: f }] : []; }
  return [{ value: i, doc }];
}
/** The same for a name another file asks for. */
function given(project, doc, name, deep = 0) {
  if (deep > 6 || doc.kind !== 'jsx' || doc.failed || doc.got.partial) return [];
  return once(kept(project).names, `${doc.path}\n${name}`, () => {
    const { code, text } = doc, end = code.length, N = name.replace(/\$/g, '\\$');
    if (name === 'default') {
      const m = /\bexport\s+default\s+/.exec(code);
      if (m) return valued(project, doc, m.index + m[0].length, deep);
    } else if (new RegExp(`\\bexport\\s+(?:async\\s+)?(?:const|function\\s*\\*?)\\s*${N}(?![\\w$])`).test(code)) return follow(project, doc, name, end, deep + 1);
    for (const m of code.matchAll(/\bexport\s*(?:\{([^}]*)\}|\*)\s*(?:from\s*(["']))?/g)) {
      const from = m[2] && (() => { const q = m.index + m[0].length - 1; return text.slice(q + 1, doc.got.pairs.get(q)); })();
      if (m[1] === undefined) { if (from && name !== 'default') { const l = sources(project, doc, from).flatMap((s) => given(project, s, name, deep + 1)); if (l.length) return l; } continue; }
      for (const x of m[1].split(',')) { const y = /^\s*([\w$]+)(?:\s+as\s+([\w$]+))?\s*$/.exec(x); if (y && (y[2] ?? y[1]) === name) return from ? sources(project, doc, from).flatMap((s) => given(project, s, y[1], deep + 1)) : follow(project, doc, y[1], end, deep + 1); }
    }
    return [];
  }) ?? [];
}

/** Where the value of a const ends that begins at a place. */
const until = (doc, value) => [...doc.got.consts.values()].find((x) => skip(doc.code, x.at) === value)?.end;
/** The same for `sums.half`: what another file gives when all of it was imported, or a function in an object that nobody changes. */
function member(project, doc, head, key, at) {
  const d = declared(doc, head, at);
  if (d?.name === '*') return d.type ? [] : sources(project, doc, d.from).flatMap((s) => given(project, s, key));
  return follow(project, doc, head, at).flatMap((f) => {
    const end = f.value !== undefined && until(f.doc, f.value), o = end && look(f.doc, { from: f.value, to: end }), e = o?.kind === 'object' && o.entries.every((x) => x.key) && o.entries.findLast((x) => x.key === key);
    if (!e || [doc, f.doc].some((x) => new RegExp(`\\.${key.replace(/\$/g, '\\$')}\\s*=[^=>]`).test(x.code))) return [];
    if (e.value.kind === 'name') return follow(project, f.doc, e.value.value, e.value.at);
    const fn = functionAt(f.doc, ...entryAt(e));
    return fn ? [{ fn: { ...fn, marked: fn.marked || told(f.doc, 0) } }] : [];
  });
}

// ---- What runs inside an animation
// The plugin of react-native-worklets marks the functions at these places by itself.
const PLACES = { __proto__: null, useAnimatedStyle: [0], useAnimatedProps: [0], useDerivedValue: [0], useAnimatedReaction: [0, 1], useFrameCallback: [0], useAnimatedScrollHandler: [0], useAnimatedGestureHandler: [0], withTiming: [2], withSpring: [2], withDecay: [1], withRepeat: [3], runOnUI: [0], scheduleOnUI: [0], runOnUISync: [0], runOnUIAsync: [0], executeOnUIRuntimeSync: [0], runOnRuntime: [1], scheduleOnRuntime: [1] };
const GESTURE = /^\.on(Begin|Start|Update|Change|End|Finalize|Touches(Down|Move|Up|Cancelled))$/, GESTURES = /^use(Tap|Pan|Pinch|Rotation|Fling|LongPress|Native|Manual|Hover)Gesture$/;
const MOVES = /^react-native-(reanimated|worklets)$/;
const ANY = /\buse(Animated(Style|Props|Reaction|ScrollHandler|GestureHandler)|DerivedValue|FrameCallback|[A-Z]\w+Gesture)\b|\bwithCallback\b|\bwith(Timing|Spring|Decay|Repeat)\b|\b(runOn|scheduleOn)[UR]|\bGesture\b/;
/** From where a bracket closes to where it opens. */
const backs = (doc) => (doc.got.back ??= new Map([...doc.got.pairs].map(([a, b]) => [b, a])));
/** Where `Gesture.Pan().minDistance(4).onUpdate` begins, seen from its last word. undefined when it begins with something else. */
function chain(doc, at) {
  const { code } = doc, back = backs(doc);
  for (let i = at; ;) {
    const m = /(?:^|[^\w$.])(Gesture\.\w+)$/.exec(code.slice(Math.max(0, i - 40), i));
    if (m) return i - m[1].length;
    const dot = before(code, i);
    if (code[dot - 1] !== '.') return undefined;
    const close = before(code, dot - 1) - 1, open = code[close] === ')' ? back.get(close) : undefined;
    if (open === undefined) return undefined;
    i = before(code, open);
    const word = /[\w$]+$/.exec(code.slice(Math.max(0, i - 60), i))?.[0];
    if (!word) return undefined;
    if (/(?:^|[^\w$.])Gesture\.\w+$/.test(code.slice(Math.max(0, i - 60), i))) continue;
    i -= word.length;
  }
}
/**
 * Drags meant for one direction that begin with every other one as well. Each condition is enough by itself, so a distance beside `activeOffsetX` lets a drag up or down
 * in too, and the page cannot be scrolled from there. A `failOffsetY` below the distance comes first and keeps it out. [{ at, along: 'X' | 'Y' }]
 */
export function eager(doc) {
  const out = [], drag = (at, get) => {
    const far = certain(doc, get('minDistance')), way = ['X', 'Y'].filter((x) => get(`activeOffset${x}`));
    if (typeof far !== 'number' || way.length !== 1) return;
    const stop = get(`failOffset${way[0] === 'X' ? 'Y' : 'X'}`), ends = stop && doc.code.slice(stop.from, stop.to).replace(/[[\]\s]/g, '').split(',').filter(Boolean).map(Number);
    if (ends && (ends.some(Number.isNaN) || (ends.length === 2 && ends.every((v) => Math.abs(v) < far)))) return;
    out.push({ at, along: way[0] });
  };
  if (doc.imports.Gesture?.from === 'react-native-gesture-handler') {
    const all = new Map();
    for (const c of doc.calls) {
      const word = /\.(minDistance|(?:active|fail)Offset[XY])$/.exec(c.name)?.[1], from = word && chain(doc, c.at + c.name.length - word.length - 1);
      if (from === undefined || !word || !/^Gesture\.Pan\b/.test(doc.code.slice(from, from + 12))) continue;
      if (!all.has(from)) all.set(from, new Map());
      all.get(from).set(word, c);
    }
    for (const set of all.values()) if (set.has('minDistance')) drag(set.get('minDistance').at + set.get('minDistance').name.length - 11, (n) => set.get(n)?.args[0]);
  }
  for (const c of doc.calls) if (c.name === 'usePanGesture' && doc.imports.usePanGesture?.from === 'react-native-gesture-handler') {
    const o = look(doc, c.args[0]);
    if (o?.kind !== 'object' || o.entries.some((e) => !e.key)) continue;
    const at = o.entries.find((e) => e.key === 'minDistance')?.at;
    if (at !== undefined) drag(at, (n) => o.entries.find((e) => e.key === n)?.value);
  }
  return out;
}
/** Gestures whose callbacks stay on the side of React, though Reanimated is there: the plugin marks them only when the chain begins with Gesture.X() itself, not with a variable or a question. [{ at: the first such callback, head }] */
export function unmoved(project, doc) {
  const { code } = doc, back = backs(doc), out = new Map();
  if (doc.imports.Gesture?.from !== 'react-native-gesture-handler' || /\.runOnJS\s*\(/.test(code) || told(doc, 0)) return [];
  const made = (from) => /^[\s(]*Gesture\s*\.\s*(?!Race|Simultaneous|Exclusive)[A-Z]/.test(code.slice(from, from + 80));
  // The last place before it that gives the name something.
  const named = (word, at) => { const m = [...code.slice(0, at).matchAll(new RegExp(`(?<![\\w$.])${word.replace(/\$/g, '\\$')}\\s*(?::[^=;,(){}]+)?=(?![=>])`, 'g'))].at(-1); return !!m && made(m.index + m[0].length); };
  for (const c of doc.calls) {
    if (!GESTURE.test(c.name.replace(/^[\w$]+(?=\.)/, '')) || !c.args[0] || chain(doc, c.at) !== undefined) continue;
    const f = functionAt(doc, c.args[0].from);
    if (!f || f.marked) continue;
    // Back to what the chain begins with.
    let i = c.at, head;
    for (const own = /^([\w$]+)\./.exec(c.name)?.[1]; !head;) {
      if (own) { head = { at: c.at, word: own }; break; }
      const dot = before(code, i);
      if (code[dot - 1] !== '.') break;
      const end = before(code, dot - 1), close = end - 1;
      if (code[close] !== ')') { const w = /(?<![\w$.])[A-Za-z_$][\w$]*$/.exec(code.slice(Math.max(0, end - 60), end))?.[0]; if (w) head = { at: end - w.length, word: w }; break; }
      const open = back.get(close);
      if (open === undefined) break;
      const start = before(code, open), w = /[\w$]+$/.exec(code.slice(Math.max(0, start - 60), start))?.[0];
      if (!w || /^(return|await)$/.test(w)) { head = { at: open, group: [open + 1, close] }; break; }
      i = start - w.length;
      // `pan.minDistance(4)`: the name before it is where it begins.
      const first = before(code, i), v = code[first - 1] === '.' && /(?<![\w$.)])\s*([A-Za-z_$][\w$]*)\s*$/.exec(code.slice(Math.max(0, first - 61), first - 1))?.[1];
      if (v) { head = { at: first - 1 - v.length, word: v }; break; }
    }
    if (!head || out.has(head.at)) continue;
    const it = head.word ? named(head.word, head.at) : /\?[^.]/.test(code.slice(...head.group)) && [...code.slice(...head.group).matchAll(/[?:]\s*(Gesture\s*\.|[A-Za-z_$][\w$]*)/g)].some((m) => m[1].startsWith('Gesture') || named(m[1], head.at));
    if (it) out.set(head.at, { at: c.at + (c.name.startsWith('.') ? 0 : head.word.length), head: head.word ?? 'a question' });
  }
  return moving(project, doc) ? [...out.values()] : [];
}
/** Whether what stands in a piece of code can be something else at the next render: it goes back to the size of the window or to a state. What comes in as a prop may stay as it is for ever, so it does not count. */
export function changes(doc, from, to, deep = 0) {
  const { code } = doc;
  return deep < 4 && [...code.slice(from, to).matchAll(/(?<![\w$.])[A-Za-z_$][\w$]*(?!\s*[:(\w$])/g)].some(([word]) => {
    const W = word.replace(/\$/g, '\\$'), m = [...code.slice(0, from).matchAll(new RegExp(`(?<![\\w$.])const\\s*(?:\\{[^{}=]*(?<![\\w$])${W}(?![\\w$])[^{}=]*\\}|\\[\\s*${W}\\s*,[^\\]=]*\\]|${W}(?![\\w$]))\\s*(?::[^=;,()]+)?=(?![=>])\\s*`, 'g'))].at(-1);
    // One at the top of the file is worked out once.
    if (!m || !around(doc, m.index).length) return false;
    const at = m.index + m[0].length;
    if (/^(React\.)?(useWindowDimensions|useSafeAreaFrame|useState|useReducer)\b/.test(code.slice(at, at + 40))) return true;
    return !/[{[]/.test(m[0]) && !/^(React\.)?use[A-Z]/.test(code.slice(at, at + 40)) && changes(doc, at, Math.min(from, /[;\n]|$/.exec(code.slice(at)).index + at), deep + 1);
  });
}
/** Whether a list is made anew with every render: it is written into the prop, or stands in the component without anything that keeps it. */
export function anew(doc, x) {
  const { code } = doc, at = skip(code, x.from), word = /^([A-Za-z_$][\w$]*)\s*$/.exec(code.slice(at, x.to))?.[1];
  if (!word) return code[at] === '[';
  const d = declared(doc, word, at);
  return d?.value !== undefined && d.scope[0] >= 0 && code[skip(code, d.value)] === '[';
}
/** Whether an app moves things with Reanimated. */
const moving = (project, doc) => Object.keys(doc.app.deps).some((k) => MOVES.test(k)) || project.docs.some((d) => d.app === doc.app && d.kind === 'jsx' && /['"]react-native-(reanimated|worklets)['"]/.test(d.text));
/** Every function of a file that runs inside an animation because of where it stands. */
function roots(project, doc) {
  return once(kept(project).roots, doc.path, () => {
    const out = [];
    if (!ANY.test(doc.text)) return out;
    // One that is given by its name is marked where it is declared. named: whether every version of the plugin does that here.
    const add = ([at, method], named = true) => {
      const own = functionAt(doc, at, method), m = !own && /^\s*([A-Za-z_$][\w$]*)\s*(?=[,)}\n]|as\b)/.exec(doc.code.slice(at, at + 80)), d = m ? declared(doc, m[1], at) : undefined;
      const f = own ?? d?.fn ?? (d?.value === undefined ? undefined : functionAt(doc, d.value));
      if (f) out.push(own || named ? f : { ...f, maybe: true });
    };
    const parts = (arg) => { const o = look(doc, arg); return o?.kind === 'object' && o.entries.every((e) => e.key) ? o.entries : undefined; };
    // Gestures run there only when Reanimated is in the app, and not after .runOnJS(true).
    const moves = moving(project, doc);
    const { deps } = doc.app, named = 'react-native-worklets' in deps || /^\D*[4-9]/.test(deps['react-native-reanimated'] ?? '');
    const quiet = new Set(doc.calls.filter((c) => c.name.endsWith('.runOnJS')).map((c) => chain(doc, c.at)));
    for (const c of doc.calls) {
      const name = c.name.split('.').at(-1), from = doc.imports[c.name.split('.')[0]]?.from;
      if (PLACES[name] && MOVES.test(from ?? '')) for (const n of PLACES[name]) {
        if (!c.args[n]) continue;
        const all = /Handler$/.test(name) ? parts(c.args[n]) : undefined;
        if (all) for (const e of all) add(entryAt(e)); else add([c.args[n].from]);
      }
      if (name === 'withTiming' && MOVES.test(from ?? '')) for (const e of (c.args[1] && parts(c.args[1])) ?? []) if (e.key === 'easing') add(entryAt(e), false);
      if (name === 'withCallback' && c.args[0]) {
        const first = /(?<![\w$.])([A-Z][\w$]*)(?:\s*\.\s*\w+\([^()]*\))*\s*\.$/.exec(doc.code.slice(Math.max(0, c.at - 200), c.at))?.[1] ?? c.name.split('.')[0];
        if (doc.imports[first]?.from === 'react-native-reanimated') add([c.args[0].from]);
      }
      if (PLACES[name] || !moves || quiet.has(undefined)) continue;
      if (GESTURE.test(c.name) && doc.imports.Gesture?.from === 'react-native-gesture-handler' && c.args[0]) {
        const at = chain(doc, c.at);
        if (at !== undefined && !quiet.has(at)) add([c.args[0].from], named);
      } else if (GESTURES.test(name) && from === 'react-native-gesture-handler') {
        const all = c.args[0] && parts(c.args[0]);
        if (all && !all.some((e) => /^(runOnJS|disableReanimated)$/.test(e.key))) for (const e of all) if (/^on[A-Z]/.test(e.key)) add(entryAt(e));
      }
    }
    return out;
  });
}
/** Whether a function was made on the other side: it stands in something that runs there. */
const there = (project, fn) => roots(project, fn.doc).some((r) => r.at === fn.at || (r.body <= fn.at && fn.at < (r.close ?? ends(r)))) || around(fn.doc, fn.at).some(([a]) => fn.doc.code[a] === '{' && told(fn.doc, a + 1));
/** Where a function without a block ends: at a comma, a semicolon, the bracket around it, or a line that begins something new. */
function ends({ doc, at, body }) {
  const { code } = doc, close = around(doc, at).at(-1)?.[1] ?? code.length;
  for (let i = body; i < close; i++) {
    const c = code[i], tag = c === '<' ? tagAt(doc, i) : undefined;
    if (c === ',' || c === ';' || (c === '\n' && !/([-=(,?:&|+*/!~]|=>|\s[<>])$/.test(code.slice(Math.max(body, i - 40), i).trimEnd()) && !/^([-?:&|+*/<>=.)]|instanceof\b|in\b|as\b)/.test(code.slice(skip(code, i), skip(code, i) + 12)))) return i;
    i = tag ? tag.end - 1 : '([{"\'`'.includes(c) ? doc.got.pairs.get(i) ?? i : i;
  }
  return close;
}
/** Whether it may be called there: by its own first line, or by the first line of its file. */
const marked = (fn) => fn.marked || (told(fn.doc, 0) && !around(fn.doc, fn.at).length);
/** All calls inside an animation to a function of the project that has no 'worklet': [{ doc, at, name, fn, setter, sets, alone }]. sets: it changes the state of React. alone: nobody waits for what it gives back. sent: a function that was written in there is sent to React, which only takes one from its own side. */
export function unmarked(project) {
  const out = [], seen = new Set(), todo = [];
  const enter = (fn) => { const key = `${fn.at} ${fn.doc.path}`; if (!seen.has(key)) { seen.add(key); todo.push(fn); } };
  for (const d of project.docs) if (d.kind === 'jsx' && ANY.test(d.text) && d.native && !d.failed) for (const r of roots(project, d)) if (!r.maybe && !asked(project, d, r.at)) enter(r);
  // A setting of react-native-worklets with which some files are there on both sides.
  const both = todo.length > 0 && project.docs.some((d) => /(^|\/)babel\.config\.\w+$/.test(d.path) && d.text.includes('importForwarding'));
  while (todo.length) {
    const fn = todo.pop(), { doc } = fn, { code } = doc, from = fn.body, to = fn.close ?? ends(fn), mine = doc.calls.filter((c) => c.at >= from && c.at < to);
    // `list.map(half)` calls half.
    for (const { name, args: [a] } of [...mine]) { const at = a && /\.(map|flatMap|filter|forEach|reduce|some|every|find|findIndex|sort)$/.test(name) ? skip(code, a.from) : a?.to, own = a && /^[A-Za-z_$][\w$]*(?=\s*$)/.exec(code.slice(at, a.to))?.[0]; if (own) mine.push({ name: own, at, end: a.to, args: [] }); }
    // The functions written in here that go to React, scheduleOnRN(() => { … }) or scheduleOnRN(done). In scheduleOnRN(setOpen(true)) the call comes first, that is no such one.
    const back = new Map();
    for (const c of mine) if (/^(scheduleOnRN|runOnJS)$/.test(c.name) && MOVES.test(doc.imports[c.name]?.from ?? '') && c.args[0]) {
      const [a] = c.args, by = /^\s*([\w$]+)\s*$/.exec(code.slice(a.from, a.to))?.[1];
      const f = functionAt(doc, a.from) ?? (by && follow(project, doc, by, c.at).find(({ fn: f }) => f?.doc === doc && f.at >= from && f.at < to)?.fn);
      if (f) back.set(c, { from: f.at, to: f.close ?? ends(f), marked: f.marked });
    }
    const sent = (at) => [...back.values()].some((b) => b.from <= at && at < b.to);
    const says = (c, more) => { if (phone(project, doc) && !away(project, doc, c.at)) out.push({ doc, at: c.at, name: c.name, ...more }); };
    for (const c of mine) {
      const [head, key] = c.name.split('.');
      // What stands in them never gets to run.
      if (sent(c.at)) continue;
      if (back.has(c)) { if (!back.get(c).marked && !asked(project, doc, c.at)) says(c, { sent: true }); continue; }
      if (!/^[\w$]+(\.[\w$]+)?$/.test(c.name) || !doc.got.bound.has(head)) continue;
      const last = before(code, c.at), next = skip(code, c.end);
      // `{ name(): Type { … } }` is no call, and `new Name()` is no function.
      if ((code[next] === ':' && /[{,;}]/.test(code[last - 1])) || /\bnew$/.test(code.slice(Math.max(0, last - 4), last))) continue;
      const all = key ? member(project, doc, head, key, c.at) : follow(project, doc, c.name, c.at);
      if (!all.length || asked(project, doc, c.at)) continue;
      for (const f of all) if (f.fn && marked(f.fn)) enter(f.fn);
      const wrong = all.find((f) => f.setter || (f.fn && !marked(f.fn) && !(both && f.fn.doc !== doc) && !there(project, f.fn)));
      if (!wrong) continue;
      const start = code[last - 1] === ')' ? backs(doc).get(last - 1) : last, own = /[;{}]/.test(code[last - 1]) || /\b(else|if)$/.test(code.slice(Math.max(0, before(code, start) - 6), before(code, start)));
      says(c, { fn: wrong.fn, setter: !!wrong.setter, sets: !!wrong.setter || /(?<![\w$.])set(?!Timeout|Interval|Immediate)[A-Z]\w*\(/.test(wrong.fn.doc.code.slice(wrong.fn.body, wrong.fn.close ?? ends(wrong.fn))), alone: own && /^[ \t]*(?:[;}\n]|$)/.test(code.slice(c.end, c.end + 40)) });
    }
  }
  return out;
}

// ---- What a component hands on
/** What React Native itself draws, and what gives an accessibilityRole straight to the system. */
const OWN = new Set('View Text Image Pressable TouchableOpacity TouchableHighlight TouchableNativeFeedback TouchableWithoutFeedback ScrollView FlatList SectionList TextInput Switch SafeAreaView KeyboardAvoidingView RectButton BorderlessButton BaseButton'.split(' '));
/** Whether this prop of an element reaches the system as it is. For a component of the project its own file is read. */
export const hands = (project, doc, tag, prop, deep = 0) => (tag.is ? OWN.has(tag.is) : leads(project, doc, tag.name, tag.at, prop, deep));
/** The same for a component by its name. */
function leads(project, doc, name, at, prop, deep) {
  if (deep > 4) return false;
  const [head, part, more] = name.split('.'), it = doc.imports[head];
  if (it && /^react-native(-gesture-handler|-reanimated)?$/.test(it.from)) return !more && OWN.has(part ?? it.name);
  if (!/^[A-Z][\w$]*$/.test(name)) return false;
  const all = follow(project, doc, name, at);
  return all.length > 0 && all.every((f) => (f.fn ? gives(project, f.fn, prop, deep) : built(project, f, prop, deep)));
}
/** A component that is made of another one: forwardRef(function Row() { … }), memo(Row), createAnimatedComponent(Pressable), soft ? Soft : Pressable. */
function built(project, { doc, value }, prop, deep) {
  if (value === undefined || deep > 4) return false;
  const c = doc.calls.find((x) => x.at === value);
  if (c) {
    if (!/^(\w+\.)*(forwardRef|memo|createAnimatedComponent)$/.test(c.name) || !c.args[0]) return false;
    const fn = functionAt(doc, c.args[0].from);
    return fn ? gives(project, fn, prop, deep) : one({ at: c.args[0].from, end: c.args[0].to });
  }
  const end = until(doc, value), v = end && look(doc, { from: value, to: end });
  return v?.kind === 'either' && v.of.every(one);
  function one({ at, end: to }) {
    const name = doc.code.slice(at, to).trim(), i = skip(doc.code, at);
    return /^[\w$.]+$/.test(name) ? leads(project, doc, name, i, prop, deep + 1) : built(project, { doc, value: i }, prop, deep + 1);
  }
}
function gives(project, fn, prop, deep) {
  const { doc } = fn, { code } = doc, [a, b] = fn.params, rests = new Set(), names = new Set();
  /** The names in `{ label, accessibilityRole: role = 'button', ...rest }`. */
  const open = (from) => {
    const to = doc.got.pairs.get(from), out = {};
    let s = from + 1;
    for (let i = s; i <= to; i++) { if (i < to && '([{"\'`'.includes(code[i])) { i = doc.got.pairs.get(i) ?? i; continue; } if (i < to && code[i] !== ',') continue; const m = /^\s*(?:(\.\.\.)\s*([\w$]+)|([\w$]+)\s*(?::\s*([\w$]+))?)/.exec(code.slice(s, i)); if (m?.[1]) out.rest = m[2]; else if (m?.[3] === prop) out.own = m[4] ?? m[3]; s = i + 1; }
    return out;
  };
  const take = (o) => { if (o.own) names.add(o.own); else if (o.rest) rests.add(o.rest); };
  const first = skip(code, a), whole = code[first] === '{' ? undefined : /^[\w$]+/.exec(code.slice(first, b))?.[0], to = fn.close ?? ends(fn);
  if (whole) { rests.add(whole); names.add(`${whole}.${prop}`); for (const m of code.slice(fn.body, to).matchAll(/\bconst\s*(\{)/g)) { const at = fn.body + m.index + m[0].length - 1, e = doc.got.pairs.get(at); if (e && new RegExp(`^\\s*(?::[^=;]*)?=\\s*${whole}\\s*(?:;|\\n)`).test(code.slice(e + 1, e + 200))) take(open(at)); } } else if (code[first] === '{') take(open(first)); else return false;
  return doc.tags.some((t) => {
    if (t.at < fn.body || t.at >= to || t.props.role || asked(project, doc, t.at)) return false;
    const p = t.props[prop], s = t.spreads.findLast((x) => rests.has(code.slice(x.from, x.to).trim().replace(/^\.\.\.\s*/, '')));
    if (p && (!s || s.at < p.at) ? !names.has(look(doc, p)?.value) : !s) return false;
    return hands(project, doc, t, prop, deep + 1);
  });
}
/** The values of a prop that reach the element, as [{ at, x }]: its own, and one out of {...a11y} when that is an object nobody has to guess. Not one that something behind it replaces. */
export function worn(doc, tag, prop) {
  const open = (s) => look(doc, { from: doc.code.indexOf('...', s.from) + 3, to: s.to }), p = tag.props[prop];
  // `({ accessibilityRole, ...rest })`: rest does not hold it.
  const left = (name) => /^[\w$]+$/.test(name) && doc.got.bound.get(name) === 1 && new RegExp(`[{,]\\s*${prop}(?![\\w$])[^{}]*\\.\\.\\.\\s*${name.replace(/\$/g, '\\$')}\\s*\\}`).test(doc.code);
  const without = (v, deep = 0) => !!v && deep < 5 && ((v.kind === 'name' && left(v.value)) || v.kind === 'nothing' || v.kind === 'bool' || (v.kind === 'object' && v.entries.every((e) => (e.spread ? without(look(doc, e.spread), deep + 1) : e.key && e.key !== prop))) || (v.kind === 'either' && v.of.every((o) => without(look(doc, o), deep + 1))) || (v.kind === 'maybe' && without(look(doc, v.value), deep + 1)));
  const all = p ? [{ at: p.at, x: p }] : [];
  for (const s of tag.spreads) { const o = open(s), n = o?.kind === 'object' ? o.entries.findLastIndex((e) => e.key === prop) : -1; if (n >= 0 && o.entries.slice(n).every((e) => e.key)) all.push({ at: s.at, x: o.entries[n].value }); }
  return all.filter(({ at }) => (!p || p.at <= at) && tag.spreads.every((s) => s.at <= at || without(open(s))));
}
/** The words a prop can have on Android: [{ value, at }]. One that is only for the web or an iPhone is left out. */
export function said(project, doc, x) {
  const go = (d, v, deep) => {
    const next = (o) => go(d, look(d, o), deep + 1);
    if (!v || deep > 8) return [];
    if (v.kind === 'string') return [v];
    if (v.kind === 'name') return named(d, v, deep);
    if (v.kind === 'maybe') return asks(project, d, v.when, v.at) ? [] : next(v.value);
    if (v.kind !== 'either') return [];
    const pick = !v.when && d.calls.find((c) => c.at === v.at && c.name === 'Platform.select');
    if (pick) { const { entries } = look(d, pick.args[0]), e = ['android', 'native', 'default'].map((k) => entries.find((o) => o.key === k)).find(Boolean); return e ? next(e.value) : []; }
    if (!v.when && ASKS.test(d.text.slice(v.at, v.end))) return [];
    if (!v.when || !asks(project, d, v.when, v.at)) return v.of.flatMap(next);
    const m = /^(?:(?:is_?)?web|Platform\.OS\s*([!=])==?\s*(['"])(\w+)\2)$/i.exec(v.when);
    return m ? next(v.of[m[3] && (m[3] === 'android') === (m[1] === '=') ? 0 : 1]) : [];
  };
  /** A const of another file, `ROLES.row` of one, a member of an enum, or the default of a prop: `({ accessibilityRole = 'option' })`. */
  function named(d, v, deep) {
    const [head, key, more] = v.value.split('.'), H = head.replace(/\$/g, '\\$'), text = (e, q) => ({ value: e.text.slice(q + 1, e.got.pairs.get(q)), at: q });
    if (more !== undefined) return [];
    if (key) for (const e of d.imports[head] ? sources(project, d, d.imports[head].from) : [d]) {
      const list = e.got.bound.get(head) === 1 && new RegExp(`\\benum\\s+${H}\\s*\\{`).exec(e.code), from = list && list.index + list[0].length, one = list && new RegExp(`(?<![\\w$])${key}\\s*=\\s*(?=["'])`).exec(e.code.slice(from, e.got.pairs.get(from - 1)));
      if (one) return [text(e, from + one.index + one[0].length)];
    }
    const all = follow(project, d, head, v.at).flatMap((f) => {
      const end = f.value !== undefined && until(f.doc, f.value), t = end && look(f.doc, { from: f.value, to: end });
      if (!t || !key) return t ? go(f.doc, t, deep + 1) : [];
      const n = t.kind === 'object' ? t.entries.findLastIndex((e) => e.key === key) : -1;
      return n >= 0 && t.entries.slice(n).every((e) => e.key) ? go(f.doc, look(f.doc, t.entries[n].value), deep + 1) : [];
    });
    if (all.length || key || d.got.bound.get(head) !== 1) return all;
    const m = new RegExp(`[{,]\\s*(?:[\\w$]+\\s*:\\s*)?${H}\\s*=\\s*(?=(["'])[^"'\n]*\\1\\s*[,}])`).exec(d.code), q = m && m.index + m[0].length, open = m && around(d, q).at(-1)?.[0];
    return m && d.code[open] === '{' && /(\(|\bconst)$/.test(d.code.slice(0, before(d.code, open))) ? [text(d, q)] : [];
  }
  return go(doc, look(doc, x), 0);
}
