// JavaScript, TypeScript and JSX, read by hand in one pass.
// It does not understand the language. It only knows where a string, a template, a regular expression, a comment, a
// bracket and an element begin and end, and whether a `<` or a `/` stands where a value may begin. That is enough for
// the rules, and it survives every new syntax. What looks like an element and is none (`<T,>(x: T) => x`, a cast,
// a comparison) is given up, and reading goes on right after that `<`.

const GIVE_UP = new Error('give up');
const WORD = /[A-Za-z_$\u0080-\uffff][\w$\u0080-\uffff]*/y;
const NUMBER = /0[xob][\da-f_]+n?|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:e[+-]?\d+)?n?/iy;
const REGEX = /\/(?![*/])(?:[^\\/[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[a-z]*/y;
const NAME = /[A-Za-z_$\u0080-\uffff][\w$\u0080-\uffff-]*(?:[.:][A-Za-z_$][\w$-]*)*/y;
const GENERIC = /<\s*(?:const\s+)?[\w$]+\s*(?:,|extends\s+(?![=>/]))/y;
const IMPORT = /import\s+(type\s+)?(?:([\w$]+)\s*,?\s*)?(?:\*\s*as\s+([\w$]+)|\{([^}'"]*)\})?\s*from\s*(["'])([^"'\n]*)\5/y;
// After these words a value begins, so `<` is an element and `/` a regular expression.
const BEFORE_VALUE = new Set('return typeof instanceof in of new delete void throw case do else yield await default'.split(' '));
const HEADS = new Set('if for while switch with catch'.split(' '));
const NO_CALL = new Set([...BEFORE_VALUE, ...HEADS, 'function', 'import', 'super', 'async', 'constructor']);
const PAIR = { '>': '<', ')': '(', ']': '[', '}': '{' };
const JOINS = new Set('in instanceof as satisfies of'.split(' '));
const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', hellip: '…', times: '×', middot: '·', bull: '•', copy: '©', larr: '←', rarr: '→', laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’' };
export const plainText = (s) => (s.includes('&') ? s.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, d, h, n) => (n ? ENTITY[n] ?? all : String.fromCodePoint(Math.min(0x10ffff, d ? +d : parseInt(h, 16))))) : s);

/** Fills `out` with what stands between two offsets of a text. `jsx`: whether elements may occur.
 *  `brace`: stop at the } that closes what began before `from`. Gives back where it stopped. */
export function script(text, from, to, jsx, out, brace) {
  const { tags, calls, strings, comments, texts, pairs, bound, consts, imports, tagged } = out;
  let i = from, within = null, holder = null, call = null, waste = 0;
  const lost = new Set(), limit = 200_000 + (to - from) * 10;
  // Where the last end tag of each name stands. An element without one after it is none.
  const ends = new Map();
  if (jsx) for (const m of text.slice(from, to).matchAll(/<\/\s*([\w$.:\u0080-\uffff-]*)/g)) ends.set(m[1], from + m.index);

  const stick = (re) => { re.lastIndex = i; const m = re.exec(text); return m && re.lastIndex <= to ? m : null; };
  const bind = (name) => bound.set(name, (bound.get(name) ?? 0) + 1);
  const bindAll = (a, b) => { for (const m of text.slice(a, b).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').matchAll(/[A-Za-z_$][\w$]*/g)) bind(m[0]); };
  const mark = () => [tags.length, calls.length, strings.length, comments.length, texts.length, tagged.length, within, holder, call];
  const back = (m) => { [tags, calls, strings, comments, texts, tagged].forEach((l, n) => { l.length = m[n]; }); [within, holder, call] = m.slice(6); };

  function comment() {
    const at = i, block = text[i + 1] === '*';
    const e = text.indexOf(block ? '*/' : '\n', i + 2);
    i = e < 0 || e > to ? to : e + (block ? 2 : 0);
    comments.push({ at, end: i });
  }
  function space() {
    for (; i < to; i++) {
      const c = text.charCodeAt(i);
      if (c === 47 && (text[i + 1] === '/' || text[i + 1] === '*')) { comment(); i--; } else if (c > 32 && c !== 160 && c !== 0xfeff) return;
    }
  }
  /** 'a string' or "one". Without its end on the same line it is no string (an apostrophe in a place we misread). */
  function quoted(q) {
    if (waste > limit) return false;
    let e = i + 1;
    for (; e < to; e++) {
      const c = text[e];
      if (c === '\\') { if (text[e + 1] === '\r') e++; e++; } else if (c === q) { strings.push({ at: i + 1, end: e }); pairs.set(i, e); i = e + 1; return true; } else if (c === '\n') break;
    }
    waste += e - i;
    return false;
  }
  function template() {
    const at = i++;
    for (let s = i; ;) {
      if (i >= to) throw GIVE_UP;
      const c = text[i];
      if (c === '\\') i += 2;
      else if (c === '`') { strings.push({ at: s, end: i }); pairs.set(at, i++); return at; }
      else if (c === '$' && text[i + 1] === '{') { strings.push({ at: s, end: i }); const o = ++i; i++; code(true); pairs.set(o, i++); s = i; }
      else i++;
    }
  }
  /** The end of `<A, B>` when it can only be a list of types, otherwise 0. */
  function types(at) {
    const deep = [];
    for (let e = at, last = Math.min(to, at + 1500); e < last; e++) {
      const c = text[e];
      if (c === '=' && text[e + 1] === '>') { e++; continue; }
      if (c === '<' || c === '(' || c === '[' || c === '{') deep.push(c);
      else if (c === '>' || c === ')' || c === ']' || c === '}') { if (deep.pop() !== PAIR[c]) return 0; if (!deep.length) return e + 1; }
      else if (c === '"' || c === "'") { e = text.indexOf(c, e + 1); if (e < 0) return 0; }
      else if ((c === '&' || c === '|') && text[e + 1] === c) return 0;
      else if ((c === ';' && !deep.includes('{')) || c === '+' || c === '%' || (c === '=' && !deep.includes('{'))) return 0;
    }
    return 0;
  }

  /** Reads code. Inside an element or a template (`inner`) it stops at the } that closes it. */
  function code(inner) {
    const open = [];
    // ready: a value may begin here. chain: the name so far, `a.b.c`. was: the last token.
    let ready = true, chain = null, was = '', dot = false, line = false, end = i, decl = null;
    const token = (t, r) => { ready = r; was = t; chain = null; dot = false; end = i; };
    const settle = (e) => {
      if (!decl.name) bindAll(decl.from, decl.at || e); // every name in `{ a, b: c }`
      else if (decl.at) consts.set(decl.name, { at: decl.at, end: e, fixed: decl.fixed, typed: decl.typed });
      decl = decl.up;
    };
    for (;;) {
      const s = i;
      space();
      if (!line && s < i && text.slice(s, i).includes('\n')) line = true;
      if (i >= to) { while (decl) settle(end); if (inner) throw GIVE_UP; return; }
      const c = text[i], n = text[i + 1], at = i;
      const wordy = /[\w$\u0080-\uffff"'`{@#]/.test(c);
      // A line that begins with a word ends the value before it.
      if (decl && line && wordy && decl.deep === open.length && (!ready || was === '}')) { const w = stick(WORD)?.[0]; if (!w || !JOINS.has(w)) settle(end); }
      const fresh = line || was === '' || was === ';' || was === '}' || was === '{';
      line = false;

      if (c === '"' || c === "'") { if (quoted(c)) token('value', false); else { i++; token(c, true); } continue; }
      if (c === '`') {
        const m = mark(), name = chain?.name;
        try { template(); if (name) tagged.push({ name, at, end: i, tag: within }); token('value', false); } catch (e) {
          if (e !== GIVE_UP || inner) throw e;
          back(m); waste += i - at; i = waste > limit ? to : at + 1; token(c, true); out.partial = true;
        }
        continue;
      }
      if ((c >= '0' && c <= '9') || (c === '.' && n >= '0' && n <= '9')) { stick(NUMBER); i = Math.max(i + 1, NUMBER.lastIndex); token('value', false); continue; }
      const w = stick(WORD)?.[0];
      if (w) {
        if (dot) { chain = { at: chain ? chain.at : i, name: `${chain ? chain.name : ''}.${w}` }; i += w.length; ready = false; was = 'name'; dot = false; end = i; continue; }
        if (w === 'import' && fresh) {
          const m = stick(IMPORT);
          if (m) {
            const add = (local, name, type) => { bind(local); imports[local] = { from: m[6], name, type: !!(m[1] || type), at }; };
            if (m[2]) add(m[2], 'default');
            if (m[3]) add(m[3], '*');
            for (const x of (m[4] ?? '').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').split(',')) { const y = /^\s*(type\s+)?([\w$]+)(?:\s+as\s+([\w$]+))?\s*$/.exec(x); if (y) add(y[3] ?? y[2], y[2], y[1]); }
            const last = at + m[0].length;
            strings.push({ at: last - 1 - m[6].length, end: last - 1 });
            pairs.set(last - 2 - m[6].length, last - 1);
            i = last; token('value', false);
            continue;
          }
        }
        i += w.length;
        if ((w === 'const' || w === 'let' || w === 'var') && was !== 'as') {
          const m = /\s+(?:(?!enum\b)([A-Za-z_$][\w$]*)|[{[])/y; m.lastIndex = i;
          const d = m.exec(text);
          if (d) decl = { up: decl, deep: open.length, fixed: w === 'const', at: 0, from: m.lastIndex, name: d[1] };
          token(w, true);
          if (d?.[1]) { bind(d[1]); i = m.lastIndex; token('name', false); }
          continue;
        }
        if (/^(function|class|enum|type|interface|namespace)$/.test(w) && (!chain || /^(export|default|async|declare|abstract)$/.test(chain.name))) {
          const m = /\s*\*?\s*(?!extends\b)([A-Za-z_$][\w$]*)/y; m.lastIndex = i;
          const d = /[\s*]/.test(text[i] ?? '') && m.exec(text);
          if (d) { bind(d[1]); if (w === 'function') { i = m.lastIndex; token('function', false); continue; } }
        }
        end = i;
        if (BEFORE_VALUE.has(w)) { ready = true; was = w; chain = null; } else { ready = false; was = NO_CALL.has(w) || JOINS.has(w) ? w : 'name'; chain = was === 'name' || w === 'super' ? { at, name: w } : null; }
        continue;
      }
      if (c === '(' || c === '[' || c === '{') {
        const top = { c, at, asks: 0, commas: [], word: was, up: call };
        if (c === '(' && chain && was !== 'function') { top.call = { name: chain.name, at: chain.at, open: at, end: 0, args: [], parent: call, tag: within, holder }; calls.push(top.call); call = top.call; }
        // A block, or the literal of an object? After a block a new statement begins, after a literal comes an operator.
        if (c === '{') top.block = !ready || was === '=>' || was === ')' || was === ';' || was === '{' || was === '}' || was === 'else' || was === 'do' || was === 'try' || was === 'finally' || (was === '' && !inner);
        open.push(top); i++; token(c, true);
        continue;
      }
      if (c === ')' || c === ']' || c === '}') {
        if (!open.length) { while (decl) settle(end); if (c === '}' && inner) return; if (inner) throw GIVE_UP; i++; token(c, false); continue; }
        while (decl && decl.deep >= open.length) settle(end);
        const top = open.pop();
        if (top.c !== PAIR[c]) { if (inner) throw GIVE_UP; out.partial = true; }
        pairs.set(top.at, i);
        i++;
        if (c === ')') {
          call = top.up;
          const after = /\s*(=>|\{|:|)/y; after.lastIndex = i;
          const next = after.exec(text)?.[1], asked = open.at(-1)?.asks;
          if (top.call) {
            const all = [top.at, ...top.commas, i - 1];
            for (let k = 1; k < all.length; k++) if (k < all.length - 1 || text.slice(all[k - 1] + 1, all[k]).trim()) top.call.args.push({ from: all[k - 1] + 1, to: all[k] });
            top.call.end = i;
            if (next === '{') top.call.none = true; // the head of a method
          }
          if ((next === '=>' || next === '{' || (next === ':' && !asked)) && !HEADS.has(top.word)) bindAll(top.at + 1, i - 1);
          token(c, HEADS.has(top.word));
        } else token(c, c === '}' && top.block);
        continue;
      }
      if (c === '<') {
        if (!ready && chain) { const e = types(i); if (e && /\s*[(`]/y.test(text.slice(e, e + 20))) { i = e; continue; } }
        if (ready && jsx && !lost.has(i) && /[A-Za-z_$>\u0080-\uffff]/.test(n ?? '') && !stick(GENERIC)) {
          const m = mark();
          try { element(); token('value', false); continue; } catch (e) {
            if (e !== GIVE_UP) throw e;
            back(m); waste += i - at; lost.add(at); i = at;
            if (waste > limit) { jsx = false; out.partial = true; }
          }
        }
        // An end tag whose beginning was given up. Its slash is no regular expression.
        const stray = jsx && n === '/' && stick(/<\/[\w$.:-]*\s*>/y);
        if (stray) { i += stray[0].length; token('value', false); continue; }
        i++; token(c, true);
        continue;
      }
      if (c === '/' && ready) { const m = stick(REGEX); if (m) { i += m[0].length; strings.push({ at, end: i, regex: true }); token('value', false); continue; } }
      if (c === '.') { if (n === '.') { i += 3; token('...', true); } else { i++; dot = true; ready = false; } continue; }
      if (c === '?' && n === '.' && !(text[i + 2] >= '0' && text[i + 2] <= '9')) {
        i += 2; dot = true; ready = false;
        if (text[i] === '(' || text[i] === '[') dot = false;
        continue;
      }
      if (c === '=' && n === '>') { if (was === 'name' && chain && !chain.name.includes('.')) bind(chain.name); i += 2; token('=>', true); continue; }
      if ((c === '+' || c === '-') && n === c) { i += 2; end = i; continue; }
      if (c === '!' && n !== '=' && !ready) { i++; end = i; continue; }
      if (c === '?' && n !== '?' && open.length) open.at(-1).asks++;
      if (c === ':' && open.at(-1)?.asks) open.at(-1).asks--;
      if (decl && decl.deep === open.length) {
        if (c === '=' && n !== '=' && !decl.at) { decl.at = i + 1; decl.typed = text.slice(decl.from, i).trim(); } else if (c === ';') settle(end);
        else if (c === ',') {
          const d = decl, m = /,\s*([A-Za-z_$][\w$]*)/y;
          settle(end); m.lastIndex = i;
          const x = m.exec(text);
          if (x) { bind(x[1]); i = m.lastIndex; decl = { ...d, up: decl, at: 0, from: i, name: x[1] }; token('name', false); continue; }
        }
      }
      if (c === ',' && open.length) open.at(-1).commas.push(i);
      if (c === '?' && n === '?') i++;
      i++; token(c, true);
    }
  }
  function element() {
    const tag = { kind: 'tag', name: '', at: i, end: 0, openEnd: 0, props: Object.create(null), spread: false, spreads: [], children: [], parent: within };
    const mine = holder, outer = within;
    i++;
    space();
    const name = stick(NAME)?.[0];
    if (name) { tag.name = name; i += name.length; if (text[i] === '<') i = types(i) || i; } else if (text[i] !== '>') throw GIVE_UP;
    if (mine) {
      if (mine.name) tag.prop = mine.name;
      if (!/^[\s(]*$/.test(text.slice(mine.from, tag.at).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''))) tag.maybe = true;
      for (let c = call; c && c.at >= mine.from; c = c.parent) if (/\.(map|flatMap|from)$/.test(c.name)) tag.many = true;
    }
    tags.push(tag);
    if (mine) mine.tags.push(tag); else outer?.children.push(tag);
    within = tag;
    for (;;) {
      space();
      const c = text[i], at = i;
      if (c === '/') {
        i++; space();
        if (text[i] !== '>') throw GIVE_UP;
        tag.end = tag.openEnd = ++i;
        tag.closed = true; // <a />
        within = outer; holder = mine;
        return;
      }
      if (c === '>') { tag.openEnd = ++i; break; }
      if (c === '{') {
        holder = { kind: 'code', name: '...', from: ++i, to: 0, tags: [] };
        code(true);
        holder.to = i; pairs.set(at, i++);
        if (/^\s*(?:\/\*[\s\S]*?\*\/\s*)*\.\.\./.test(text.slice(holder.from, holder.to))) { tag.spread = true; tag.spreads.push({ at, from: holder.from, to: holder.to }); }
        holder = mine;
        continue;
      }
      const key = stick(NAME)?.[0];
      if (!key) throw GIVE_UP;
      i += key.length;
      const prop = { name: key, at, end: i, from: i, to: i, kind: 'true', value: true, tags: [] };
      tag.props[key] = prop;
      const rest = i;
      space();
      if (text[i] !== '=') { i = rest; continue; }
      i++; space();
      const q = text[i];
      if (q === '"' || q === "'") {
        const e = text.indexOf(q, i + 1);
        if (e < 0 || e >= to) throw GIVE_UP;
        strings.push({ at: i + 1, end: e }); pairs.set(i, e);
        prop.kind = 'string'; prop.value = plainText(text.slice(i + 1, e)); prop.from = i + 1; prop.to = e; prop.quote = q;
        i = e + 1;
      } else if (q === '{') {
        const o = i;
        prop.from = ++i; prop.kind = 'code'; prop.value = '';
        holder = prop; code(true); holder = mine;
        prop.to = i; pairs.set(o, i++);
        const src = text.slice(prop.from, prop.to).trim();
        prop.value = src;
        // {24}, {true} and {'a'} say the same as "24", nothing and "a".
        if (/^-?(\d+\.?\d*|\.\d+)$/.test(src)) { prop.kind = 'number'; prop.value = +src; } else if (src === 'true') { prop.kind = 'true'; prop.value = true; } else if (/^(?:"[^"\\]*"|'[^'\\]*'|`(?:[^`\\$]|\$(?!\{))*`)$/.test(src)) { prop.kind = 'string'; prop.value = src.slice(1, -1); prop.from += text.slice(prop.from, prop.to).indexOf(src) + 1; prop.to = prop.from + src.length - 2; }
      } else if (q === '<') { prop.from = i; prop.kind = 'code'; holder = prop; element(); holder = mine; prop.to = i; prop.value = text.slice(prop.from, i); } else throw GIVE_UP;
      prop.end = i;
    }
    if ((ends.get(tag.name) ?? -1) < i) throw GIVE_UP;
    for (;;) {
      if (i >= to) throw GIVE_UP;
      const c = text[i], at = i;
      if (c === '<') {
        holder = null;
        if (text[i + 1] === '/') {
          i += 2; space();
          const close = stick(NAME)?.[0] ?? '';
          if (close !== tag.name) throw GIVE_UP;
          i += close.length; space();
          if (text[i] !== '>') throw GIVE_UP;
          tag.closeAt = at; tag.end = ++i;
          within = outer; holder = mine;
          return;
        }
        element();
      } else if (c === '{') {
        const node = holder = { kind: 'code', at: ++i, from: i, to: 0, end: 0, value: '', tags: [], parent: tag };
        code(true);
        node.to = node.end = i; pairs.set(at, i++);
        holder = null;
        node.value = text.slice(node.from, node.to).trim();
        if (node.value && !/^(?:\/\*[\s\S]*?\*\/\s*|\/\/.*(?:\n\s*|$))+$/.test(node.value)) tag.children.push(node);
      } else {
        while (i < to && text[i] !== '<' && text[i] !== '{') i++;
        texts.push({ at, end: i });
        const value = plainText(text.slice(at, i).replace(/\s*\n\s*/g, '\n').replace(/^\n|\n$/g, '').replace(/\n/g, ' ')), lead = /^\s*/.exec(text.slice(at, i))[0].length;
        if (value.trim() || (value && !text.slice(at, i).includes('\n'))) tag.children.push({ kind: 'text', at: at + (value.trim() ? lead : 0), end: i, value, parent: tag });
      }
    }
  }

  if (text.startsWith('#!', i)) { i = text.indexOf('\n', i); if (i < 0) return to; }
  try { code(!!brace); } catch (e) { if (e !== GIVE_UP) throw e; i = to; }
  out.calls = calls.filter((c) => !c.none);
  return i;
}
