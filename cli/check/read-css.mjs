// CSS, SCSS, Less, and the CSS in styled`…` and css`…`.
import { split } from './tools.mjs';

// Stands where a template had `${…}`. A value with it in it is not certain.
export const HOLE = '\u0001';

/** Fills `out.rules` with what stands between two offsets. `root`: a rule that is open already, for `style="…"`. */
export function css(text, from, to, out, root) {
  const { rules, comments, strings } = out;
  const up = root ? [root] : []; // the blocks around
  let i = from;
  const last = text.lastIndexOf('}', to);

  /** From here to the next ; { or } that stands in no bracket and no string. Comments become blanks. */
  function piece() {
    const at = i;
    let deep = 0, s = '';
    for (; i < to; i++) {
      const c = text[i];
      if (c === '/' && (text[i + 1] === '*' || (text[i + 1] === '/' && out.slashes && text[i - 1] !== ':'))) {
        const block = text[i + 1] === '*', e = text.indexOf(block ? '*/' : '\n', i + 2), end = e < 0 || e > to ? to : e + (block ? 2 : 0);
        comments.push({ at: i, end }); s += ' '.repeat(end - i); i = end - 1;
        continue;
      }
      if (c === '"' || c === "'") {
        let e = i + 1;
        while (e < to && text[e] !== c && text[e] !== '\n') e += text[e] === '\\' ? 2 : 1;
        strings.push({ at: i + 1, end: Math.min(e, to) });
        s += text.slice(i, e + 1); i = Math.min(e, to - 1);
        continue;
      }
      if (c === '\\') { s += text.slice(i, i + 2); i++; continue; }
      if (c === '(') { deep++; const u = /url\(\s*(?!["'\s])[^)]*/iy; u.lastIndex = i - 3; const m = u.exec(text); if (m) { s += text.slice(i, u.lastIndex); i = u.lastIndex - 1; continue; } } else if (c === ')') deep = Math.max(0, deep - 1);
      else if ((c === '#' || c === '$') && text[i + 1] === '{' && i < last) { const e = out.pairs?.get(i + 1) ?? text.indexOf('}', i); if (e > 0 && e < to) { s += HOLE.repeat(e + 1 - i); i = e; continue; } } else if (c === ';' ? !deep : c === '{' || c === '}') break;
      s += c;
    }
    return { at, s };
  }
  /** A `${mixin}` on a line of its own has no semicolon. It may set anything. */
  function mixed(p, rule) {
    const m = /^\s*\u0001+\s*\n\s*/.exec(p.s);
    if (!m || !p.s.slice(m[0].length).trim()) return p;
    if (rule) rule.open = true;
    return mixed({ at: p.at + m[0].length, s: p.s.slice(m[0].length) }, rule);
  }
  function declare(piece) {
    const rule = up.at(-1), p = mixed(piece, rule), body = p.s.trim(), at = p.at + /^\s*/.exec(p.s)[0].length;
    if (!body) return;
    if (body[0] === '@' && !/^@[\w-]+\s*:/.test(body)) { const m = /^@([\w-]+)\s*([\s\S]*)$/.exec(body); if (m && rule && m[1] === 'apply') add(rule, 'apply', '@apply', m[2], at, at + body.length - m[2].length, at + body.length); else if (rule && /^(include|extend|mixin)$/.test(m?.[1])) rule.open = true; return; }
    const m = /^([\w$@-]+)\s*:\s*([\s\S]*)$/.exec(body);
    if (m && rule) add(rule, 'decl', m[1].startsWith('--') ? m[1] : m[1].toLowerCase(), m[2], at, at + body.length - m[2].length, at + body.length);
    else if (rule) rule.open = true; // a mixin, or `${more}`
  }
  function add(rule, kind, prop, raw, at, valueAt, end) {
    const important = /!\s*important\s*$/i.test(raw), value = raw.replace(/!\s*important\s*$/i, '').replace(/\s+/g, ' ').trim();
    rule.decls.push({ prop, value, at, valueAt, end, important, sure: !/[\u0001$]|\bvar\(|\benv\(|\battr\(|(^|[^\w])@/.test(value) });
  }
  function open(piece) {
    const parent = up.at(-1), p = mixed(piece, parent), own = p.s.trim().replace(/\s+/g, ' '), isAt = own[0] === '@';
    // The nearest rule with a selector: `&` and what stands in a nested @media belong to it.
    const holder = parent?.isAt ? parent.holder : parent;
    const nest = (s) => split(holder.selector).map((h) => (s.includes('&') ? s.replaceAll('&', h) : `${h} ${s}`));
    const selector = !holder || holder.selector.length > 2000 ? own : isAt ? holder.selector : split(own).flatMap(nest).slice(0, 40).join(', ');
    const rule = { at: p.at + /^\s*/.exec(p.s)[0].length, end: to, own, selector, inside: isAt ? [...(parent?.inside ?? []).slice(-20), own] : parent?.inside ?? [], decls: [], open: false, parent, holder, isAt };
    rules.push(rule); up.push(rule);
  }

  while (i < to) {
    const p = piece(), c = text[i];
    if (i >= to) { declare(p); break; }
    if (c === '{') {
      // `--x: {…}` and `prop: {…}` in SCSS hold a value or a group, no rule we could use.
      if (/^\s*--[\w-]+\s*:/.test(p.s)) { let deep = 0; for (; i < to; i++) { if (text[i] === '{') deep++; else if (text[i] === '}' && !--deep) break; } i++; continue; }
      open(p);
    } else { declare(p); if (c === '}') { const r = up.pop(); if (r) r.end = i + 1; } }
    i++;
  }
}
/** What stands in `style="…"`, as one rule. */
export function inline(text, from, to, out) {
  const rule = { at: from, end: to, own: '', selector: '', inside: [], decls: [], open: false };
  css(text, from, to, { ...out, rules: [], comments: [], strings: [] }, rule);
  return rule;
}
