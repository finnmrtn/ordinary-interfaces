// HTML, and the templates of Vue and Svelte.
import { script, plainText } from './read-js.mjs';
import { css } from './read-css.mjs';

const VOID = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
// An open one of these ends where one of those begins.
const ENDS = { li: 'li', dt: 'dt dd', dd: 'dt dd', option: 'option optgroup', optgroup: 'optgroup', tr: 'tr tbody tfoot', td: 'td th tr tbody tfoot', th: 'td th tr tbody tfoot', thead: 'tbody tfoot', tbody: 'tbody tfoot', p: 'address article aside blockquote details div dl fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr main menu nav ol p pre section table ul' };
for (const k in ENDS) ENDS[k] = new Set(ENDS[k].split(' '));
const ENDERS = new Set(Object.values(ENDS).flatMap((s) => [...s]));
const SCOPE = new Set('table ul ol dl select button template svg'.split(' '));

export function html(text, flavour, out) {
  const { tags, comments, texts, strings } = out, open = [];
  const n = text.length;
  let i = 0;
  /** Past `{…}` in Svelte. The code in it may hold quotes, brackets and tags. */
  function braces() {
    const at = ++i, end = script(text, /[#:/@]/.test(text[at] ?? '') ? at + 1 : at, n, false, out, true);
    i = Math.min(n, end + 1);
    return { from: at, to: end };
  }
  const close = (tag, at, end) => { tag.closeAt = at; tag.end = end; };
  const child = (node) => { node.parent = open.at(-1) ?? null; node.parent?.children.push(node); };

  while (i < n) {
    const c = text[i], at = i;
    if (c !== '<' || !/[a-zA-Z!/?]/.test(text[i + 1] ?? '')) {
      // Words, until the next thing that can be a tag.
      let from = i;
      const word = () => { if (i <= from) return; texts.push({ at: from, end: i }); const raw = text.slice(from, i), value = plainText(raw).replace(/\s+/g, ' '); if (value.trim()) child({ kind: 'text', at: from + /^\s*/.exec(raw)[0].length, end: i, value }); };
      while (i < n) {
        if (text[i] === '<' && /[a-zA-Z!/?]/.test(text[i + 1] ?? '')) break;
        const two = flavour === 'vue' && text.startsWith('{{', i);
        if (two || (flavour === 'svelte' && text[i] === '{')) {
          word();
          const start = i;
          let r;
          if (two) { const e = text.indexOf('}}', i); r = { from: i + 2, to: e < 0 ? n : e }; i = e < 0 ? n : e + 2; } else r = braces();
          const value = text.slice(r.from, r.to).trim();
          if (!/^[#:/@]/.test(value) || /^@(html|render)/.test(value)) child({ kind: 'code', at: start, from: r.from, to: r.to, end: i, value, tags: [] });
          from = i;
        } else i++;
      }
      word();
      continue;
    }
    if (text[i + 1] === '!' || text[i + 1] === '?') {
      const note = text.startsWith('<!--', i), e = text.indexOf(note ? '-->' : '>', i + 2);
      i = e < 0 ? n : e + (note ? 3 : 1);
      if (note) comments.push({ at, end: i });
      continue;
    }
    if (text[i + 1] === '/') {
      const m = /<\/\s*([^\s>/]+)[^>]*>?/y; m.lastIndex = i;
      const name = m.exec(text)?.[1];
      i = name ? m.lastIndex : i + 2;
      if (!name) continue;
      let k = open.length - 1;
      while (k >= 0 && open[k].name.toLowerCase() !== name.toLowerCase()) k--;
      if (k < 0) continue;
      const [own, ...left] = open.splice(k);
      close(own, at, i);
      for (const t of left) close(t, at, at);
      continue;
    }
    // An element begins.
    const nm = /<([a-zA-Z][^\s/>{"'=]*)/y; nm.lastIndex = i;
    const name = nm.exec(text)[1], low = name.toLowerCase();
    i = nm.lastIndex;
    if (ENDERS.has(low)) for (let k = open.length - 1; k >= 0 && k > open.length - 50; k--) { const up = open[k].name.toLowerCase(); if (ENDS[up]?.has(low)) { for (const t of open.splice(k)) close(t, at, at); break; } if (SCOPE.has(up)) break; }
    const tag = { kind: 'tag', name, at, end: n, openEnd: n, props: Object.create(null), spread: false, spreads: [], children: [], parent: null };
    child(tag); tags.push(tag);
    let self = false;
    while (i < n) {
      const s = text[i], a = i;
      if (s === '>') { i++; break; }
      if (s === '/' || /\s/.test(s)) { self = s === '/' && text[i + 1] === '>'; i++; continue; }
      if (flavour === 'svelte' && s === '{') {
        const r = braces(), src = text.slice(r.from, r.to).trim();
        if (src.startsWith('...')) { tag.spread = true; tag.spreads.push({ at: a, ...r }); } else if (/^[\w$]+$/.test(src)) tag.props[src] = { name: src, at: a, end: i, ...r, kind: 'code', value: src, tags: [] };
        continue;
      }
      const m = /[^\s=>/]+|\//y; m.lastIndex = i;
      const key = m.exec(text)?.[0];
      if (!key) { i++; continue; }
      i = m.lastIndex;
      const prop = { name: key, at: a, end: i, from: i, to: i, kind: 'true', value: true, tags: [] };
      tag.props[key] ??= prop;
      const eq = /\s*=\s*/y; eq.lastIndex = i;
      if (!eq.test(text)) continue;
      i = eq.lastIndex;
      const q = text[i];
      if (flavour === 'svelte' && q === '{') { Object.assign(prop, braces(), { kind: 'code' }); prop.value = text.slice(prop.from, prop.to).trim(); } else {
        const quoted = q === '"' || q === "'";
        let e = quoted ? i + 1 : i;
        if (flavour === 'svelte' && quoted) { // "a {b ? 'x' : 'y'}"
          i = e;
          while (i < n && text[i] !== q) if (text[i] === '{') { braces(); prop.kind = 'code'; } else i++;
          e = i;
        } else e = quoted ? text.indexOf(q, e) : i + /^[^\s>]*/.exec(text.slice(i, i + 5000))[0].length;
        if (e < 0) e = n;
        prop.from = quoted ? eq.lastIndex + 1 : eq.lastIndex; prop.to = e;
        i = quoted ? e + 1 : e;
        strings.push({ at: prop.from, end: e });
        prop.value = plainText(text.slice(prop.from, e));
        if (prop.kind === 'code') prop.mixed = true; else prop.kind = 'string';
        if (flavour === 'vue' && /^(:|@|#|v-)/.test(key)) prop.kind = 'code';
      }
      prop.end = i;
    }
    // `:style` and `v-bind:style` are `style` with code in it.
    if (flavour === 'vue') {
      for (const k in tag.props) {
        const bound = /^(?::|v-bind:)([\w-]+)/.exec(k)?.[1];
        if (bound) tag.props[bound] = bound in tag.props ? { ...tag.props[bound], kind: 'code', mixed: true } : { ...tag.props[k], name: bound };
      }
      if ('v-bind' in tag.props) { tag.spread = true; tag.spreads.push({ at: tag.props['v-bind'].at }); }
    }
    tag.openEnd = tag.end = i;
    if (VOID.has(low) || self) { tag.closed = true; continue; }
    if (low === 'script' || low === 'style' || low === 'textarea' || low === 'title') {
      const e = new RegExp(`</${low}\\s*>`, 'ig'); e.lastIndex = i;
      const m = e.exec(text), stop = m ? m.index : n;
      const type = tag.props.type?.value ?? '', lang = tag.props.lang?.value ?? '';
      if (low === 'script' && /^$|javascript|module|babel|jsx/.test(type)) script(text, i, stop, /babel|[jt]sx/.test(type + lang), out);
      else if (low === 'style' && !/sass|styl/.test(lang)) { out.slashes = /scss|less/.test(lang); css(text, i, stop, out); out.slashes = false; } else if (low !== 'style' && low !== 'script' && text.slice(i, stop).trim()) tag.children.push({ kind: 'text', at: i, end: stop, value: plainText(text.slice(i, stop)).trim(), parent: tag });
      if (low === 'script' || low === 'style') out.raw.push({ at: i, end: stop });
      i = m ? e.lastIndex : n;
      close(tag, stop, i);
      continue;
    }
    open.push(tag);
  }
}
