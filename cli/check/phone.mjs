// What ends an app on a phone while a browser shows nothing. The rules that ask here stand in native.mjs:
//   unmarked(project)               calls inside an animation that go to a function that is not made for it
//   asked(project, doc, at)         whether somebody asked on the way here what this runs on
//   phone(project, doc)             whether a phone ever draws what stands in this file
//   hands(project, doc, tag, prop)  whether a component gives this prop on to one of React Native's own
//   stays(doc, tag, prop)           whether nothing behind a prop replaces it
//   said(project, doc, prop)        the words it can have on a phone
// The names of a file are followed to where they are declared, also into other files. What cannot be followed is nobody's fault.
import { look } from './read.mjs';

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
const ASKS = /(?<![a-z])[wW]eb(?![a-z])|Web(?![a-z])|WEB|(?<![a-z])[nN]ative(?![a-zA-Z])|Native(?![a-zA-Z])|NATIVE|(?<![a-z])i[oO][sS](?![a-z])|I[oO][sS](?![a-z])|[aA]ndroid|ANDROID|[dD]esktop|DESKTOP|[bB]rowser|BROWSER|\bPlatform\b|\btypeof\b|[rR]untime|RUNTIME|_WORKLET|[iI]sWorklet|\b(window|document|DOM)\b/;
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

// ---- Functions
/** The function that begins at a place: { doc, at, params, open, close, marked }. open: where its block begins, when it has one. undefined when it is none. */
function functionAt(doc, i) {
  const { code } = doc, { pairs } = doc.got, at = (i = skip(code, i));
  if (/^async\b(?!\s*=>)/.test(code.slice(i, i + 7))) i = skip(code, i + 5);
  const word = /^function\b\s*\*?\s*([\w$]*)\s*/.exec(code.slice(i, i + 200));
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

// ---- What runs inside an animation
// The plugin of react-native-worklets marks the functions at these places by itself.
const PLACES = { __proto__: null, useAnimatedStyle: [0], useAnimatedProps: [0], useDerivedValue: [0], useAnimatedReaction: [0, 1], useFrameCallback: [0], useAnimatedScrollHandler: [0], withTiming: [2], withSpring: [2], withDecay: [1], withRepeat: [3], runOnUI: [0], scheduleOnUI: [0], runOnUISync: [0], runOnUIAsync: [0], executeOnUIRuntimeSync: [0], runOnRuntime: [1], scheduleOnRuntime: [1] };
const GESTURE = /^\.on(Begin|Start|Update|Change|End|Finalize|Touches(Down|Move|Up|Cancelled))$/, GESTURES = /^use(Tap|Pan|Pinch|Rotation|Fling|LongPress|Native|Manual|Hover)Gesture$/;
const MOVES = /^react-native-(reanimated|worklets)$/;
const ANY = /\buse(Animated(Style|Props|Reaction|ScrollHandler)|DerivedValue|FrameCallback)\b|\bwith(Timing|Spring|Decay|Repeat)\b|\b(runOn|scheduleOn)[UR]|\bGesture\b/;
/** Where `Gesture.Pan().minDistance(4).onUpdate` begins, seen from its last word. undefined when it begins with something else. */
function chain(doc, at) {
  const { code } = doc, back = (doc.got.back ??= new Map([...doc.got.pairs].map(([a, b]) => [b, a])));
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
/** Every function of a file that runs inside an animation because of where it stands. */
function roots(project, doc) {
  return once(kept(project).roots, doc.path, () => {
    const out = [];
    if (!ANY.test(doc.text)) return out;
    const add = (at) => { const f = functionAt(doc, at); if (f) { out.push(f); return; } const m = /^\s*([A-Za-z_$][\w$]*)\s*(?=[,)}\n]|as\b)/.exec(doc.code.slice(at, at + 80)); const d = m && declared(doc, m[1], at); if (d?.fn) out.push(d.fn); else if (d?.value !== undefined) { const g = functionAt(doc, d.value); if (g) out.push(g); } };
    const parts = (arg) => { const o = look(doc, arg); return o?.kind === 'object' && o.entries.every((e) => e.key) ? o.entries : undefined; };
    // Gestures run there only when Reanimated is in the app, and not after .runOnJS(true).
    const moves = Object.keys(doc.app.deps).some((k) => MOVES.test(k)) || project.docs.some((d) => d.app === doc.app && d.kind === 'jsx' && /['"]react-native-(reanimated|worklets)['"]/.test(d.text));
    const quiet = new Set(doc.calls.filter((c) => c.name.endsWith('.runOnJS')).map((c) => chain(doc, c.at)));
    for (const c of doc.calls) {
      const name = c.name.split('.').at(-1), from = doc.imports[c.name.split('.')[0]]?.from;
      if (PLACES[name] && MOVES.test(from ?? '')) for (const n of PLACES[name]) {
        if (!c.args[n]) continue;
        const all = name === 'useAnimatedScrollHandler' ? parts(c.args[n]) : undefined;
        if (all) for (const e of all) add(e.value.kind === 'function' && e.value.at === e.at ? e.at + e.key.length : e.value.at); else add(c.args[n].from);
      } else if (!moves || quiet.has(undefined)) continue;
      else if (GESTURE.test(c.name) && doc.imports.Gesture?.from === 'react-native-gesture-handler' && c.args[0]) {
        const at = chain(doc, c.at);
        // A function that has a name is only marked by newer versions of the plugin.
        if (at !== undefined && !quiet.has(at)) { const f = functionAt(doc, c.args[0].from); if (f) out.push(f); }
      } else if (GESTURES.test(name) && from === 'react-native-gesture-handler') {
        const all = c.args[0] && parts(c.args[0]);
        if (all && !all.some((e) => /^(runOnJS|disableReanimated)$/.test(e.key))) for (const e of all) if (/^on[A-Z]/.test(e.key)) { const f = functionAt(doc, e.value.at); if (f) out.push(f); }
      }
    }
    return out;
  });
}
/** Whether a function was made on the other side: it stands in something that runs there. */
const there = (project, fn) => roots(project, fn.doc).some((r) => r.at === fn.at || (r.body <= fn.at && fn.at < (r.close ?? ends(r)))) || around(fn.doc, fn.at).some(([a]) => fn.doc.code[a] === '{' && told(fn.doc, a + 1));
/** Where a function without a block ends. */
const ends = (fn) => { const [, close] = around(fn.doc, fn.at).at(-1) ?? [0, fn.doc.code.length]; return Math.min(close, walk(fn.doc, fn.body, close, (c) => c === ',' || c === ';')); };
/** Whether it may be called there: by its own first line, or by the first line of its file. */
const marked = (fn) => fn.marked || (told(fn.doc, 0) && !around(fn.doc, fn.at).length);
/** All calls inside an animation to a function of the project that has no 'worklet': [{ doc, at, name, fn, setter, alone }]. alone: nobody waits for what it gives back. */
export function unmarked(project) {
  const out = [], seen = new Set(), todo = [];
  const enter = (fn) => { const key = `${fn.at} ${fn.doc.path}`; if (!seen.has(key)) { seen.add(key); todo.push(fn); } };
  for (const d of project.docs) if (d.kind === 'jsx' && ANY.test(d.text) && d.native && !d.failed) for (const r of roots(project, d)) if (!asked(project, d, r.at)) enter(r);
  // A setting of react-native-worklets with which some files are there on both sides.
  const both = todo.length > 0 && project.docs.some((d) => /(^|\/)babel\.config\.\w+$/.test(d.path) && d.text.includes('importForwarding'));
  while (todo.length) {
    const fn = todo.pop(), { doc } = fn, { code } = doc, from = fn.body, to = fn.close ?? ends(fn), mine = doc.calls.filter((c) => c.at >= from && c.at < to);
    // scheduleOnRN(() => { … }) is on the side of React again.
    const back = mine.filter((c) => /^(scheduleOnRN|runOnJS)$/.test(c.name) && c.args[0]).map((c) => c.args[0]);
    for (const c of mine) {
      if (!/^[\w$]+$/.test(c.name) || !doc.got.bound.has(c.name) || back.some((b) => b.from <= c.at && c.at < b.to)) continue;
      const last = before(code, c.at), next = skip(code, c.end);
      // `{ name(): Type { … } }` is no call, and `new Name()` is no function.
      if ((code[next] === ':' && /[{,;}]/.test(code[last - 1])) || /\bnew$/.test(code.slice(Math.max(0, last - 4), last))) continue;
      const all = follow(project, doc, c.name, c.at);
      if (!all.length || asked(project, doc, c.at)) continue;
      for (const f of all) if (f.fn && marked(f.fn)) enter(f.fn);
      const wrong = all.find((f) => f.setter || (f.fn && !marked(f.fn) && !(both && f.fn.doc !== doc) && !there(project, f.fn)));
      if (wrong && phone(project, doc)) out.push({ doc, at: c.at, name: c.name, fn: wrong.fn, setter: !!wrong.setter, alone: /[;{}]/.test(code[last - 1]) && /[;}]/.test(code[next] ?? ';') });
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
  const end = [...doc.got.consts.values()].find((x) => skip(doc.code, x.at) === value)?.end, v = end && look(doc, { from: value, to: end });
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
/** Whether a prop stays as it is written: whatever {...spread} stands behind it does not hold the same one. */
export function stays(doc, tag, prop) {
  const p = tag.props[prop], without = (v, deep = 0) => !!v && deep < 5 && (v.kind === 'nothing' || v.kind === 'bool' || (v.kind === 'object' && v.entries.every((e) => (e.spread ? without(look(doc, e.spread), deep + 1) : e.key && e.key !== prop))) || (v.kind === 'either' && v.of.every((o) => without(look(doc, o), deep + 1))) || (v.kind === 'maybe' && without(look(doc, v.value), deep + 1)));
  return tag.spreads.every((s) => s.at < p.at || without(look(doc, { from: doc.code.indexOf('...', s.from) + 3, to: s.to })));
}
/** The words a prop can have on a phone: [{ value, at }]. One that is only for the web is left out. */
export function said(project, doc, x) {
  const go = (v, deep) => {
    if (!v || deep > 8) return [];
    if (v.kind === 'string') return [v];
    if (v.kind === 'maybe') return asks(project, doc, v.when, x.from) ? [] : go(look(doc, v.value), deep + 1);
    if (v.kind !== 'either' || (!v.when && ASKS.test(doc.text.slice(v.at, v.end)))) return [];
    if (v.when && asks(project, doc, v.when, x.from)) return /^(is_?web|web|Platform\.OS\s*===?\s*(['"])web\2)$/i.test(v.when) ? go(look(doc, v.of[1]), deep + 1) : [];
    return v.of.flatMap((o) => go(look(doc, o), deep + 1));
  };
  return go(look(doc, x), 0);
}
