// Swift, read by hand: the chains of a SwiftUI view, the closures they stand in, and the numbers and words in them.
// What it does not know it steps over. A chain is `Name(args) { … } label: { … } .modifier(args) { … }`.

const WORD = /[A-Za-z_\u0080-\uffff][\w\u0080-\uffff]*/y;
const HEADS = new Set('if guard while switch for catch'.split(' '));
const TYPES = new Set('struct class enum extension protocol actor'.split(' '));
const SKIP = new Set(('else do defer repeat return in where try await throw throws rethrows async is as some any static private fileprivate internal public open final override mutating nonmutating '
  + 'lazy weak unowned required convenience indirect inout nonisolated isolated dynamic optional default break continue fallthrough consuming borrowing package yield').split(' '));
const PAIR = { ')': '(', ']': '[', '}': '{' };

export function swift(text, out) {
  const { views, calls, strings, comments, pairs, consts, bound, types, imports } = out, to = text.length;
  let i = 0, within = null, place = '', maybe = false, header = false, seen = -1, last = null;
  const nodes = [];
  let waste = 0; // letters read for nothing. With too many of them it is no Swift we could read
  const stick = (re) => { re.lastIndex = i; const m = re.exec(text); return m; };
  const bind = (n) => bound.set(n, (bound.get(n) ?? 0) + 1);

  /** Past blanks and comments. True when a line ended. */
  function blank() {
    let line = false;
    for (; i < to; i++) {
      const c = text[i];
      if (c === '\n') line = true;
      else if (c === '/' && (text[i + 1] === '/' || text[i + 1] === '*')) {
        const at = i;
        if (text[i + 1] === '/') { const e = text.indexOf('\n', i); i = e < 0 ? to : e; } else {
          let deep = 0;
          for (; i < to; i++) { if (text[i] === '/' && text[i + 1] === '*') { deep++; i++; } else if (text[i] === '*' && text[i + 1] === '/') { i++; if (!--deep) { i++; break; } } }
        }
        if (at > seen) { comments.push({ at, end: i }); seen = at; }
        i--;
      } else if (c > ' ' && c !== '\u00a0' && c !== '\ufeff') break;
    }
    return line;
  }
  /** "words", """many lines""" and #"raw"#, with the code in \( … ). */
  function string() {
    const at = i, hashes = /^#*/.exec(text.slice(i, i + 9))[0], three = text.startsWith('"""', i + hashes.length);
    const end = (three ? '"""' : '"') + hashes, hole = `\\${hashes}(`;
    i += hashes.length + (three ? 3 : 1);
    const from = i;
    let sure = true;
    while (i < to && waste < 1e6) {
      if (text.startsWith(end, i)) { strings.push({ at: from, end: i, sure }); pairs.set(at, i + end.length - 1); i += end.length; return true; }
      if (text.startsWith(hole, i)) { sure = false; i += hole.length; const o = i - 1; inside(() => run(')')); if (text[i] === ')') pairs.set(o, i++); continue; }
      if (text[i] === '\\' && !hashes) { i += 2; continue; }
      if (text[i] === '\n' && !three) break;
      i++;
    }
    waste += i - at;
    i = at + 1;
    return false;
  }
  /** Runs with the settings of a new bracket, and puts the old ones back. */
  function inside(what, node = within, at = place, may = false) {
    const was = [within, place, maybe, header];
    within = node; place = at; maybe = may; header = false;
    what();
    [within, place, maybe, header] = was;
  }
  /** `<A, B>` after a name. The place behind it, or 0 when it is a comparison. */
  function generic() {
    let deep = 0;
    for (let e = i; e < to && e < i + 200; e++) {
      const c = text[e];
      if (c === '<') deep++;
      else if (c === '>') { if (text[e - 1] !== '-' && !--deep) return /^(?:[({.\])]|\s*\{)/.test(text.slice(e + 1, e + 12)) ? e + 1 : 0; } else if (!/[\w\s.,:&?!()[\]-]/.test(c)) return 0;
    }
    return 0;
  }
  /** Past a bracket whose inside says nothing about views: parameters, attributes, patterns. */
  function skip() {
    const open = [];
    for (; i < to; i++) {
      const c = text[i];
      if (c === '"' || (c === '#' && text[i + 1] === '"')) { inside(() => string()); i--; } else if (c === '/' && /[/*]/.test(text[i + 1] ?? '')) { blank(); i--; } else if (c === '(' || c === '[' || c === '{') open.push(i);
      else if (c === ')' || c === ']' || c === '}') { if (!open.length) return; pairs.set(open.pop(), i); if (!open.length) { i++; return; } }
    }
  }
  /** A `{`, with what a closure takes in front of `in`, up to and with the `}`. */
  function body(node = within, at = place, may = false) {
    const from = i++;
    const m = stick(/\s*(?:@\w+\s+)?(?:\[[^\]]*\]\s*)?(?:\([^()]*(?:\([^()]*\)[^()]*)*\)|[\w$]+(?:\s*,\s*[\w$]+)*)?\s*(?:async\s*)?(?:throws\s*)?(?:->\s*[^\n{]+?)?\s*\bin\b/y);
    if (m) { for (const x of m[0].slice(0, -2).matchAll(/[A-Za-z_]\w*/g)) bind(x[0]); i += m[0].length; }
    const inner = i;
    inside(() => run('}'), node, at, may);
    const end = i;
    if (text[i] === '}') pairs.set(from, i++);
    return { at: from, from: inner, to: end, end: i };
  }

  /** The rest of `func f(…) -> T where … {`. */
  function signature() {
    while (i < to) {
      const line = blank(), c = text[i];
      if (line && !/^(?:->|where\b|throws\b|rethrows\b|async\b|\{|\()/.test(text.slice(i, i + 9))) return;
      if (c === '{') { body(within, place); return; }
      if (c === '}' || c === ')' || c === ';') return;
      if (c === '(') { const at = i; skip(); for (const m of text.slice(at, i).matchAll(/([A-Za-z_]\w*)\s*:/g)) bind(m[1]); } else if (c === '[') skip();
      else { const w = stick(WORD); i += w ? w[0].length : c === '-' ? 2 : 1; }
    }
  }
  /** The type in `let x: Type = …`, up to what comes after it. */
  function type() {
    while (i < to) {
      const at = i, line = blank(), c = text[i];
      if (line && c !== '=' && !/^(?:->|&)/.test(text.slice(i, i + 2)) && !/(?:->|&|:)\s*$/.test(text.slice(Math.max(0, at - 3), at))) { i = at; return; }
      if (c === '=' || c === '{' || c === '}' || c === ',' || c === ')' || c === ';') return;
      if (c === '(' || c === '[') skip();
      else if (c === '<') i = generic() || i + 1;
      else { const w = stick(WORD); i += w ? w[0].length : text.startsWith('->', i) ? 2 : 1; }
    }
  }
  function variable(word) {
    blank();
    if (text[i] === '(') { const at = i; skip(); for (const m of text.slice(at, i).matchAll(/[A-Za-z_]\w*/g)) bind(m[0]); return; }
    const name = stick(WORD)?.[0];
    if (!name) return;
    bind(name); i += name.length;
    if (header) return;
    blankLine();
    if (text[i] === ':') { i++; type(); }
    const m = word === 'let' && stick(/\s*=\s*(-?[\d_]+(?:\.\d+)?|"[^"\\\n]*")[ \t]*(?=[\n;}]|\/\/|$)/y);
    if (m) consts.set(name, { fixed: true, at: i + m[0].indexOf(m[1]), ...literal(m[1]) });
    if (text[i] === '{') body(within, place);
  }
  const blankLine = () => { while (text[i] === ' ' || text[i] === '\t') i++; };
  /** `case .a(let x), .b:` in a switch, or `case a, b(String)` in an enum. */
  function pattern() {
    let before = ',';
    while (i < to) {
      const line = blank(), c = text[i];
      if (line && before !== ',') return;
      if (c === ':') { i++; return; }
      if (c === '}' || c === ';' || c === undefined) return;
      before = c;
      if (c === '(' || c === '[' || c === '{') skip();
      else if (c === '"') inside(() => string());
      else { const w = stick(WORD); i += w ? w[0].length : 1; }
    }
  }

  /** Reads until the bracket `close` that nobody opened here. `list`: also stops at a comma. */
  function run(close, list) {
    let word = '';
    while (i < to) {
      const line = blank(), c = text[i];
      if (i >= to || c === close || (list && c === ',')) return;
      if (header && c === '{') return;
      if (c in PAIR) { if (close && c === '}') return; i++; continue; }
      if (c === '{') { body(within, place, maybe || word === 'else'); word = '}'; continue; }
      if (c === '@') { i++; const w = stick(/[\w.]+/y); i += w ? w[0].length : 0; if (text[i] === '(') skip(); continue; }
      if (c === '#') {
        if (stick(/#(?:if|elseif|else|endif|warning|error|sourceLocation|line)\b/y)) { const e = text.indexOf('\n', i); i = e < 0 ? to : e; continue; }
        if (text[i + 1] === '/') { const e = text.indexOf('/#', i + 2); i = e < 0 ? i + 2 : e + 2; continue; }
      }
      const w = stick(WORD)?.[0];
      if (w) {
        if (HEADS.has(w)) {
          i += w.length;
          if (w === 'while' && word === '}' && !line) continue; // the end of repeat { … } while
          const was = header;
          header = true; run(close, list); header = was;
          if (text[i] === '{') body(within, place, true);
          word = '}';
          continue;
        }
        if (w === 'case' && !header) { i += 4; pattern(); continue; }
        if (w === 'func' || w === 'subscript' || w === 'deinit' || (w === 'init' && /^init[?!]?\s*[(<]/.test(text.slice(i, i + 8)))) {
          i += w.length;
          if (w === 'func') { blank(); const n = stick(/[^\s(<]+/y); if (n) { bind(n[0]); i += n[0].length; } }
          if (text[i] === '<') i = generic() || i + 1;
          signature();
          continue;
        }
        if (TYPES.has(w) && stick(/\w+\s+(?!func\b|var\b|let\b)[A-Za-z_`]/y)) {
          const at = i, m = stick(/\w+\s+([\w.`]+)([^{]*)/y);
          const t = { kind: w, name: m[1], conforms: (/^\s*(?:<[^{]*?>)?\s*:([^{]*)/.exec(m[2])?.[1] ?? '').split(/\bwhere\b/)[0].split(',').map((s) => s.trim()).filter(Boolean), at, end: to };
          types.push(t); i += m[0].length;
          if (text[i] === '{') body(null, '');
          t.end = i;
          continue;
        }
        if (w === 'var' || w === 'let') { i += 3; variable(w); word = w; continue; }
        if (w === 'import') { const m = stick(/import[ \t]+(?:\w+[ \t]+)?([\w.]+)/y); if (m) { imports[m[1]] = { from: m[1], name: m[1], at: i }; i += m[0].length; } else i += 6; continue; }
        if (/^(typealias|associatedtype|precedencegroup|operator)$/.test(w)) { const e = text.indexOf('\n', i); i = e < 0 ? to : e; continue; }
        if (SKIP.has(w) || (/^(get|set|willSet|didSet|_read|_modify)$/.test(w) && /^\w+\s*(?:\(\w+\)\s*)?(?:async\s*|throws\s*)*\{/.test(text.slice(i, i + 60)))) { i += w.length; word = w; if (/^(set|willSet|didSet)$/.test(w)) { blank(); if (text[i] === '(') skip(); } continue; }
      }
      if (w || /[\d"([.$`\\#]/.test(c)) { if (text.startsWith('..', i)) { i += text[i + 2] === '.' || text[i + 2] === '<' ? 3 : 2; continue; } const at = i; last = chain(); if (i === at) i++; word = 'value'; continue; }
      i++; word = c;
    }
  }

  function args(node, spot) {
    const list = [], open = i++;
    for (;;) {
      blank();
      if (i >= to || text[i] === ')' || text[i] === '}') break;
      const l = stick(/`?([A-Za-z_]\w*)`?\s*:/y);
      if (l) { i += l[0].length; blank(); }
      const at = i, label = l?.[1] ?? '';
      last = null;
      inside(() => run(')', true), node, spot || label);
      let end = i;
      while (end > at && text[end - 1] <= ' ') end--;
      const a = { label, at, end, ...literal(text.slice(at, end), pairs.get(at) === end - 1) };
      if (last?.at === at && last.end >= end) a.chain = last;
      list.push(a);
      if (text[i] !== ',') break;
      i++;
    }
    if (text[i] === ')') pairs.set(open, i++);
    return list;
  }

  /** One chain, from its first name to its last modifier. */
  function chain() {
    const at = i, c = text[i];
    const node = { kind: 'view', name: '', at, end: at, args: [], closures: [], modifiers: [], parent: within, place, maybe, children: [] };
    let named = false;
    const w = stick(/#?[$`]?[A-Za-z_\u0080-\uffff][\w\u0080-\uffff]*`?|\$\d+/y)?.[0] ?? (c === '.' ? stick(/\.\s*`?[A-Za-z_][\w]*`?/y)?.[0].replace(/\s/g, '') : undefined);
    if (w) {
      named = true;
      i += c === '.' ? stick(/\.\s*`?[A-Za-z_][\w]*`?/y)[0].length : w.length;
      nodes.push(node); within?.children.push(node);
      if (text[i] === '<') i = generic() || i;
    } else if (c === '"' || c === '#') { if (!string()) return null; } else if (c === '(' || c === '[') { const o = i++; inside(() => { do { run(c === '(' ? ')' : ']', true); } while (text[i] === ',' && ++i); }, within, place, maybe); if (text[i] === (c === '(' ? ')' : ']')) pairs.set(o, i++); } else if (c === '\\') i += stick(/\\[\w.?!$]*/y)[0].length;
    else if (c >= '0' && c <= '9') i += stick(/0[xob][\da-fA-F_]+|[\d_]+(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?/y)[0].length;
    else return null;

    const links = [{ name: w ?? '', at, args: null, closures: [], end: i }];
    let os = false;
    for (;;) {
      const link = links.at(-1), spot = links.length > 1 && !merges(links) ? `.${link.name}` : '';
      if (text[i] === '(' && !link.args && !link.closures.length && named) { link.args = args(node, spot); link.end = i; continue; }
      if (text[i] === '(' || text[i] === '[') { const o = i, e = text[i] === '(' ? ')' : ']'; i++; inside(() => { do { run(e, true); } while (text[i] === ',' && ++i); }, node, spot); if (text[i] === e) pairs.set(o, i++); else break; continue; }
      if ((text[i] === '?' && /[.([!?]/.test(text[i + 1] ?? '')) || (text[i] === '!' && text[i + 1] !== '=')) { i++; continue; }
      const save = i;
      blankLine();
      if (text[i] === '{' && !header && named && !link.closures.length) {
        link.closures.push({ label: '', ...body(node, spot) });
        for (let m; (m = stick(/\s*(?!default\b)([A-Za-z_]\w*)\s*:\s*(?=\{)/y));) { i += m[0].length; link.closures.push({ label: m[1], ...body(node, spot || m[1]) }); }
        link.end = i;
        continue;
      }
      blank();
      // `#if os(iOS)` between two modifiers: what stands in it counts only sometimes.
      const d = stick(/#(?:if|elseif|else|endif)\b[^\n]*/y);
      if (d) {
        i += d[0].length; blank();
        while (stick(/#(?:if|elseif|else|endif)\b[^\n]*/y)) { i += stick(/#[^\n]*/y)[0].length; blank(); }
        const on = !/^#endif/.test(d[0]);
        if (!(on ? /^\.\s*[A-Za-z_]/.test(text.slice(i, i + 20)) : os)) { i = save; break; }
        os = on;
      }
      const m = stick(/\.\s*(`?[A-Za-z_][\w]*`?|\d+)/y);
      if (!m) { if (d) continue; i = save; break; }
      links.push({ name: m[1], at: i, args: null, closures: [], end: i + m[0].length, ...(os ? { maybe: true } : {}) });
      i += m[0].length;
      if (text[i] === '<') i = generic() || i;
    }
    node.end = links.at(-1).end;
    if (!named) { node.name = ''; for (const l of links.slice(1)) finish(l, `.${l.name}`, node); return node; }
    // `Font.system(size: 3)` and `Foo.Bar()` are one name. In `Color.red.opacity(0.5)` the opacity changes the red.
    let k = 1;
    while (k < links.length && merges(links.slice(0, k + 1))) k++;
    const own = links[k - 1];
    node.name = links.slice(0, k).map((l) => l.name).join('.').replace(/^self\.(?=.)/, '').replace(/`/g, '');
    node.args = own.args ?? []; node.closures = own.closures; node.called = !!own.args || own.closures.length > 0; node.headEnd = own.end;
    node.modifiers = links.slice(k).map((l) => ({ ...l, args: l.args ?? [], called: !!l.args || l.closures.length > 0 }));
    if (node.called) finish(own, node.name, node);
    for (const l of links.slice(k)) if (l.args || l.closures.length) finish(l, `.${l.name}`, node);
    return node;
  }
  /** Whether the last link belongs to the name, and is no modifier. */
  function merges(links) {
    if (links.length < 2) return true;
    const up = links.slice(0, -1), before = up.at(-1), it = links.at(-1);
    if (up.some((l) => l.args || l.closures.length)) return false;
    return !(it.args || it.closures.length || text[i] === '(' || /^\s*\{/.test(text.slice(i, i + 9))) || /^[A-Z]/.test(it.name) || /^[A-Z]/.test(before.name);
  }
  const finish = (l, name, node) => calls.push({ name, at: l.at, end: l.end, args: l.args ?? [], closures: l.closures, view: node, parent: node.parent });

  while (i < to) { run(''); if (i < to) i++; }
  for (const n of nodes) if (/^#?[A-Z]/.test(n.name) || (n.modifiers.some((m) => m.called) && !n.name.startsWith('.'))) views.push(n);
  for (const l of [views, calls, strings]) l.sort((a, b) => a.at - b.at);
}
/** What a piece of Swift says for certain. */
export function literal(src, whole) {
  if (/^-?\d[\d_]*(?:\.\d+)?$/.test(src)) return { kind: 'number', value: +src.replace(/_/g, ''), sure: true };
  if (src === 'true' || src === 'false') return { kind: 'bool', value: src === 'true', sure: true };
  if (/^#*"/.test(src) && (whole || /^"[^"\\\n]*"$/.test(src))) return { kind: 'string', value: src.replace(/^#*(?:"""\n?|")|(?:"""|")#*$/g, '').replace(/\\(["\\nt'])/g, (_, c) => ({ n: '\n', t: '\t' }[c] ?? c)), sure: !/\\#*\(/.test(src) };
  return { kind: src[0] === '{' ? 'closure' : 'code', value: src, sure: false };
}
