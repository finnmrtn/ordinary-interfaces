// Rules for the web: React, HTML, Vue, Svelte and CSS. What a Doc offers stands at the top of read.mjs.
import { inline } from './read-css.mjs';
import { certain, classes, inside, look, pieced, prop, style, up } from './read.mjs';
import { tw } from './tailwind.mjs';
import { colour, contrast, hex, ms, px, reach, split } from './tools.mjs';

// ---- Selectors
/** The last part of a selector: 'a.b:hover' in '.nav > a.b:hover'. */
const last = (s) => s.split(/\s*[\s>+~]\s*(?![^([]*[)\]])/).filter(Boolean).at(-1) ?? '';
/** Without the states behind it: 'a.b'. */
const bare = (s) => s.replace(/::?[\w-]+(\([^)]*\))?/g, '');
const frames = (r) => r.inside.some((i) => /^@(-webkit-)?keyframes\b/.test(i));
const nameOf = (r) => /^@(?:-webkit-)?keyframes\s+["']?([\w-]+)/.exec(r.inside.find((i) => /keyframes/.test(i)) ?? '')?.[1] ?? '';
/** What a rule says in the end. The same property above it is there for old browsers. */
const final = (r) => r.decls.filter((d, n) => !r.decls.some((x, m) => m > n && x.prop === d.prop));
const calm = (r) => r.inside.some((i) => /prefers-reduced-motion\s*:\s*reduce/.test(i));
const once = (make) => { const kept = new WeakMap(); return (x) => { if (!kept.has(x)) kept.set(x, make(x)); return kept.get(x); }; };

/** 'nav > a.b' as its parts from the right: [{ tag, id, classes, more: a state or an attribute stands in it }]. */
const cut = (s) => {
  const out = [];
  for (const m of s.matchAll(/\s*([>+~]|\s)\s*(?![^([]*[)\]])|((?:\\.|\[[^\]]*\]|\([^)]*\)|[^\s>+~([])+)/g)) {
    if (!m[2]) { out.push(m[1].trim() || ' '); continue; }
    const p = m[2].replace(/\[[^\]]*\]/g, ''), plain = bare(p);
    out.push({ tag: /^[a-z][\w-]*/i.exec(plain)?.[0].toLowerCase(), id: /#([\w-]+)/.exec(plain)?.[1], classes: [...plain.matchAll(/\.([\w-]+)/g)].map((x) => x[1]), state: /::?/.test(p) ? p.slice(p.indexOf(':')) : '', more: p !== m[2] || /[&\u0001]/.test(p) });
  }
  return out;
};
const sheet = once((doc) => doc.rules.filter((r) => !r.isAt && !frames(r) && r.decls.length).flatMap((rule, order) => split(rule.selector).map((s) => {
  const list = cut(s), solid = list.filter((x) => typeof x !== 'string');
  return { rule, order, list, state: list.at(-1)?.state ?? '', weight: solid.reduce((n, x) => n + (x.id ? 10000 : 0) + x.classes.length * 100 + (x.tag ? 1 : 0), 0), sometimes: rule.inside.some((i) => !/^@(layer|media[^,]*prefers-color-scheme)/.test(i)) };
})));
/** Another rule about the same thing has the last word on this: '.alert:not(.quiet)' after '.alert-good'. */
const outdone = (doc, r, props) => sheet(doc).some((m) => m.rule === r && sheet(doc).some((s) => {
  const [mine, its] = [m, s].map((x) => x.list.at(-1)), plain = s.state.replace(/^:not\([^)]*\)$/, '');
  return s.rule !== r && !s.sometimes && s.list.length === 1 && !its.tag && !its.id && its.classes.length > 0 && plain === m.state && (s.weight > m.weight || (s.weight === m.weight && s.order > m.order))
    && its.classes.every((c) => mine.classes.some((x) => x === c || x.startsWith(`${c}-`))) && s.rule.decls.some((d) => props.test(d.prop));
}));
const wears = once((tag) => new Set((tag.props.class?.kind === 'string' ? tag.props.class.value : '').split(/\s+/)));
/** Whether a selector is about this element: true, false, or undefined when a state or an attribute decides. */
function about(tag, list, n = list.length - 1) {
  const p = list[n], fits = (p.tag ? p.tag === tag.is : true) && (!p.id || p.id === tag.props.id?.value) && p.classes.every((c) => wears(tag).has(c));
  if (!fits) return tag.props.class?.kind === 'code' && p.classes.length ? undefined : false;
  let sure = p.more || (p.state && n < list.length - 1) || /:(not|is|where|has|nth|first|last|only|root)/.test(p.state) ? undefined : true;
  if (!n) return sure;
  if (list[n - 1] === '+' || list[n - 1] === '~') return undefined;
  let found = false;
  for (let u = tag.parent; u && found !== true; u = list[n - 1] === '>' ? null : u.parent) { const a = about(u, list, n - 2); if (a !== false) found = a; }
  return found === false ? false : found && sure;
}
/** How an element looks for certain. In a page with its own style sheet, what reaches it from there too. */
const face = once((it) => {
  const { doc, tag } = it;
  if (doc.kind !== 'html' || !doc.rules.length) return style(doc, tag);
  const mine = [], open = tag.spread || doc.rules.length * doc.tags.length > 4e5 || doc.tags.some((t) => t.is === 'link' && /stylesheet/i.test(t.props.rel?.value));
  if (!open) for (const s of sheet(doc)) {
    if (/:(hover|active|focus|disabled|checked|before|after|placeholder|selection|marker|invalid|target|visited|open|backdrop)/.test(s.state)) continue;
    const is = about(tag, s.list);
    if (is === false || (s.sometimes && s.rule.inside.some((i) => /print|prefers-(reduced|contrast)|forced-colors/.test(i)))) continue;
    if (s.rule.inside.some((i) => /prefers-color-scheme/.test(i))) continue;
    mine.push({ ...s, sure: is === true && !s.sometimes });
  }
  // What may count goes last: then nobody can tell what stands there.
  mine.sort((a, b) => b.sure - a.sure || a.weight - b.weight || a.order - b.order);
  const decls = mine.flatMap((s) => (s.sure ? s.rule.decls : s.rule.decls.map((d) => ({ ...d, sure: false }))));
  const p = tag.props.style;
  if (p?.kind === 'string') { const r = inline(doc.text, p.from, p.to, doc.got); decls.push(...r.decls); }
  return style(doc, { decls, open: open || (p && p.kind !== 'string') });
});
const faces = new WeakMap();
const seen = (doc, tag) => { if (!faces.has(tag)) faces.set(tag, { doc, tag }); return face(faces.get(tag)); };

// ---- Elements
/** An attribute, as React or as HTML writes it. */
const attr = (tag, name) => tag.props[name] ?? tag.props[name.toLowerCase()];
const text = (doc, tag, name) => { const p = attr(tag, name), v = p && (p.kind === 'string' ? p.value : doc.kind === 'jsx' ? certain(doc, p) : undefined); return typeof v === 'string' ? v : undefined; };
const event = (tag, ...names) => { for (const k in tag.props) { const m = /^(?:on:?|@|v-on:)([a-z]+)/i.exec(k); if (m && names.includes(m[1].toLowerCase())) return tag.props[k]; } return undefined; };
const typeOf = (doc, tag) => (attr(tag, 'type') ? text(doc, tag, 'type')?.toLowerCase() : 'text');
const WRITES = /^(text|email|password|search|tel|url|number)$/;
/** One can write into it, so it shows a caret. */
const writes = (doc, tag, is = tag.is) => is === 'textarea' || (is === 'input' && WRITES.test(typeOf(doc, tag) ?? ''));
const ACTS = (t) => /^(button|a|input|select|textarea|summary|label|iframe|video|audio|details)$/.test(t.is ?? '') || !!attr(t, 'tabIndex') || !!t.props.role;
const words = (s) => /[\p{L}\p{N}]/u.test(s);
const NAMED = ['aria-label', 'aria-labelledby', 'title'];
/** true: nothing in it can be read out, only signs. undefined: something in it cannot be seen here. */
function mute(doc, tag) {
  const all = (l) => (l.includes(false) ? false : l.includes(undefined) ? undefined : true);
  const tree = (v) => {
    if (!v) return undefined;
    if (v.kind === 'string') return !words(v.value);
    if (v.kind === 'nothing' || v.kind === 'bool') return true;
    if (v.kind === 'tag') return one(v.tag);
    if (v.kind === 'either') return all(v.of.map((x) => tree(look(doc, x))));
    if (v.kind === 'maybe') return tree(look(doc, v.value));
    return v.kind === 'number' ? false : undefined;
  };
  const one = (c) => {
    if (c.kind === 'text') return !words(c.value);
    if (c.kind === 'code') return doc.kind === 'jsx' ? tree(look(doc, { from: c.from, to: c.to })) : undefined;
    if (NAMED.some((n) => n in c.props) || ('alt' in c.props && c.props.alt.value !== '')) return false;
    if (c.spread && !c.icon) return undefined;
    if (c.icon) return all(c.children.map(one));
    if (c.is === 'svg') return !inside(c, 'title', 'text').length;
    if (c.is === 'img' || c.is === 'slot' || (!c.is && c.name) || /-/.test(c.name) || 'dangerouslySetInnerHTML' in c.props || 'v-html' in c.props || 'v-text' in c.props) return c.is === 'img' && c.props.alt?.value === '' ? true : undefined;
    return all(c.children.map(one));
  };
  if ('dangerouslySetInnerHTML' in tag.props || 'children' in tag.props || 'v-html' in tag.props || 'v-text' in tag.props) return undefined;
  return all(tag.children.map(one));
}

/** Its words are only there to be read out: what one sees is an icon. */
const unseen = (tag) => {
  const all = inside(tag, (t) => t.children.some((c) => c.kind === 'text' && words(c.value)) || t.children.some((c) => c.kind === 'code'));
  return all.length > 0 && !tag.children.some((c) => (c.kind === 'text' && words(c.value)) || c.kind === 'code') && all.every((t) => /sr-only|visually-?hidden/i.test(t.props.className?.value ?? t.props.class?.value ?? ''));
};
const byName = once((project) => { const map = new Map(); for (const d of project.docs) if (d.kind === 'jsx') { const k = d.path.replace(/(\/index)?\.\w+$/, '').split('/').at(-1); map.set(k, [...(map.get(k) ?? []), d]); } return map; });
const made = once(() => new Map());
/** What a component of the project puts on the page, when all it does is hand its props on: 'button' for <Button>. */
function really(doc, tag, project) {
  if (tag.is || !tag.from || !/^[A-Z]\w*$/.test(tag.name) || 'asChild' in tag.props || 'render' in tag.props) return tag.is;
  const what = doc.imports[tag.name].name, from = tag.from;
  if (/^(@base-ui(-components)?\/react(\/(button|input))?|react-aria-components)$/.test(from)) return { Button: 'button', Input: 'input' }[what];
  const dir = doc.path.split('/').slice(0, -1), tail = from.startsWith('.') ? undefined : from.replace(/^[@~#$][\w-]*\/(src\/)?/, '');
  if (!tail && from.startsWith('.')) for (const p of from.split('/')) if (p === '..') dir.pop(); else if (p !== '.') dir.push(p);
  if (tail === from) return undefined; // a package
  const want = tail ?? dir.join('/'), key = `${tail ? doc.app.dir : ''} ${want} ${what}`, kept = made(project);
  if (kept.has(key)) return kept.get(key);
  let all = (byName(project).get(want.split('/').at(-1)) ?? []).filter((d) => { const p = d.path.replace(/(\/index)?\.\w+$/, ''); return p === want || (tail && p.endsWith(`/${want}`)); });
  if (all.length > 1) all = all.filter((d) => d.app.dir === doc.app.dir);
  const is = all.length === 1 ? handsOn(all[0], what) : undefined;
  kept.set(key, is);
  return is;
}
function handsOn(d, what) {
  const { code } = d, name = what === 'default' ? /\bexport\s+default\s+(?:function\s+)?([A-Z]\w*)/.exec(code)?.[1] : what, m = name && new RegExp(`\\b(?:function|const|let)\\s+${name}\\b`).exec(code);
  if (!m) return undefined;
  const next = /\n(?:export|function|const|let|class|interface|type)\b/g; next.lastIndex = m.index + m[0].length;
  const end = next.exec(code)?.index ?? code.length, roots = d.tags.filter((t) => t.at > m.index && t.at < end && !t.parent && !t.prop), [r] = roots;
  if (roots.length !== 1 || !r.spread || NAMED.some((n) => n in r.props) || r.children.some((c) => c.kind !== 'code' || !/^\s*(props\.)?children\s*$/.test(c.value))) return undefined;
  if (/^@base-ui/.test(r.from ?? '')) return /\/button$/.test(r.from) ? 'button' : /\/input$/.test(r.from) ? 'input' : undefined;
  return r.is ?? new RegExp(`\\bconst\\s+${r.name}\\s*=[^;\\n]*?["'](button|input|a)["']`).exec(d.text.slice(m.index, end))?.[1];
}

// ---- Classes
/** The one value the classes an element always has give it, also when the caller may add more. */
function said({ sure, maybe }, key) {
  const all = sure.filter((c) => !c.variants.length && key in c.set), more = [...sure.filter((c) => c.variants.length), ...maybe.flat()];
  return all.length === 1 && !more.some((c) => key in c.set) && typeof all[0].set[key] === 'number' ? { value: all[0].set[key], at: all[0].at } : undefined;
}
/** Nothing is hidden in the classes but what the caller of the component may add. */
function ownClasses(doc, tag) {
  const c = classes(doc, tag), p = tag.props.className ?? tag.props.class;
  if (!c.open) return true;
  if (!p || p.kind !== 'code' || [...c.sure, ...c.maybe.flat()].some((x) => !x.known)) return false;
  return (doc.code.slice(p.from, p.to).match(/[A-Za-z_$][\w$.]*/g) ?? []).every((w) => /^(cn|cx|clsx|classNames?|classnames|twMerge|props\.className)$/.test(w));
}
const whole = (project, wanted) => project.docs.some((d) => d.kind !== 'swift' && wanted.test(d.text));

// What jumps from one value to the next anyway, so naming it changes nothing.
const JUMPS = /^(cursor|pointerEvents|zIndex|display|position|textDecorationLine|transition\w*|animation\w*|content|userSelect|overflow\w*)$/;
/** The name in CSS of what a class sets. A ring is a shadow there. */
const css = (key) => (/^ring|^boxShadow/.test(key) ? 'box-shadow' : /^(scale|translate)[XYZ]?$/.test(key) ? key.replace(/[XYZ]$/, '') : key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`).replace(/-(horizontal|vertical)$/, ''));
// A size or an orientation is chosen once. Only what a state changes ever moves.
const STATE = /(^|[-[=])(hover|focus|focus-visible|focus-within|active|checked|unchecked|on|off|pressed|selected|open|closed|expanded|collapsed|disabled|invalid|highlighted|current|state|dragging|starting-style|ending-style|visible|hidden)(?![a-z])/;
const LAYOUT = /^(width|height|(min|max)-(width|height)|top|left|right|bottom|inset|padding|margin|gap|flex-basis|grid|font-size|line-height|border(-\w+)?-width)/;
/** What the states beside `transition-all` change: { say, fix }. undefined when that is not plain to see. */
function everythingMoves(doc, cls) {
  const states = cls.list.filter((c) => c.variants.some((v) => STATE.test(v)) && !c.variants.some((v) => /^(before|after|placeholder|file|\*+|\[.*)$/.test(v)));
  if (states.some((c) => !c.known)) return undefined;
  // text-foreground may be a colour or a size for all the reader knows. Only a name that sounds like a size leaves it open.
  const unsure = (c) => c.set.color === null && c.set.fontSize === null;
  if (states.some((c) => unsure(c) && /(body|title|head|caption|label|display|text|copy|size|small|large|tiny|huge|x?[sl]|md)(-|$)/.test(c.name.slice(5)))) return undefined;
  const all = [...new Set(states.flatMap((c) => (unsure(c) ? ['color'] : Object.keys(c.set))).filter((k) => !JUMPS.test(k)).map(css))].filter((p) => !/^(outline|text-decoration|text-underline)/.test(p)), slow = all.filter((p) => LAYOUT.test(p));
  if (slow.length) return { say: `Animates everything, ${slow[0].replace(/-(top|right|bottom|left|start|end|inline|block)$/, '')} too. That lays the page out again at every step.`, fix: 'Name the others: transition-[…]' };
  // A name of the project or a size from a variable may change more than one can see here.
  const other = (c) => c.variants.length && !states.includes(c) && !c.variants.some((v) => /^(sm|md|lg|xl|2xl|before|after|\[.*)$/.test(v)) && Object.keys(c.set).some((k) => LAYOUT.test(css(k)));
  if (doc.kind === 'css' || cls.list.some((c) => !c.known || /^(min-|max-)?[wh]-[([].*--/.test(c.name) || other(c))) return undefined;
  const kinds = new Set(all.map((p) => (/color$|^(fill|stroke)$/.test(p) ? 'colours' : /^(scale|translate|rotate|transform)$/.test(p) ? 'a transform' : { opacity: 'opacity', 'box-shadow': 'a shadow' }[p])));
  if (!kinds.size || kinds.has(undefined)) return undefined;
  const [one] = kinds, words = [...kinds];
  return { say: `Animates everything, but only ${words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : one} ${words.length > 1 || one === 'colours' ? 'change' : 'changes'} here.`, fix: kinds.size > 1 ? 'transition' : { colours: 'transition-colors', 'a transform': 'transition-transform', opacity: 'transition-opacity', 'a shadow': 'transition-shadow' }[one] };
}
/** One part of `transition: …` that watches everything: it says all, or no property at all. */
function everything(part) {
  const words = split(part, ' ').filter((w) => ms(w) === undefined && !/^(ease(-in|-out|-in-out)?|linear|step-start|step-end|allow-discrete|normal)$|\(/.test(w));
  const time = split(part, ' ').map((w) => ms(w)).find((t) => t !== undefined);
  return time > 0 && (words.length === 0 || (words.length === 1 && words[0] === 'all'));
}
const ALL = 'Animates everything that changes, also what nobody meant to. Name the properties.';

const PLACE = /^(top|right|bottom|left|inset)(-(top|right|bottom|left|inline|block)(-(start|end))?)?$/;
// Placed from outside, or by a share of what is around it.
const HELD = /position|popper|tooltip|float|slider|range|track|thumb|origin|handle|knob|progress|indicator|mark|drag|drop/i;
/** A page nobody can zoom does not zoom by itself either. */
const locked = once((project) => whole(project, /maximum-scale\s*=\s*1(\.0*)?(?![\d.])|maximumScale\s*:\s*1\b|user-scalable\s*=\s*(no|0)\b|userScalable\s*:\s*(false|0|['"]no['"])/));
/** Nothing in it but {icon} or {group.icon}. */
const onlySigns = (tag) => { const l = tag.children.filter((c) => c.kind !== 'text' || c.value.trim()); return l.length > 0 && l.every((c) => c.kind === 'code' && !c.tags.length && /icon|logo|avatar|image|symbol/i.test(c.value) && !/['"`]/.test(c.value)); };
/** Every selector that shows where the keyboard is: its last part, what it leaves out, and whether a class can win against it. */
const elsewhere = once((project) => project.docs.filter((d) => d.kind !== 'swift' && /:focus/.test(d.text)).flatMap((d) => d.rules).filter((r) => /:focus/.test(r.selector) && r.decls.some((d) => (/^(outline|box-shadow|border|background|text-decoration|color|filter)/.test(d.prop) && !/^(none|0|0px)$/.test(d.value)) || d.prop === '@apply')).flatMap((r) => split(r.selector).filter((s) => /:focus/.test(s) && !/:not\(:focus-visible\)/.test(s)).map((s) => ({
  part: bare(last(s)), alone: last(s) === s.trim() && !/:(is|where)\(/.test(s), not: [...s.matchAll(/:not\(([^()]*)\)/g)].flatMap((m) => split(m[1])), layer: r.inside.some((i) => /^@layer/.test(i)), weight: (s.match(/[.[]|:(?![:]|not|is|where)/g) ?? []).length,
}))));
/** Whether such a selector is about an element with this tag and these classes: 'button', ['.a', '.b']. */
const rings = (f, tag, own) => { const parts = [tag, ...own]; return !f.not.some((n) => parts.includes(n)) && (!f.part || f.part === '*' || f.part.split(/(?=\.)/).every((p) => parts.includes(p))); };

/** The size of the letters around it, 16 when nobody says anything. */
function around(doc, tag) {
  for (let t = tag; t; t = t.parent) { const s = t.is && seen(doc, t).get('fontSize')?.value; if (typeof s === 'number') return s; if (/^h[1-6]$/.test(t.is ?? '')) return 32; }
  return 16;
}
/** The code in a page. It may set what the page itself does not say. */
const scripts = once((doc) => doc.tags.filter((t) => t.name.toLowerCase() === 'script').map((t) => doc.text.slice(t.openEnd, t.end)).join('\n'));
const blackOrWhite = (c) => Math.min(c.r, c.g, c.b) > 215 || Math.max(c.r, c.g, c.b) < 40;
/** The nearest colour that can be read: the ground when the ink is black or white, otherwise the ink. */
function better(f, b, need) {
  const ground = blackOrWhite(f) && !blackOrWhite(b), to = ground ? reach(b, { ...f, a: 1 }, need) : reach(f, b, need);
  return to && `${ground ? 'background' : 'color'}: ${hex(to)}`;
}
/** The same in Tailwind: the next shade of the same family. */
function shade(doc, ink, ground, need, apart) {
  const f = colour(ink.set.color), b = colour(ground.set.backgroundColor), family = (c) => /^(bg|text)-([a-z]+)-(\d+)$/.exec(c.name);
  const m = (blackOrWhite(f) || !family(ink)) && family(ground) && !apart ? family(ground) : family(ink);
  if (!m) return undefined;
  const all = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].sort((x, y) => Math.abs(x - m[3]) - Math.abs(y - m[3]));
  for (const n of all) { const c = tw(`${m[1]}-${m[2]}-${n}`, 0, doc.app).set, x = colour(c.color ?? c.backgroundColor); if (x && contrast(m[1] === 'bg' ? f : x, m[1] === 'bg' ? x : b) >= need) return `${ink.variants.length || ground.variants.length ? 'dark:' : ''}${m[1]}-${m[2]}-${n}`; }
  return undefined;
}

export default [
  {
    id: 'transition-specificity',
    must: false,
    skill: 'ordinary-motion',
    find(doc) {
      const out = [];
      if (doc.app.tailwind) for (const c of doc.classes) if (c.name === 'transition-all') { const m = everythingMoves(doc, c); if (m) out.push({ at: c.at, ...m }); }
      for (const r of doc.rules) {
        if (calm(r) || /\.transition-all\b/.test(r.selector)) continue;
        for (const d of final(r)) if (d.sure && ((d.prop === 'transition' && split(d.value).some(everything) && !r.decls.some((x) => x.prop === 'transition-property' && x.at > d.at)) || (d.prop === 'transition-property' && d.value === 'all'))) out.push({ at: d.at, say: ALL });
      }
      for (const s of doc.styles) {
        const t = s.get('transition'), p = s.get('transitionProperty');
        if (typeof t?.value === 'string' && split(t.value).some(everything)) out.push({ at: t.at, say: ALL });
        else if (p?.value === 'all') out.push({ at: p.at, say: ALL });
      }
      return out;
    },
    bad: [
      'export const A = () => <button className="px-3 transition-all hover:bg-zinc-100">Save</button>;',
      'export const A = () => <button className="px-3 transition-all data-[state=active]:text-foreground">Save</button>;',
      "const a = cva('transition-all duration-200 hover:bg-zinc-100', { variants: { tone: { calm: 'text-sm' } } });",
      '.button { transition: all 150ms ease-out; }',
      '.button { transition: 0.2s; }',
      '<style>.a { transition: opacity 1s, all .2s linear }</style><p class="a">Hello</p>',
      "export const A = () => <a href=\"/\" style={{ transition: 'all .2s' }}>Home</a>;",
    ],
    good: [
      'export const A = () => <button className="px-3 transition-colors hover:bg-zinc-100">Save</button>;',
      'export const A = () => <button className="px-3 transition-all hover:text-title">Save</button>;',
      'export const A = () => <button className="transition-[scale,opacity]" title="transition-all">Save</button>;',
      'export const A = () => <div className="our-panel transition-all hover:opacity-80">Text</div>;',
      '.button { transition-property: scale, background-color; transition-duration: 150ms; }',
      '.button { transition: opacity 150ms cubic-bezier(0, 0, 0.2, 1), scale .2s; /* transition: all 1s */ }',
      '.transition-all { transition-property: all; }',
      '.button { transition: 80ms ease-out; transition-property: color, background-color; }',
      '.button { transition: none; } .b { transition: var(--t); } .c { transition: all 0s; }',
      '@media (prefers-reduced-motion: reduce) { * { transition: all 0.01ms; } }',
      'const text = "transition-all"; export const A = () => <p>transition-all</p>;',
      { 'package.json': '{"dependencies":{"react":"19.0.0"}}', 'a.tsx': 'export const A = () => <p className="transition-all">Not a Tailwind project</p>;' },
    ],
  },
  {
    id: 'animation-performance',
    must: false,
    skill: 'ordinary-motion',
    find(doc) {
      const out = [], say = (l) => `Animates ${l.join(' and ')}, so the page is laid out again at every step. A transform avoids that.`, fix = 'transition: transform';
      // Only what a transform can do as well. A fold has to change its height, and a margin pushes what stands beside it.
      // Where the size changes with the place, the page is laid out again anyway.
      const slow = (v, both) => (both || split(v).some((p) => /^(max-|min-)?(width|height)$/.test(p.trim().split(/\s+/)[0])) ? [] : split(v).map((p) => p.trim().split(/\s+/)[0]).filter((p) => PLACE.test(p)));
      // Held on two sides it changes its size, and a transform would bend it.
      const held = (has) => (has('left') && has('right')) || (has('top') && has('bottom')) || has('inset');
      if (doc.app.tailwind) for (const c of doc.classes) {
        // [&_.map]:transition-[left] is about somebody else's element.
        const p = !c.variants.some((v) => /^\[&.*[_>+~ ]/.test(v)) && /^transition-\[(.+)\]$/.exec(c.name);
        // A library may set the place from outside. Then nobody can change it here.
        const l = p ? slow(p[1].replace(/_/g, ' '), held((k) => c.list.some((x) => k in x.set)) && !c.list.some((x) => /^(left|right|top|bottom|inset)/.test(x.name) && x.variants.length)).filter((k) => c.list.some((x) => (k in x.set || (k === 'inset' && 'top' in x.set)) && !x.variants.some((v) => /^(before|after|\*+)$/.test(v)))) : [];
        const rest = p && split(p[1].replace(/_/g, ' ')).map((x) => x.trim()).filter((x) => !PLACE.test(x));
        if (l.length) out.push({ at: c.at, say: say(l), fix: rest.length ? `transition-[${[...rest, doc.app.tailwind === 4 ? 'translate' : 'transform'].join(',')}]` : 'transition-transform' });
      }
      // A transform cannot do it: a share of the parent, or a size that changes with it.
      const told = new Set(doc.rules.filter((r) => frames(r) && r.decls.some((d) => /^(width|height)$/.test(d.prop) || (PLACE.test(d.prop) && /%|[($]/.test(d.value)))).map(nameOf));
      for (const r of doc.rules) for (const d of final(r)) {
        if (frames(r)) { if (PLACE.test(d.prop) && !told.has(nameOf(r)) && d.sure) { told.add(nameOf(r)); out.push({ at: d.at, say: say([d.prop]), fix: 'transform: translate(…)' }); } continue; }
        if (!/^transition(-property)?$/.test(d.prop) || !d.sure || HELD.test(r.selector) || r.decls.some((x) => /^inset-inline/.test(x.prop))) continue;
        const l = slow(d.value, held((k) => r.decls.some((x) => x.prop === k && !/^(auto|unset|initial)$/.test(x.value))));
        if (l.length) out.push({ at: d.at, say: say(l), fix });
      }
      for (const s of doc.styles) { const t = s.get('transition') ?? s.get('transitionProperty'), l = typeof t?.value === 'string' ? slow(t.value) : []; if (l.length) out.push({ at: t.at, say: say(l), fix }); }
      for (const t of doc.tags) if (/^(motion|m)\./.test(t.name)) for (const k of ['animate', 'whileHover', 'whileTap', 'whileInView']) {
        const o = t.props[k] && look(doc, t.props[k]);
        for (const e of o?.kind === 'object' ? o.entries : []) if (PLACE.test(css(e.key ?? ''))) { out.push({ at: e.at, say: say([e.key]), fix: /top|bottom/i.test(e.key) ? 'y' : 'x' }); break; }
      }
      return out;
    },
    bad: [
      '.panel { transition: left 200ms ease-out; }',
      '.panel { transition: opacity 200ms ease-out, inset .2s; }',
      '@keyframes in { from { top: -40px; } to { top: 0; } } .note { animation: in 200ms ease-out; }',
      'export const A = () => <div className="left-0 transition-[left,right] duration-200">Menu</div>;',
      "import { motion } from 'motion/react'; export const A = () => <motion.div animate={{ left: 40 }} />;",
    ],
    good: [
      '.panel { transition: translate 200ms ease-out, opacity 200ms; left: 0; }',
      '.fold { transition: grid-template-rows 200ms ease-out, margin-top 200ms; }',
      '.sheet { left: 0; right: 0; transition: left 200ms, right 200ms; } .slider-thumb { transition: left 100ms; }',
      '@keyframes run { from { left: -40%; } to { left: 100%; } } .line { animation: run 1s infinite; }',
      'export const A = () => <Positioner className="transition-[top,left] duration-200" />;',
      '@keyframes in { from { transform: translateY(-40px); } to { transform: none; } } .note { animation: in 200ms ease-out; }',
      'export const A = () => <div className="left-0 transition-[translate,opacity] duration-200">Menu</div>;',
      "import { motion } from 'motion/react'; export const A = () => <motion.div animate={{ x: 40 }} style={{ left: 0 }} />;",
      '.line { position: absolute; transition: left 300ms ease-out, width 300ms ease-out; }',
      '.drag-preview { position: fixed; top: 0; transition: left 120ms ease-out; }',
      'export const A = () => <section className="[&_.map-bottom]:bottom-4 [&_.map-bottom]:transition-[bottom]">{map}</section>;',
      '.a { transition: border-left-color 200ms, text-underline-offset 200ms; }',
    ],
  },
  {
    id: 'never-scale-zero',
    must: false,
    skill: 'ordinary-motion',
    find(doc) {
      const out = [], say = 'Grows out of nothing. Start at 0.95 and fade it in.', point = /ripple|ping|pulse|wave|load|spin|dot|bounc|burst|confetti|particle|ring|blob|bubble|glow|radar|splash|blink|twinkle|check|tick|thumb|mark|icon|cursor|badge|pin|pointer|::?(before|after)/i;
      const zero = (d) => d.sure && ((d.prop === 'transform' && /\bscale(3d)?\(\s*0(\.0+)?\s*(,\s*0\s*)*\)/.test(d.value)) || (d.prop === 'scale' && /^0(\s+0)?$/.test(d.value)));
      const endless = new Set(doc.rules.flatMap((r) => r.decls.filter((d) => /^animation/.test(d.prop) && /infinite/.test(d.value)).flatMap((d) => split(d.value).flatMap((p) => split(p, ' ')))));
      const told = new Set();
      for (const r of doc.rules) for (const d of r.decls) {
        if (!zero(d) || point.test(r.selector) || calm(r)) continue;
        if (frames(r)) { const n = nameOf(r); if (/^(from|0%)/.test(r.own) && !point.test(n) && !endless.has(n) && !told.has(n)) { told.add(n); out.push({ at: d.at, say, fix: 'scale(0.95)' }); } } else if (r.decls.some((x) => x.prop === 'transition' && x.value !== 'none')) out.push({ at: d.at, say, fix: 'scale(0.95)' });
      }
      if (doc.app.tailwind) for (const c of doc.classes) {
        if (c.tag && (c.tag.icon || c.tag.is === 'svg' || !/^[a-z]/.test(c.tag.name))) continue; // two signs that swap
        if (c.name === 'zoom-in-0' || (c.name === 'scale-0' && c.list.some((x) => /^(transition(-all|-transform|-\[.*(scale|transform).*\])?)$/.test(x.name)))) out.push({ at: c.at, say, fix: c.name.replace(/0$/, '95') });
      }
      for (const t of doc.tags) if (/^(motion|m)\./.test(t.name) && t.props.initial) {
        const o = look(doc, t.props.initial), e = o.kind === 'object' && o.entries.find((x) => x.key === 'scale'), again = t.props.transition && /repeat/.test(doc.text.slice(t.props.transition.from, t.props.transition.to));
        if (e && certain(doc, e.value) === 0 && !again) out.push({ at: e.at, say, fix: 'scale: 0.95' });
      }
      return out;
    },
    bad: [
      '@keyframes pop { from { transform: scale(0); } to { transform: scale(1); } } .menu { animation: pop 200ms ease-out; }',
      '.menu { transform: scale(0); transition: transform 200ms ease-out; } .menu.open { transform: scale(1); }',
      'export const A = () => <div className="scale-0 transition-transform data-[open]:scale-100">Menu</div>;',
      "import { motion } from 'motion/react'; export const A = () => <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} />;",
    ],
    good: [
      '@keyframes pop { from { transform: scale(0.95); opacity: 0; } } .menu { animation: pop 200ms ease-out; }',
      '@keyframes grow { from { transform: scaleX(0); } } .bar { animation: grow 200ms ease-out; }',
      '@keyframes ripple { from { transform: scale(0); } } .drop { animation: ripple 400ms ease-out; }',
      '@keyframes beat { 0% { transform: scale(0); } } .mark { animation: beat 1s infinite; }',
      'export const A = () => <div className="scale-0">Menu</div>;',
      "import { motion } from 'motion/react'; export const A = () => <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1 }} />;",
    ],
  },
  {
    id: 'hover-gating',
    must: false,
    skill: 'ordinary-motion',
    find(doc) {
      const still = (v) => /^(none|0|1)?$/.test(v.replace(/\b(scale\w*\([1,\s]+\)|(translate|rotate|skew)\w*\(([0,\s]|px|deg|%)+\))/g, '').trim());
      const out = [], say = 'Moves on hover, also after a tap, and then it stays like that. Only a real pointer should do this.';
      for (const r of doc.rules) {
        if (!/:hover\b/.test(r.selector) || /scrollbar|tooltip|popover|::?(before|after)/i.test(r.selector) || r.inside.some((i) => /\bhover\s*:\s*hover|pointer\s*:\s*fine|min-width|prefers-reduced-motion:\s*reduce|print/.test(i))) continue;
        const d = r.decls.find((x) => /^(transform|scale|translate|rotate)$/.test(x.prop) && x.sure && !still(x.value));
        if (d) out.push({ at: d.at, say, fix: '@media (hover: hover) and (pointer: fine) { … }' });
      }
      return out;
    },
    bad: ['.card:hover { transform: scale(1.05); }', '.card:hover .image { scale: 1.05; }', '<style>a:hover { transform: translateY(-2px) }</style><a href="/">Home</a>'],
    good: [
      '@media (hover: hover) and (pointer: fine) { .card:hover { transform: scale(1.05); } }',
      '.card { @media (hover: hover) { &:hover { transform: scale(1.05); } } }',
      '.card:hover { background: #eee; }',
      '.card:active { transform: scale(0.96); }',
      '.card:hover { transform: none; } .knob.disabled:hover { transform: scale(1) translate(0px, 0); }',
      '.flip:hover .front { transform: rotateY(0deg); }',
      '.help:hover .popover { opacity: 1; transform: translateY(4px); }',
    ],
  },
  {
    id: 'reduced-motion',
    must: true,
    skill: 'ordinary-motion',
    whole(project) {
      if (whole(project, /prefers-reduced-motion|motion-(reduce|safe)\b|reduced-?motion/i)) return [];
      const out = [], far = (v) => { const n = px(v); return /%$|[dsl]?v[wh]$/.test(v) ? Math.abs(parseFloat(v)) >= 50 : n !== undefined && Math.abs(n) >= 40; };
      const moves = (d) => (d.prop === 'transform' ? [...d.value.matchAll(/\btranslate(3d|X|Y)?\(([^()]*)\)/g)].flatMap((m) => split(m[2])) : d.prop === 'translate' ? split(d.value, ' ') : []).find((v) => far(v));
      const say = (v) => `Moves by ${v}, and nothing in this project turns that down for people who asked for less motion.`, fix = '@media (prefers-reduced-motion: reduce) { … }';
      for (const app of project.apps) {
        let first;
        for (const d of project.docs) {
          if (first || d.app.dir !== app.dir || !d.web) continue;
          if (/keyframes/.test(d.text)) for (const r of d.rules) if (frames(r)) for (const x of r.decls) if (x.sure && !first && moves(x)) first = { doc: d, at: x.at, say: say(moves(x)), fix };
          if (!first && d.kind === 'jsx' && /\b(framer-motion|motion\/react)\b/.test(d.text)) for (const t of d.tags) {
            const o = !first && /^(motion|m)\./.test(t.name) && t.props.initial && look(d, t.props.initial), e = o && o.kind === 'object' && o.entries.find((x) => /^[xy]$/.test(x.key ?? '')), v = e && certain(d, e.value);
            if (v !== undefined && (typeof v === 'number' ? Math.abs(v) >= 40 : typeof v === 'string' && far(v))) first = { doc: d, at: e.at, say: say(typeof v === 'number' ? `${v}px` : v), fix: '<MotionConfig reducedMotion="user">' };
          }
        }
        if (first) out.push(first);
      }
      return out;
    },
    bad: [
      '@keyframes in { from { transform: translateX(100%); } } .sheet { animation: in 300ms ease-out; }',
      "import { motion } from 'motion/react'; export const A = () => <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} />;",
    ],
    good: [
      '@keyframes in { from { transform: translateX(100%); } } .sheet { animation: in 300ms ease-out; } @media (prefers-reduced-motion: reduce) { .sheet { animation: none; } }',
      '@keyframes turn { to { transform: rotate(360deg); } } .spinner { animation: turn 1s linear infinite; }',
      '@keyframes in { from { transform: translateY(8px); opacity: 0; } } .note { animation: in 200ms ease-out; }',
      "import { motion, useReducedMotion } from 'motion/react'; export const A = () => { const calm = useReducedMotion(); return <motion.div initial={{ y: 80 }} animate={{ y: 0 }} />; };",
    ],
  },
  {
    id: 'wcag-motion',
    must: true,
    skill: 'ordinary-motion',
    find(doc) {
      const out = [], stops = /\.pause\(|\bpause\b|animation-?play-?state/i.test(doc.text);
      for (const t of doc.tags) {
        if (t.is === 'marquee' || t.is === 'blink') out.push({ at: t.at, say: 'Moves by itself, and nobody can stop it.' });
        const on = (k) => { const p = attr(t, k); return !!p && !(p.kind === 'code' && certain(doc, p) !== true); };
        if (t.is === 'video' && !stops && !t.props.ref && on('autoPlay') && on('loop') && !attr(t, 'controls') && !t.spread && t.props['aria-hidden']?.value !== 'true') out.push({ at: t.at, say: 'Plays by itself without an end, and nothing here can stop it.', fix: 'controls' });
      }
      return out;
    },
    bad: ['<video src="a.mp4" autoplay muted loop></video>', 'export const A = () => <video src="a.mp4" autoPlay muted loop playsInline />;', '<marquee>News</marquee>'],
    good: [
      '<video src="a.mp4" autoplay muted loop controls></video>',
      '<video src="a.mp4" autoplay muted></video>',
      '<video src="a.mp4" autoplay muted loop></video><button type="button" onclick="document.querySelector(\'video\').pause()">Stop</button>',
      'export const A = ({ on }) => <video src="a.mp4" autoPlay={on} muted loop />;',
    ],
  },
  {
    id: 'focus-visible',
    must: true,
    skill: 'ordinary-a11y',
    find(doc, project) {
      const out = [], say = 'Takes the focus ring away and puts nothing in its place. With a keyboard nobody sees where they are.';
      const none = (d) => /^outline(-style|-width)?$/.test(d.prop) && /^(none|0|0px)$/.test(d.value);
      const shows = (d) => !none(d) && /^(outline|box-shadow|border|background|text-decoration|color|filter|text-underline|transform|scale)/.test(d.prop) && !/^(none|0)$/.test(d.value);
      const press = (s) => /^(a|button|summary|select)(?![\w-])|^(\*|)$|\.(btn|button|link|tab|toggle|switch|chip|icon-?button)(?![a-z]|[-_]+(input|field|panel|pane|content|list|group|editor|container|wrap\w*|bar)(?![a-z]))/i.test(s);
      for (const r of doc.rules) {
        if (frames(r) || r.open) continue;
        const d = r.decls.find(none);
        if (!d || (/:focus/.test(r.selector) && r.decls.some(shows)) || r.decls.some((x) => x.prop === 'outline' && !none(x)) || /:not\(:focus-visible\)|[.[][^\s:]*(focus|mouse|keyboard)/i.test(r.selector) || doc.rules.some((x) => x.parent === r && /focus/.test(x.own))) continue;
        const mine = split(r.selector).map(last).filter((s) => press(bare(s)) && !/:(hover|active)/.test(s) && !/^\*?$/.test(s));
        if (!mine.length || mine.length < split(r.selector).length) continue;
        if (!elsewhere(project).some((f) => mine.some((s) => { const [first, ...rest] = bare(s).split(/(?=\.)/); return rings(f, ...(first[0] === '.' ? ['', [first, ...rest]] : [first, rest])); }))) out.push({ at: d.at, say, fix: ':focus-visible { outline: 2px solid; outline-offset: 2px }' });
      }
      const tailwind = doc.app.tailwind;
      for (const tag of doc.tags) {
        const type = tag.is === 'input' ? typeOf(doc, tag) : '', zero = attr(tag, 'tabIndex');
        if (!(/^(button|a|summary|select)$/.test(tag.is ?? '') || /^(checkbox|radio|range|submit|button|file|color)$/.test(type ?? '') || (tag.is && zero && certain(doc, zero) === 0 && tag.props.role?.value === 'button'))) continue;
        if (zero && certain(doc, zero) === -1) continue; // no Tab ever gets here
        if (doc.kind === 'jsx' && tag.props.style) { const o = style(doc, { ...tag, props: { style: tag.props.style }, spread: false, spreads: [] }).get('outline'); if (o?.value === 'none' || o?.value === 0) { out.push({ at: o.at, say, fix: 'Take it out' }); continue; } }
        if (!tailwind || !ownClasses(doc, tag) || /^(tab|option|radio|menuitem.*|treeitem)$/.test(tag.props.role?.value ?? '')) continue; // there the chosen one has the focus
        const { sure, maybe } = classes(doc, tag), all = [...sure, ...maybe.flat()], off = sure.find((c) => /^outline-(none|hidden|0)$/.test(c.name) && c.variants.every((v) => /^focus(-visible)?$/.test(v)));
        const visible = (c) => c.variants.some((v) => /focus|highlighted/.test(v)) && !(Object.keys(c.set).length && Object.keys(c.set).every((k) => k === 'outlineStyle'));
        if (!off || all.some(visible) || all.some((c) => !c.known || /^(peer|group)(\/|$)/.test(c.name)) || up(tag, (t) => /focus/.test(t.props.className?.value ?? t.props.class?.value ?? ''))) continue;
        // One ring for the whole page. A class lies in the last layer, and what lies in no layer wins against it.
        const own = all.map((c) => `.${c.raw ?? c.name}`);
        if (elsewhere(project).some((f) => f.alone && (!f.layer || (tailwind !== 4 && f.weight > 1)) && rings(f, tag.is, own))) continue;
        out.push({ at: off.at, say, fix: 'focus-visible:outline-2 focus-visible:outline-offset-2' });
      }
      return out;
    },
    bad: [
      'button:focus { outline: none; }',
      'a { color: inherit; outline: 0; }',
      '.btn:focus-visible { outline: none; }',
      'export const A = () => <button className="px-3 outline-none hover:bg-zinc-100">Save</button>;',
      "export const A = () => <a href=\"/\" style={{ outline: 'none' }}>Home</a>;",
      'button:focus { outline: none; } :focus-visible:not(button) { outline: 2px solid #06c; }',
      { 'a.css': '@layer base { :focus-visible { outline: 2px solid #06c; } }', 'b.tsx': 'export const A = () => <button className="px-3 outline-none">Save</button>;' },
    ],
    good: [
      'button:focus { outline: none; box-shadow: 0 0 0 2px #06c; }',
      'button:focus { outline: none; } button:focus-visible { outline: 2px solid #06c; }',
      'button:focus:not(:focus-visible) { outline: none; }',
      '.by-mouse button { outline: none; }',
      '.dialog:focus { outline: none; } input { outline: none; } .link-input { outline: 0; } .tab-content { outline: 0; }',
      'export const A = () => <button className="px-3 outline-none focus-visible:ring-2">Save</button>;',
      'export const A = () => <div tabIndex={-1} className="outline-none">Text</div>;',
      'export const A = () => <button tabIndex={-1} aria-hidden className="absolute inset-y-0 outline-none" onClick={next} />;',
      'export const A = ({ look }) => <button className={cn(look, "outline-none")}>Save</button>;',
      { 'a.css': 'a { outline: none; }', 'b.css': ':focus-visible { outline: 2px solid #06c; }' },
      { 'a.css': ":focus-visible:not(.editor):not([contenteditable='true']):not(input) { outline: 2px solid #06c; }", 'b.tsx': 'export const A = () => <button className="px-3 outline-hidden">Save</button>;' },
    ],
  },
  {
    id: 'keyboard-patterns',
    must: true,
    skill: 'ordinary-a11y',
    find(doc) {
      const out = [];
      for (const t of doc.tags) {
        const p = attr(t, 'tabIndex'), n = p && (p.kind === 'string' ? Number(p.value) : certain(doc, p));
        if (typeof n === 'number' && n > 0) out.push({ at: p.at, say: `Tab number ${n} jumps ahead of everything else on the page. Only 0 and -1 keep the order.`, fix: doc.kind === 'jsx' ? 'tabIndex={0}' : 'tabindex="0"' });
      }
      return out;
    },
    bad: ['<button type="button" tabindex="1">Save</button>', 'export const A = () => <div role="button" tabIndex={2} onKeyDown={go}>Save</div>;'],
    good: ['<button type="button" tabindex="0">Save</button>', '<h1 tabindex="-1">Hello</h1>', 'export const A = ({ n }) => <div role="button" tabIndex={n}>Save</div>;', 'export const A = ({ on }) => <div role="tab" tabIndex={on ? 0 : -1}>Save</div>;'],
  },
  {
    id: 'native-elements-first',
    must: true,
    skill: 'ordinary-a11y',
    find(doc) {
      const out = [], fix = '<button type="button">', arrows = /Arrow(Up|Down)|activedescendant|\bkeyCode\b|key(down|up)\.(up|down)/.test(doc.text);
      for (const t of doc.tags) {
        const click = event(t, 'click'), key = event(t, 'keydown', 'keyup', 'keypress');
        if (!click || t.spread) continue;
        // The text comes in as HTML, and the click belongs to the links in it. A key presses them too.
        if ('v-html' in t.props || 'dangerouslySetInnerHTML' in t.props) continue;
        const role = text(doc, t, 'role'), focus = attr(t, 'tabIndex');
        if (t.is === 'a') { if (!('href' in t.props) && !('xlink:href' in t.props) && !role && !focus && !key) out.push({ at: t.at, say: 'A link without an address. A keyboard never reaches it.', fix }); continue; }
        if (!/^(div|span|li|p|img|svg|i|b|strong|em|article|section|td|tr|h[1-6]|figure)$/.test(t.is ?? '') || key) continue;
        const unknown = (x) => !x.is && x.name && !x.icon, other = inside(t, (x) => ACTS(x) || unknown(x)).length || up(t, ACTS);
        if (role === 'button' || role === 'link') { if (!focus) out.push({ at: t.at, say: 'Is called a button, but a keyboard never reaches it.', fix }); else if (certain(doc, focus) !== -1 && !other) out.push({ at: t.at, say: 'Is called a button, but Enter and Space do nothing.', fix }); continue; }
        if (attr(t, 'role') || focus || attr(t, 'contentEditable') || t.props['aria-hidden'] || other) continue;
        // A click beside a dialog closes it, and Esc does the same.
        const cls = doc.text.slice(t.at, t.openEnd);
        if (/\binset-0\b|inset\s*:\s*0|backdrop|overlay|scrim|\bmask\b|\bdim\b|slide|carousel|spinner|track|rail/i.test(cls)) continue;
        // A row in a list that opens under a field: there the arrow keys choose, from the field.
        if (arrows || event(t, 'mouseenter', 'mousemove', 'mouseover', 'pointermove', 'pointerenter')) continue;
        const own = click.kind === 'true' ? '' : doc.text.slice(click.from, click.to), named = /^\w+$/.test(own.trim()) && look(doc, click), code = named?.kind === 'function' ? doc.text.slice(named.from ?? named.at, named.to ?? named.end) : own;
        // With .closest('a, button') it steps back for what stands in it, which a keyboard reaches.
        if (!code || /focus|\bdebug|console\.|\.closest\(/i.test(code) || !code.replace(/\b\w+\??\.(stopPropagation|preventDefault)\(\)|\(?\b(e|ev|evt|event|_)?\b\)?\s*(:\s*[\w.<>]+)?\s*\)?\s*=>|[{}();\s]/g, '')) continue;
        out.push({ at: t.at, say: t.is === 'img' || t.is === 'svg' ? 'A picture that listens to a click. A keyboard never reaches it.' : 'Listens to a click, but is no button. A keyboard never reaches it.', fix });
      }
      return out;
    },
    bad: [
      'export const A = () => <div className="card" onClick={() => open(1)}>Settings</div>;',
      'export const A = () => <span onClick={close}>Close</span>;',
      'export const A = () => <a onClick={open}>Settings</a>;',
      '<div role="button" onclick="go()">Go</div>',
      { 'a.vue': '<template><div @click="open">Settings</div></template>' },
    ],
    good: [
      'export const A = () => <button type="button" onClick={open}>Settings</button>;',
      'export const A = () => <div onClick={(e) => e.stopPropagation()}><p>Text</p></div>;',
      'export const A = () => <div role="button" tabIndex={0} onClick={go} onKeyDown={go}>Go</div>;',
      'export const A = () => <div className="fixed inset-0 bg-black/50" onClick={close} />;',
      { 'a.vue': '<template><div v-html="text" @click="openLink"></div></template>' },
      'export const A = ({ html }) => <div onClick={openLink} dangerouslySetInnerHTML={{ __html: html }} />;',
      'export const A = () => <div onClick={(e) => { if (!e.target.closest("a, button")) open(); }}><Words /></div>;',
      'export const A = ({ fold }) => { const press = (e) => { if (!e.target.closest("button")) close(); }; return <div className="bar" onClick={press}><p>Title</p>{fold}</div>; };',
      'export const A = () => <article onClick={open}><a href="/1">Read</a></article>;',
      'export const A = () => <li onMouseEnter={() => mark(1)} onClick={() => choose(1)}>Berlin</li>;',
      'export const A = () => <div className="carousel-item" onClick={() => go(2)}>Two</div>;',
      'export const A = (props) => <div onClick={open} {...props}>Go</div>;',
      'export const A = () => <div onClick={() => ref.current.focus()}>Search</div>;',
      { 'a.vue': '<template><i @click="handleFocus"></i></template>' },
    ],
  },
  {
    id: 'ios-input-zoom',
    must: true,
    skill: 'ordinary-forms',
    find(doc, project) {
      const { deps } = doc.app;
      if (locked(project) || 'electron' in deps || '@tauri-apps/api' in deps) return [];
      const out = [], say = (n) => `${n}px in a field. Under 16 an iPhone zooms the whole page when one taps it.`;
      const field = (tag) => tag.is === 'select' || writes(doc, tag);
      for (const tag of doc.tags) {
        if (!field(tag)) continue;
        let size = seen(doc, tag).get('fontSize');
        const c = doc.app.tailwind && doc.kind === 'jsx' && ownClasses(doc, tag) && classes(doc, tag);
        if (!size && c) size = said({ sure: c.sure.filter((x) => !x.variants.length), maybe: c.maybe }, 'fontSize');
        // A size only for wide screens or a mouse does not help here. One for a finger does.
        const more = [...(c ? [...c.sure, ...c.maybe.flat()] : classes(doc, tag).sure)].filter((x) => x.variants.length && 'fontSize' in x.set && !x.variants.some((v) => /^(selection|placeholder|file|disabled|aria-|data-|before|after|sm$|md$|lg$|xl$|2xl$)/.test(v)));
        if (typeof size?.value === 'number' && size.value < 16 && size.value > 0 && !more.length) out.push({ at: size.at, say: say(size.value), fix: doc.app.tailwind && doc.text[size.at] === 't' ? `text-base md:${/^\S*?(?=["'`\s])/.exec(doc.text.slice(size.at))?.[0] ?? 'text-sm'}` : 'font-size: 16px' });
      }
      if (doc.kind === 'html' && doc.tags.some(field)) return out;
      const of = (s) => /^(input|textarea|select)(?![\w-])/i.test(last(s)) && !/\[type=["']?(checkbox|radio|range|file|submit|button|hidden|color|image|reset)|::/.test(last(s));
      const rules = doc.rules.filter((r) => split(r.selector).some(of) && !frames(r)), size = (r) => r.decls.findLast?.((d) => d.prop === 'font-size') ?? r.decls.filter((d) => d.prop === 'font-size').at(-1);
      if (!rules.some((r) => { const d = size(r); return d && (!d.sure || !(px(d.value, { rem: doc.app.rem ?? 16 }) < 16)); })) for (const r of rules) {
        const d = size(r), n = d && px(d.value, { rem: doc.app.rem ?? NaN });
        if (n < 16 && !r.inside.some((i) => /^@media/.test(i))) out.push({ at: d.at, say: say(n), fix: 'font-size: 16px' });
      }
      return out;
    },
    bad: [
      'input { font-size: 14px; }',
      '.search textarea { font-size: 0.875rem; }',
      'export const A = () => <input aria-label="Name" className="border px-3 text-sm" />;',
      'export const A = ({ className }) => <input aria-label="Name" className={cn("border text-sm", className)} />;',
      '<style>.field { font-size: 13px }</style><label>Name <input class="field" name="name"></label>',
    ],
    good: [
      'input { font-size: 16px; }',
      'input[type="checkbox"] { font-size: 12px; } input::placeholder { font-size: 12px; }',
      'input { font-size: 14px; } @media (max-width: 640px) { input { font-size: 16px; } }',
      'export const A = () => <input aria-label="Name" className="border text-base md:text-sm" />;',
      'export const A = () => <input aria-label="Name" className="border text-sm pointer-coarse:text-base" />;',
      'export const A = () => <input type="checkbox" className="text-sm" />;',
      { 'index.html': '<meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no">', 'a.css': 'input { font-size: 13px; }' },
      'export const A = ({ size }) => <input aria-label="Name" className={cn("text-sm", size)} />;',
    ],
  },
  {
    id: 'touch-target',
    must: true,
    skill: 'ordinary-a11y',
    find(doc, project) {
      const out = [], most = (s, key, min) => { const all = s.all(key), low = s.has(min) === false ? [] : s.all(min); return !all?.length || !low || [...all, ...low].some((v) => typeof v.value !== 'number') ? undefined : Math.max(...all.map((v) => v.value), ...low.map((v) => v.value)); };
      for (const tag of doc.tags) {
        const role = tag.props.role?.value;
        if (!(tag.is === 'button' || (role === 'button' && tag.is) || (tag.is === 'a' && 'href' in tag.props && mute(doc, tag) === true))) continue;
        const s = seen(doc, tag), size = (key, min, a, b) => { const n = most(s, key, min), p = [a, b].map((x) => (s.edge('padding', x)?.value ?? (s.has('padding') === false ? 0 : NaN))); return n === undefined || p.some((x) => typeof x !== 'number' || Number.isNaN(x)) ? undefined : Math.max(n, p[0] + p[1]) + (tag.is === 'button' || doc.app.tailwind ? 0 : p[0] + p[1]); };
        const w = size('width', 'minWidth', 'left', 'right'), h = size('height', 'minHeight', 'top', 'bottom');
        if (!(w < 24 || h < 24) || w === 0 || h === 0 || (w === undefined && h === undefined)) continue;
        if (classes(doc, tag).sure.some((c) => c.variants.some((v) => /^(before|after|pointer|any-pointer|max-|sm|md)/.test(v))) || (doc.kind === 'html' && sheet(doc).some((x) => /:(before|after)/.test(x.state) && about(tag, x.list) !== false))) continue;
        const need = Math.ceil((24 - Math.min(w ?? 24, h ?? 24)) / 2);
        out.push({ at: (h < 24 ? s.get('height') ?? s.get('minHeight') : s.get('width'))?.at ?? tag.at, say: `${w === undefined ? `${h} high` : h === undefined ? `${w} wide` : `${w} by ${h}`}. A mouse needs 24, a finger 44.`, fix: classes(doc, tag).sure.some((c) => c.known) ? `relative after:absolute after:-inset-[${need}px]` : `::after { content: ""; position: absolute; inset: -${need}px }` });
      }
      return out;
    },
    bad: [
      'export const A = () => <button type="button" aria-label="Close" className="size-4" onClick={close}><X /></button>;',
      'export const A = () => <button type="button" aria-label="Close" style={{ width: 20, height: 20 }}>x</button>;',
      '<style>.x { width: 16px; height: 16px; padding: 0 }</style><button class="x" aria-label="Close">x</button>',
    ],
    good: [
      'export const A = () => <button type="button" aria-label="Close" className="size-6" onClick={close}>x</button>;',
      'export const A = () => <button type="button" aria-label="Close" className="relative size-4 after:absolute after:-inset-2">x</button>;',
      'export const A = () => <button type="button" aria-label="Close" className="h-4 min-h-6 w-10">x</button>;',
      'export const A = ({ className }) => <button type="button" aria-label="Close" className={cn("size-4", className)}>x</button>;',
      '<style>.x { width: 16px; height: 16px; position: relative } .x::after { content: ""; position: absolute; inset: -14px }</style><button class="x" aria-label="Close">x</button>',
      '<style>.x { width: 16px; height: 16px; padding: 14px }</style><button class="x" aria-label="Close">x</button>',
    ],
  },
  {
    id: 'wcag-contrast',
    must: true,
    skill: 'ordinary-contrast',
    find(doc) {
      const out = [], told = new Set(), quiet = /disabled|placeholder|selection|::|logo/i;
      const judge = (at, ink, ground, size, weight, named, where = '', sign = false) => {
        const f = colour(ink), b = colour(ground);
        if (!f || !b || !f.a || b.a < 1 || told.has(at)) return;
        const large = size >= 24 || (size >= 18.66 && weight >= 700), n = contrast(f, b), need = large ? 3 : 4.5;
        if (n >= need || n < 1.02) return;
        told.add(at);
        out.push({ at, say: `${Math.floor(n * 10) / 10} to 1${where}. ${large ? 'Large text needs 3' : n < 3 && sign ? 'Text needs 4.5, an icon 3' : 'Text needs 4.5'}.`, fix: named?.(f, b, need) ?? better(f, b, need) });
      };
      if (doc.app.tailwind) {
        const seenLists = new Set();
        for (const { list, tag } of doc.classes) {
          if (seenLists.has(list) || !list.some((c) => typeof c.set.color === 'string') || !list.some((c) => typeof c.set.backgroundColor === 'string')) continue;
          seenLists.add(list);
          if (tag && (tag.props['aria-hidden'] || 'disabled' in tag.props || mute(doc, tag) === true || unseen(tag) || (!tag.children.length && tag.is && !writes(doc, tag)) || onlySigns(tag))) continue;
          const one = (key, dark) => { const l = list.filter((c) => key in c.set && c.variants.join() === (dark ? 'dark' : '')); return l.length === 1 ? l[0] : undefined; };
          const some = (key, dark) => list.some((c) => key in c.set && c.variants.join() === (dark ? 'dark' : ''));
          if (some('opacity') || some('backgroundImage') || some('mixBlendMode') || list.some((c) => /^(bg-clip-text|bg-(gradient|linear|radial|conic)|mix-blend)/.test(c.name))) continue;
          const size = one('fontSize')?.set.fontSize ?? (tag && tag.is && !/^h[1-6]$/.test(tag.is) ? around(doc, tag) : undefined), weight = one('fontWeight')?.set.fontWeight ?? 400;
          for (const dark of [false, true]) {
            const ink = one('color', dark) ?? (dark && !some('color', true) ? one('color') : undefined), ground = one('backgroundColor', dark) ?? (dark && !some('backgroundColor', true) ? one('backgroundColor') : undefined);
            if (dark && ink?.set.color === one('color')?.set.color && ground?.set.backgroundColor === one('backgroundColor')?.set.backgroundColor) continue;
            if (!ink || !ground || (dark && !some('color', true) && !some('backgroundColor', true))) continue;
            judge(dark && !some('color', true) ? ground.at : ink.at, ink.set.color, ground.set.backgroundColor, size, weight, (f, b, need) => shade(doc, ink, ground, need), dark ? ' in the dark' : '');
          }
        }
      }
      // The words stand in one element, the ground in the one around it.
      for (const tag of doc.tags) {
        if (!tag.children.some((c) => c.kind === 'text' && words(c.value)) || tag.props['aria-hidden'] || 'disabled' in tag.props) continue;
        const s = seen(doc, tag), ink = s.get('color');
        if (!ink || typeof ink.value !== 'string' || s.has('opacity') !== false || s.has('backgroundImage') !== false || /absolute|fixed/.test(s.get('position')?.value ?? '')) continue;
        let ground = s.get('backgroundColor'), u = tag, l = s;
        while (!ground && l.has('backgroundColor') === false && l.has('backgroundImage') === false && l.has('opacity') === false && u.parent && u.parent.is && !/absolute|fixed/.test(l.get('position')?.value ?? '')) { u = u.parent; if (u.children.some((c) => c.kind === 'tag' && c !== tag && /^(img|video|picture|canvas)$/.test(c.is ?? '') && ('fill' in c.props || seen(doc, c).has('position') !== false))) break; l = seen(doc, u); ground = l.get('backgroundColor'); }
        if (!ground || l.has('backgroundImage') !== false || l.has('opacity') !== false) continue;
        const size = s.get('fontSize')?.value ?? around(doc, tag), weight = s.get('fontWeight')?.value ?? (/^(h[1-6]|b|strong)$/.test(tag.is) ? 700 : 400);
        if (/^h[1-6]$/.test(tag.is ?? '') && !s.get('fontSize')) continue;
        judge(ink.at, ink.value, ground.value, size, weight === 'bold' ? 700 : weight, doc.app.tailwind ? () => { const a = classes(doc, tag).sure.find((c) => c.at === ink.at), b = classes(doc, u).sure.find((c) => c.at === ground.at); return a && b && shade(doc, a, b, 4.5, true); } : undefined);
      }
      for (const r of doc.rules) {
        if (frames(r) || quiet.test(r.selector) || r.inside.some((i) => /print|forced-colors/.test(i))) continue;
        const s = style(doc, r), ink = s.get('color'), ground = s.get('backgroundColor');
        if (!ink || !ground || s.has('opacity') !== false || s.has('backgroundImage') !== false) continue;
        // A sign needs 3, and a rule does not say whether it is one.
        const n = contrast(colour(ink.value), colour(ground.value)), size = s.get('fontSize')?.value, weight = s.get('fontWeight')?.value;
        if (n >= 3 && (s.has('fontSize') === undefined || (size === undefined && !/^(a|p|li|td|th|label|button|input|body|span|code|kbd|blockquote)(?![\w-])|btn|button|badge|tag|label|chip|pill/i.test(last(split(r.selector)[0]))))) continue;
        if (n < 4.5 && outdone(doc, r, /^(color|background(-color)?)$/)) continue;
        judge(ink.at, ink.value, ground.value, size, weight === 'bold' ? 700 : weight ?? 400, undefined, '', s.has('fontSize') !== true && /icon|close|arrow|prev|next|backtop|indicator|dot/i.test(r.selector));
      }
      return out;
    },
    bad: [
      '.badge { color: #fff; background: #3b82f6; font-size: 14px; }',
      'body { color: #999; background-color: white; }',
      'export const A = () => <button className="bg-orange-500 px-4 text-sm text-white">Save</button>;',
      'export const A = () => <div className="bg-white p-4"><img src="a.png" alt="" /><p className="text-sm text-zinc-400">Three days left</p></div>;',
      '<style>.a { color: #aaa } main { background: #fff }</style><main><p class="a">Three days left</p></main>',
      "const badge = cva('rounded px-2 text-xs', { variants: { tone: { warm: 'bg-amber-500 text-white' } } }); export const A = () => <p className={badge()} />;",
    ],
    good: [
      '.badge { color: #fff; background: #1d4ed8; }',
      '.title { color: #fff; background: #3b82f6; font-size: 32px; }',
      '.button:disabled { color: #aaa; background: #fff; }',
      '.note { color: #fff; background: #aaa; } .note { color: #111; }',
      '.alert-good { color: #2dce89; background: #4fd69c; } .alert:not(.alert-quiet) { color: #111; }',
      'export const A = () => <button type="button" className="bg-white text-zinc-400"><svg /><span className="sr-only">Close</span></button>;',
      '.a { color: var(--ink); background: #fff; }',
      'export const A = ({ group }) => <span className="rounded-md bg-slate-100 text-slate-500">{group.icon}</span>;',
      'export const A = () => <button className="bg-blue-500 px-4 text-3xl text-white">Save</button>;',
      'export const A = () => <div className="bg-white p-4 dark:bg-black"><p className="text-sm text-zinc-600">Three days left</p></div>;',
      'export const A = () => <div className="bg-orange-500 bg-linear-to-r text-white">Hello</div>;',
      'export const A = () => <div className="bg-white"><img src="a.png" alt="" className="absolute inset-0" /><p className="text-zinc-300">Three days left</p></div>;',
      'export const A = () => <button type="button" aria-label="Close" className="bg-orange-500 text-white"><svg /></button>;',
      'export const A = () => <div className="bg-white"><Card><p className="text-zinc-400">Who knows what is around</p></Card></div>;',
    ],
  },
  {
    id: 'alt-by-purpose',
    must: true,
    skill: 'ordinary-a11y',
    find(doc, project) {
      const out = [];
      for (const t of doc.tags) {
        const hidden = t.props['aria-hidden'], isHidden = hidden && (hidden.kind === 'true' || hidden.value === 'true' || certain(doc, hidden) === true);
        const image = t.is === 'img' || (t.name === 'Image' && t.from === 'next/image'), given = up(t, (p) => p.props['aria-hidden'] || (p.name && !p.is && NAMED.some((n) => n in p.props)));
        if (image && !isHidden && !given && !t.spread && !t.spreads.length) {
          const p = t.props.alt, v = p && text(doc, t, 'alt');
          if (!p && !NAMED.some((n) => n in t.props) && !/^(presentation|none)$/.test(t.props.role?.value ?? '')) out.push({ at: t.at, say: 'A picture without words. Say what it tells, or alt="" when it only decorates.', fix: 'alt="…"' });
          else if (v && (/^[\w./-]+\.(png|jpe?g|gif|webp|svg|avif)$/i.test(v.trim()) || /^(image|img|photo|picture|icon|graphic|untitled)$/i.test(v.trim()))) out.push({ at: p.at, say: `Reads out "${v.trim()}". Say what the picture tells.`, fix: 'alt="…"' });
        }
        const is = really(doc, t, project);
        if (is === 'button' || (is === 'a' && 'href' in t.props) || (/^[a-z]/.test(t.is ?? '') && t.props.role?.value === 'button')) {
          if (isHidden && !(t.props.tabIndex ?? t.props.tabindex)) { out.push({ at: hidden.at, say: 'Hidden from a screen reader, but the keyboard still stops here.', fix: doc.kind === 'jsx' ? 'tabIndex={-1}' : 'tabindex="-1"' }); continue; }
          if (t.spread || given || isHidden || (!t.children.length && (doc.kind === 'html' || t.prop || !(event(t, 'click') || 'href' in t.props))) || (doc.kind === 'html' && /aria-label|ariaLabel/.test(scripts(doc))) || NAMED.some((n) => n in t.props) || (up(t, 'label') && !t.children.length)) continue;
          if (mute(doc, t) !== true) continue;
          const sign = t.children.find((c) => c.kind === 'text')?.value.trim();
          const what = !t.children.length ? 'Empty' : /icon|<svg|<img|\bi-\w/i.test(doc.text.slice(t.openEnd, t.end)) || inside(t, (x) => x.icon).length ? 'Only an icon' : 'No words in it';
          out.push({ at: t.at, say: sign ? `Only a "${sign}". A screen reader cannot say what it does.` : `${what}. A screen reader says "${is === 'a' ? 'link' : 'button'}" and nothing else.`, fix: 'aria-label="…"' });
        }
      }
      return out;
    },
    bad: [
      '<img src="team.jpg">',
      '<img src="team.jpg" alt="team.jpg">',
      "import { X } from 'lucide-react'; export const A = () => <button type=\"button\" onClick={close}><X /></button>;",
      "import { X, Menu } from 'lucide-react'; export const A = ({ on }) => <button type=\"button\" onClick={close}>{on ? <X /> : <Menu />}</button>;",
      '<button type="button">×</button>',
      'export const A = ({ href }) => <a href={href} className="absolute inset-0" />;',
      '<a href="/cart"><svg viewBox="0 0 24 24"><path d="M0 0h24"/></svg></a>',
      { 'components/ui/button.tsx': 'export function Button({ className, ...props }) { return <button className={className} {...props} />; }', 'a.tsx': "import { Button } from '@/components/ui/button'; import { X } from 'lucide-react'; export const A = () => <Button size=\"icon\"><X /></Button>;" },
    ],
    good: [
      '<img src="team.jpg" alt=""> <img src="team.jpg" alt="The five of us in Berlin"> <img src="line.svg" aria-hidden="true">',
      "import { X } from 'lucide-react'; export const A = () => <button type=\"button\" aria-label=\"Close\"><X /></button>;",
      "import { X } from 'lucide-react'; export const A = () => <button type=\"button\"><X /><span className=\"sr-only\">Close</span></button>;",
      "import { X } from 'lucide-react'; export const A = ({ label }) => <button type=\"button\"><X />{label}</button>;",
      "import { X } from 'lucide-react'; export const A = (props) => <button type=\"button\" {...props}><X /></button>;",
      "import { Button } from 'some-kit'; import { X } from 'lucide-react'; export const A = () => <Button><X /></Button>;",
      '<a href="/"><img src="logo.svg" alt="Home"></a> <button type="button"><svg><title>Close</title></svg></button>',
      'export const A = ({ src, text }) => <img src={src} alt={text} />;',
    ],
  },
  {
    id: 'wcag-forms',
    must: true,
    skill: 'ordinary-forms',
    find(doc, project) {
      const out = [], labels = new Set(doc.tags.flatMap((t) => [t.props.for ?? t.props.htmlFor].filter(Boolean).map((p) => p.value)));
      const blind = doc.tags.some((t) => { const p = t.props.for ?? t.props.htmlFor; return p && p.kind === 'code' && certain(doc, p) === undefined; });
      for (const t of doc.tags) {
        const is = really(doc, t, project);
        if (!/^(input|textarea|select)$/.test(is ?? '') || t.spread || NAMED.some((n) => n in t.props) || t.props['aria-hidden'] || t.props.hidden || t.props.disabled) continue;
        if (is === 'input' && !/^(text|email|password|search|tel|url|number|checkbox|radio|range|date|time|file|color|month|week|datetime-local)$/.test(typeOf(doc, t) ?? '')) continue;
        if (!t.parent && /\bcloneElement\b/.test(doc.code)) continue; // gets the rest of its props later
        // An id may be named by a label somewhere else. In a whole page there is no somewhere else.
        const id = t.props.id;
        if (id && (doc.ext !== 'html' || id.kind !== 'string' || labels.has(id.value) || blind)) continue;
        if (up(t, 'label', (p) => /label|field|form(item|control|group)?$|tooltip|control/i.test(p.name)) || (t.parent && !t.parent.is && t.parent.name) || (t.parent?.is && doc.ext !== 'html' && t.parent.children.some((c) => c.kind === 'tag' && !c.is && /label/i.test(c.name)))) continue;
        if (/\bhidden\b|display\s*:\s*['"]?none/.test(doc.text.slice(t.at, t.openEnd))) continue;
        // Opened by a button: field.current?.click().
        const ref = /^\w+$/.exec(t.props.ref?.value ?? '')?.[0];
        if (ref && typeOf(doc, t) === 'file' && new RegExp(`\\b${ref}(\\??\\.(current|value))?[?!]?\\.click\\(`).test(doc.text)) continue;
        // A file field with a class out of a module is mostly hidden behind a button of its own.
        if (typeOf(doc, t) === 'file' && (t.props.className ?? t.props.class)?.kind === 'code' && /\w\.\w|\[/.test((t.props.className ?? t.props.class).value)) continue;
        // All there is of a component. Where it is used, a label may stand around it.
        if (!t.parent) { const own = doc.kind === 'jsx' ? [...doc.code.slice(0, t.at).matchAll(/\b(?:function|const|let)\s+([A-Z]\w*)/g)].at(-1)?.[1] : doc.path.split('/').at(-1).replace(/\.\w+$/, ''); if (own && project.docs.some((d) => /jsx|html/.test(d.kind) && d.text.includes(`<${own}`) && d.tags.some((u) => u.name === own && up(u, 'label', (p) => /label|field/i.test(p.name))))) continue; }
        const hint = t.props.placeholder;
        out.push({ at: t.at, say: hint ? 'Only the placeholder names this field, and it goes with the first letter typed.' : 'A field without a name. A screen reader cannot say what belongs in it.', fix: hint?.kind === 'string' && /^[\p{L} ]{3,30}[.…]*$/u.test(hint.value) ? `aria-label="${hint.value.replace(/[.…]+$/, '')}"` : 'aria-label="…"' });
      }
      return out;
    },
    bad: ['<input type="email" placeholder="Email">', 'export const A = () => <textarea value={v} onChange={set} />;', '<label>Name</label><input type="text" id="name">'],
    good: [
      '<label for="mail">Email</label><input type="email" id="mail" placeholder="name@example.com">',
      '<label>Email <input type="email"></label>',
      '<input type="search" aria-label="Search"> <input type="hidden" name="a"> <input type="submit" value="Send">',
      'export const A = ({ id }) => <input id={id} type="text" />;',
      'export const A = () => <input type="file" style={{ display: "none" }} />;',
      "import styles from './a.module.css'; export const A = () => <input ref={field} type=\"file\" className={styles.field} onChange={add} />;",
      { 'a.vue': '<template><div><button @click="pick?.click()">Add</button><input ref="pick" class="file" type="file"></div></template>' },
      'export const A = () => <p><button onClick={() => pick.current?.click()}>Add</button><input ref={pick} type="file" className="opacity-0" /></p>;',
      'export const A = (props) => <input type="text" {...props} />;',
      'export const A = () => <Field label="Name"><input type="text" /></Field>;',
      { 'Pick.tsx': 'export const Pick = ({ value, set }) => <select value={value} onChange={set}><option>One</option></select>;', 'a.tsx': "import { Pick } from './Pick'; export const A = () => <label>Page <Pick value={v} set={s} /></label>;" },
      'export const A = ({ field = <input type="text" />, id }) => <p>{React.cloneElement(field, { "aria-labelledby": id })}</p>;',
    ],
  },
  {
    id: 'form-controls',
    must: false,
    skill: 'ordinary-forms',
    find(doc, project) {
      const out = [];
      for (const t of doc.tags) {
        const is = really(doc, t, project);
        if (is !== 'input' && is !== 'textarea') continue;
        const paste = event(t, 'paste'), code = paste && paste.kind !== 'true' && doc.text.slice(paste.from, paste.to);
        if (code && (/^\s*return false;?\s*$/.test(code) || /^\s*(?:async\s*)?\(?\s*\w*(?::\s*[\w.<>]+)?\s*\)?\s*=>\s*\{?\s*\w+\.preventDefault\(\);?\s*\}?\s*$/.test(code))) out.push({ at: paste.at, say: 'Paste does nothing here. A password manager and a code from a message need it.', fix: 'Take it out' });
        if (is !== 'input' || t.spread) continue;
        const type = t.props.type ? typeOf(doc, t) : 'text', named = ['name', 'id', 'autoComplete'].map((k) => text(doc, t, k)).filter(Boolean).join(' ');
        const where = `${named} ${doc.path.split('/').at(-1)}`;
        if (type === undefined || attr(t, 'inputMode') || attr(t, 'readOnly')) continue;
        const want = /(^|\s)((user|your|work|contact|login|signup|new)?[-_]?e?-?mail([-_]?address)?)(\s|$)/i.test(named) ? 'email' : /(^|\s)((user|your|work|contact)?[-_]?(phone|mobile|tel|telephone)([-_]?number)?)(\s|$)/i.test(named) ? 'tel' : /(^|\s)(website|url|homepage)(\s|$)/i.test(named) ? 'url' : undefined;
        const search = /search|filter|query/i.test(`${named} ${text(doc, t, 'placeholder') ?? ''} ${t.props.role?.value ?? ''}`);
        if (type === 'text' && want && !search) out.push({ at: t.props.type?.at ?? t.at, say: `A field for ${{ email: 'an email address', tel: 'a phone number', url: 'a web address' }[want]} with the keyboard for plain text.`, fix: `type="${want}"` });
        // A token or a key of another service is no password of a person.
        else if (type === 'password' && !attr(t, 'autoComplete') && !/token|secret|api[-_ ]?key|\bkey\b/i.test([named, ...['name', 'id', 'value', 'v-model', 'placeholder'].map((k) => t.props[k]?.value ?? '')].join(' '))) out.push({ at: t.at, say: 'A password manager cannot tell whether this password is new or known.', fix: `${doc.kind === 'jsx' ? 'autoComplete' : 'autocomplete'}="${/new|confirm|repeat|again|sign-?up|register|create|reset/i.test(where) ? 'new' : 'current'}-password"${/new|confirm|repeat|again|sign-?up|register|create|reset|log-?in|sign-?in|current|old/i.test(where) ? '' : ', or "new-password"'}` });
      }
      return out;
    },
    bad: ['<input name="email" id="email">', 'export const A = () => <input type="text" name="phone" />;', 'export const A = () => <input type="text" name="code" onPaste={(e) => e.preventDefault()} />;', '<input type="password" name="password">'],
    good: [
      '<input name="email" type="email"> <input name="phone" type="tel">',
      '<label for="t">Token</label><input type="password" name="api_token" id="t">',
      'export const A = () => <input type="password" value={form.secretKey} onChange={set} />;',
      '<input name="email" inputmode="email"> <input name="emailSubject"> <input name="email" id="users-search">',
      'export const A = () => <input type="text" name="code" onPaste={(e) => { e.preventDefault(); fill(e.clipboardData); }} />;',
      '<input type="password" name="password" autocomplete="current-password">',
      'export const A = (props) => <input type="password" {...props} />;',
    ],
  },
  {
    id: 'wcag-typography',
    must: true,
    skill: 'ordinary-type',
    find(doc) {
      const out = [], say = 'Keeps people from zooming in. Text has to grow to 200%.', fix = 'width=device-width, initial-scale=1';
      // With two of them the last one counts.
      const t = doc.tags.filter((x) => x.is === 'meta' && x.props.name?.value === 'viewport').at(-1);
      if (t) {
        const v = text(doc, t, 'content');
        if (v && (/user-scalable\s*=\s*(no|0)\b/i.test(v) || +(/maximum-scale\s*=\s*([\d.]+)/i.exec(v)?.[1] ?? 9) < 2)) out.push({ at: t.props.content.at, say, fix });
      }
      const m = doc.kind === 'jsx' && /\bexport\s+const\s+viewport\b[^=]*=\s*\{/.exec(doc.code);
      if (m) { const from = m.index + m[0].length, body = doc.code.slice(from, doc.got.pairs.get(from - 1) ?? from), x = /\buserScalable\s*:\s*false\b|\bmaximumScale\s*:\s*1(\.\d+)?\b/.exec(body); if (x) out.push({ at: from + x.index, say, fix: 'Take it out' }); }
      return out;
    },
    bad: ['<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">', '<meta name="viewport" content="width=device-width, user-scalable=no">', "export const viewport: Viewport = { width: 'device-width', maximumScale: 1 };"],
    good: ['<meta name="viewport" content="width=device-width, initial-scale=1">', '<meta name="viewport" content="width=device-width, maximum-scale=5">',
      '<meta name="viewport" content="width=device-width, maximum-scale=1"> <meta name="viewport" content="width=device-width">', "export const viewport = { width: 'device-width', initialScale: 1 };", '<meta name="theme-color" content="#ffffff">'],
  },
  {
    id: 'overlay-stacking',
    must: false,
    skill: 'ordinary-dialog',
    find(doc) {
      const out = [], say = (n) => `${n} as z-index, and the next one will need ${n + 1}. Three named layers do: page, overlay, notice.`, fix = 'z-index: var(--layer-overlay)', loud = (n) => n === 999 || n >= 9999;
      // A comment beside it that names the layer: somebody keeps a list.
      // Without scripts there is nothing else to lie above.
      const bare = doc.tags.filter((t) => t.is === 'noscript'), alone = (at) => bare.some((t) => t.at < at && t.end > at);
      for (const r of doc.rules) for (const d of final(r)) if (d.prop === 'z-index' && d.sure && loud(+d.value) && !alone(d.at) && !/\/[/*][^\n]*(z-index|layer)[^\n]*\n\s*$/i.test(doc.text.slice(Math.max(0, d.at - 200), d.at))) out.push({ at: d.at, say: say(+d.value), fix });
      for (const s of doc.styles) { const z = s.get('zIndex'); if (loud(z?.value) && !alone(z.at)) out.push({ at: z.at, say: say(z.value), fix: doc.kind === 'jsx' ? 'zIndex: layer.overlay' : fix }); }
      if (doc.app.tailwind) for (const c of doc.classes) if (loud(c.set.zIndex)) out.push({ at: c.at, say: say(c.set.zIndex) });
      return out;
    },
    bad: ['.toast { z-index: 9999; }', "export const A = () => <div style={{ position: 'fixed', zIndex: 10000 }}>Saved</div>;", 'export const A = () => <div className="fixed z-[9999]">Saved</div>;'],
    good: ['.toast { z-index: 30; }', '.menu {\n  /* z-index("menu") */\n  z-index: 100000;\n}', ':root { --layer-notice: 9999; } .toast { z-index: var(--layer-notice); }', "export const A = () => <div style={{ zIndex: 10 }}>Saved</div>;", 'export const A = () => <div className="fixed z-50">Saved</div>;', '<noscript><div style="position: fixed; z-index: 99999">Please turn on JavaScript.</div></noscript>'],
  },
  {
    id: 'link-text',
    must: false,
    skill: 'ordinary-copy',
    find(doc) {
      const out = [], repeats = new Map();
      for (const t of doc.tags) {
        if (!(t.is === 'a' || (t.name === 'Link' && t.from)) || NAMED.some((n) => n in t.props) || t.spread) continue;
        const kids = t.children.filter((c) => !(c.kind === 'tag' && (c.icon || c.is === 'svg')));
        if (kids.length !== 1 || kids[0].kind !== 'text') continue;
        const s = kids[0].value.trim().replace(/[\s.…→>»]+$/, '');
        if (/^(click|tap|press) (here|this)$|^(here|this)$/i.test(s)) out.push({ at: t.at, say: `"${s}" says nothing in a list of links. Name what is behind it.` });
        else if (/^(learn|read|see|find out|show|view) more$|^(more|details)$/i.test(s)) repeats.set(s.toLowerCase(), [...(repeats.get(s.toLowerCase()) ?? []), t]);
      }
      for (const [s, l] of repeats) if (l.length > 1 || l[0].many || (doc.calls ?? []).some((c) => /\.map$/.test(c.name) && c.at < l[0].at && c.end >= l[0].end)) for (const t of l) out.push({ at: t.at, say: `"${s[0].toUpperCase()}${s.slice(1)}" stands here ${l.length > 1 ? `${l.length} times` : 'once in every row'}. In a list of links they are all the same.`, fix: `${s[0].toUpperCase()}${s.slice(1)} about …` });
      return out;
    },
    bad: ['<p>For prices <a href="/prices">click here</a>.</p>', '<a href="/a">Learn more</a> <a href="/b">Learn more</a>', 'export const A = () => all.map((x) => <a key={x.id} href={x.url}>Read more</a>);'],
    good: ['<a href="/prices">See the prices</a>', '<a href="/a">Learn more</a>', '<a href="/a" aria-label="Learn more about exports">Learn more</a> <a href="/b">Learn more</a>', '<button type="button">Here</button>'],
  },
  {
    id: 'error-copy',
    must: false,
    skill: 'ordinary-copy',
    find(doc) {
      const out = [], note = (at, s) => {
        const v = s.trim().replace(/!/g, '.').replace(/\s+/g, ' ');
        if (v.length > 160 || !v) return;
        if (/^((whoops|oops|uh[- ]?oh|yikes|sorry)[,.… ]*)*(something went wrong|an? (unknown |unexpected )?error (has )?occurr?ed|an? (unknown|unexpected) error|(?<=\W)|error)[.!]?$/i.test(v)) out.push({ at, say: `"${v}" leaves people alone. Say what did not work and what to do now.`, fix: 'What failed and what helps: "Unable to save. Check your connection and try again."' });
      };
      for (const t of doc.tags) if (!/^(code|pre|title|script|style)$/.test(t.is ?? '')) {
        const mine = t.children.filter((c) => c.kind === 'text');
        // What stands beside it may already say what to do.
        let head = t;
        while (head.parent && !head.maybe && head.parent.children.filter((c) => c.kind !== 'text' || c.value.trim()).length === 1 && !/^(alert|status)$/.test(head.props.role?.value ?? '')) head = head.parent;
        const beside = (!/^(alert|status)$/.test(head.props.role?.value ?? '') && (head === t || !head.maybe) && head.parent?.children.some((c) => c !== head && c.kind === 'code' && !c.tags.length && /\p{L}/u.test(doc.code.slice(c.from ?? c.at, c.to ?? c.end).replace(/(["'`])[^"'`]*\1/g, '')) || c !== head && c.kind === 'tag' && !c.icon && c.is !== 'svg' && !/^(button|a)$/.test(c.is ?? '') && !/button/i.test(c.name)))
          || /\b(title|heading|headline)\s*[:=]\s*\{?\s*$/i.test(doc.code.slice(Math.max(0, head.at - 60), head.at));
        for (const c of mine) if (!/^error[.!]?$/i.test(c.value.trim()) && !beside && mine.length === t.children.length) note(c.at, c.value);
      }
      for (const c of doc.calls ?? []) if (/(^|\.)(toast(\.error)?|setError|setErrorMessage|alert|notify\.error|message\.error|showError)$/.test(c.name) && c.args[0]) { const v = look(doc, c.args[0]); if (v?.kind === 'string') note(v.from ?? v.at, v.value); }
      return out;
    },
    bad: ['export const A = () => <p role="alert">Oops! Something went wrong.</p>;', "const save = () => { toast.error('Something went wrong'); };", '<p>An error occurred.</p>',
      'export const A = ({ failed, rows }) => <table>{failed ? <tr><td>Something went wrong.</td></tr> : <tr><td>{rows}</td></tr>}<tr><td>End</td></tr></table>;'],
    good: ['export const A = () => <p role="alert">Unable to save. Check your connection and try again.</p>;',
      '<p>Oops! Your session has ended. Log in again.</p>', "const save = () => { toast.success('Saved'); };", "const go = () => { throw new Error('Something went wrong'); };", '<p>Something went wrong while saving. Try again.</p>',
      'export const A = () => <Alert><AlertTitle>Something went wrong</AlertTitle><AlertDescription>The search did not finish. Try again.</AlertDescription></Alert>;',
      'export const A = ({ help }) => <div><strong>Something went wrong.</strong>{" "}{help}</div>;',
      'export const A = () => <div><h2><Trans>Something went wrong</Trans></h2><p><Trans>We could not verify your email. Ask for a new link.</Trans></p></div>;'],
  },
  {
    id: 'no-string-concatenation',
    must: false,
    skill: 'ordinary-copy',
    find(doc) {
      const out = [];
      const foreign = Object.keys(doc.app.deps).some((d) => /^(i18next|react-i18next|next-intl|react-intl|@lingui\/|vue-i18n|svelte-i18n|@formatjs\/|next-i18next|typesafe-i18n)/.test(d));
      for (const t of doc.tags) {
        if (/^(code|pre|script|style)$/.test(t.is ?? '')) continue;
        if (doc.kind === 'jsx') for (const x of [...t.children.filter((c) => c.kind === 'code' && !c.tags.length), ...['title', 'alt', 'aria-label', 'placeholder'].map((k) => t.props[k]).filter((p) => p?.kind === 'code')]) if (pieced(doc, x)) out.push({ at: x.at, say: 'Words put together with +. Other languages need another order.', fix: 'One sentence with a gap in it: `You have ${n} new messages`' });
        for (const [i, c] of t.children.entries()) {
          if (c.kind === 'text') { const m = /\b\p{L}{2,}\((s|es|n|en)\)(?!\w)/u.exec(c.value); if (m && !/\(\)/.test(c.value) && c.value.trim().length < 120 && !/licen[cs]e|legal|terms|privacy/i.test(doc.path)) {
            // "Add any file(s)" has no number. There the plural says it for one as well.
            const many = t.children.some((x) => x.kind === 'code') || /[{\d]/.test(c.value), rest = m[0].replace(/\((\w+)\)$/, '$1');
            out.push({ at: c.at, say: `"${m[0]}" makes people do the grammar. ${many ? 'Write one form for 1 and one for the rest' : `"${rest}" is enough`}.`, fix: many ? "new Intl.PluralRules('en').select(count)" : rest });
          } }
          if (foreign && c.kind === 'code' && doc.kind === 'jsx' && t.children[i - 1]?.kind === 'text' && /\p{L}$/u.test(t.children[i - 1].value) && /["'](s|es)["']/.test(doc.text.slice(c.from, c.to)) && /[?&]/.test(doc.code.slice(c.from, c.to))) out.push({ at: c.at, say: 'Builds the plural by hand. In most languages it is more than an s.', fix: 'The plural form of your translations' });
        }
      }
      return out;
    },
    bad: [
      'export const A = ({ n }) => <p>{n} item(s) selected</p>;',
      '<p>Drop any file(s) or a folder here.</p>',
      "export const A = ({ n }) => <p>{'You have ' + n + ' new messages'}</p>;",
      "export const A = ({ name }) => <img src={a} alt={'Picture of ' + name} />;",
      { 'package.json': '{"dependencies":{"react":"19.0.0","next-intl":"4.0.0"}}', 'a.tsx': "export const A = ({ n }) => <p>{n} message{n === 1 ? '' : 's'}</p>;" },
    ],
    good: ["export const A = ({ n }) => <p>{n} message{n === 1 ? '' : 's'}</p>;", 'export const A = () => <code>row(s)</code>;', 'export const A = ({ n }) => <p>{n} selected</p>;', 'export const A = () => <p>Call it (s) or not</p>;',
      '<p>Each contributor represents that the contributor believes its contributions are its original creation(s) or it has the rights to grant them under this licence.</p>', { 'legal/licenses.html': '<p>any patent claim(s)</p>' },
      "export const A = ({ n, w }) => <p style={{ width: w + 'px' }} className={'a ' + b}>{t('total') + ': ' + n}</p>;", "export const A = ({ n }) => <p>{'@' + n}{'Total: ' + n}{n + 1}</p>;", "export const A = ({ n }) => <p>{n > 1 ? n + '' : 'One'}</p>;"],
  },
  {
    id: 'mixed-icon-sets',
    must: false,
    skill: 'ordinary-polish',
    whole(project) {
      const out = [], set = (from) => /^(lucide|@heroicons|@tabler\/icons|react-feather|feather-icons|@phosphor-icons|phosphor-react|@radix-ui\/react-icons|@hugeicons|@remixicon|iconoir|@mui\/icons-material|@ant-design\/icons|@fluentui\/react-icons|@carbon\/icons|@primer\/octicons|ionicons|@fortawesome)/.exec(from)?.[1];
      for (const app of project.apps) {
        const sets = new Map();
        for (const d of project.docs) if (d.app.dir === app.dir && d.kind !== 'css' && /lucide|heroicons|tabler|feather|phosphor|react-icons|hugeicons|remixicon|iconoir|octicons|ionicons|fortawesome|icons/.test(d.text)) for (const i of Object.values(d.imports)) { const s = !i.type && set(i.from); if (s) { const e = sets.get(s) ?? { n: 0, doc: d, at: i.at, from: i.from }; e.n++; sets.set(s, e); } }
        // Somebody who has four of them lets people choose.
        if (sets.size < 2 || new Set(Object.keys(app.deps).map(set).filter(Boolean)).size > 3 || sets.size > 3) continue;
        const all = [...sets.values()].sort((a, b) => b.n - a.n), few = all.at(-1);
        out.push({ doc: few.doc, at: few.at, say: `Icons from ${sets.size} sets: ${all.map((e) => `${e.n} from ${e.from.split('/').slice(0, e.from[0] === '@' ? 2 : 1).join('/')}`).join(', ')}. Each draws its lines another way.` });
      }
      return out;
    },
    bad: [
      { 'a.tsx': "import { X, Menu } from 'lucide-react'; export const A = () => <p><X /><Menu /></p>;", 'b.tsx': "import { CheckIcon } from '@heroicons/react/24/outline'; export const B = () => <CheckIcon />;" },
      "import { X, Menu } from 'lucide-react'; import { IconCheck } from '@tabler/icons-react'; export const A = () => <p><X /><Menu /><IconCheck /></p>;",
    ],
    good: ["import { X, Menu } from 'lucide-react'; export const A = () => <p><X /><Menu /></p>;", "import { X } from 'lucide-react'; import { siGithub } from 'simple-icons'; export const A = () => <X />;", "import { X } from 'lucide-react'; import { Logo } from './icons'; export const A = () => <p><X /><Logo /></p>;", "import { X } from 'lucide-react'; import type { Icon } from '@tabler/icons-react'; export const A = () => <X />;"],
  },
  {
    id: 'wcag-navigation',
    must: false,
    skill: 'ordinary-a11y',
    find(doc) {
      const out = [], stock = /^(react app|vite app|vite \+ (react|vue|svelte|preact|solid)( \+ ts)?|create next app|next\.?js app|document|untitled|new tab|svelte app|astro|title|home page|welcome to nuxt!?)$/i;
      const say = (v) => `Every tab and every bookmark says "${v}". Say the page and the product.`;
      for (const t of doc.tags) if (t.is === 'title' && !up(t, 'svg')) { const c = t.children.find((x) => x.kind === 'text'), v = c?.value.trim(); if (v && t.children.length === 1 && stock.test(v)) out.push({ at: t.at, say: say(v), fix: '<title>Invoices, Acme</title>' }); }
      const m = doc.kind === 'jsx' && /\bexport\s+const\s+metadata\b[^=]*=\s*\{/.exec(doc.code), x = m && /\btitle\s*:\s*(["'])/.exec(doc.code.slice(m.index));
      if (x) { const at = m.index + x.index, q = at + x[0].length, v = doc.text.slice(q, doc.text.indexOf(x[1], q)); if (stock.test(v)) out.push({ at, say: say(v), fix: "title: 'Invoices, Acme'" }); }
      return out;
    },
    bad: ['<title>Vite + React</title>', "export const metadata = { title: 'Create Next App', description: 'x' };"],
    good: ['<title>Invoices, Acme</title>', '<svg><title>Document</title></svg>', "export const metadata = { title: 'Invoices, Acme' };", '<title>{{ page }}</title>'],
  },
];
