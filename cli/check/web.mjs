// Rules for the web: React, HTML, Vue, Svelte and CSS. What a Doc offers stands at the top of read.mjs.
import { ms, split } from './tools.mjs';

// What jumps from one value to the next anyway, so naming it changes nothing.
const JUMPS = /^(cursor|pointerEvents|zIndex|display|position|textDecorationLine|transition\w*|animation\w*|content|userSelect|overflow\w*)$/;
/** The name in CSS of what a class sets. A ring is a shadow there. */
const css = (key) => (/^ring|^boxShadow/.test(key) ? 'box-shadow' : /^(scale|translate)[XYZ]?$/.test(key) ? key.replace(/[XYZ]$/, '') : key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`).replace(/-(horizontal|vertical)$/, ''));
/** The class that names what the variants beside it change. undefined when that is not plain to see. */
function named(cls) {
  const with_ = cls.list.filter((c) => c.variants.length && !c.variants.some((v) => /^(sm|md|lg|xl|2xl|dark|before|after|\*+|\[.*)$/.test(v)));
  if (!with_.length || with_.some((c) => !c.known || !Object.keys(c.set).length)) return undefined;
  const all = [...new Set(with_.flatMap((c) => Object.keys(c.set)).filter((k) => !JUMPS.test(k)).map(css))];
  if (!all.length || all.length > 3) return undefined; // more than three is a list nobody wants to read
  if (all.every((p) => /color$|^(fill|stroke)$/.test(p))) return 'transition-colors';
  if (all.every((p) => /^(scale|translate)$/.test(p))) return 'transition-transform';
  return all.length > 1 ? `transition-[${all.join(',')}]` : all[0] === 'opacity' ? 'transition-opacity' : `transition-[${all[0]}]`;
}
/** One part of `transition: …` that watches everything: it says all, or no property at all. */
function everything(part) {
  const words = split(part, ' ').filter((w) => ms(w) === undefined && !/^(ease(-in|-out|-in-out)?|linear|step-start|step-end|allow-discrete|normal)$|\(/.test(w));
  const time = split(part, ' ').map((w) => ms(w)).find((t) => t !== undefined);
  return time > 0 && (words.length === 0 || (words.length === 1 && words[0] === 'all'));
}
const ALL = 'All properties. Name the ones that change.';

export default [
  {
    id: 'transition-specificity',
    must: false,
    skill: 'ordinary-motion',
    find(doc) {
      const out = [];
      if (doc.app.tailwind) for (const c of doc.classes) if (c.name === 'transition-all') out.push({ at: c.at, say: ALL, fix: named(c) });
      for (const r of doc.rules) {
        if (r.inside.some((i) => /prefers-reduced-motion\s*:\s*reduce/.test(i))) continue;
        for (const d of r.decls) if (d.sure && ((d.prop === 'transition' && split(d.value).some(everything)) || (d.prop === 'transition-property' && d.value === 'all'))) out.push({ at: d.at, say: ALL });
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
      "const a = cva('transition-all duration-200', { variants: { tone: { calm: 'text-sm' } } });",
      '.button { transition: all 150ms ease-out; }',
      '.button { transition: 0.2s; }',
      '<style>.a { transition: opacity 1s, all .2s linear }</style><p class="a">Hello</p>',
      "export const A = () => <a href=\"/\" style={{ transition: 'all .2s' }}>Home</a>;",
    ],
    good: [
      'export const A = () => <button className="px-3 transition-colors hover:bg-zinc-100">Save</button>;',
      'export const A = () => <button className="transition-[scale,opacity]" title="transition-all">Save</button>;',
      '.button { transition-property: scale, background-color; transition-duration: 150ms; }',
      '.button { transition: opacity 150ms cubic-bezier(0, 0, 0.2, 1), scale .2s; /* transition: all 1s */ }',
      '.button { transition: none; } .b { transition: var(--t); } .c { transition: all 0s; }',
      '@media (prefers-reduced-motion: reduce) { * { transition: all 0.01ms; } }',
      'const text = "transition-all"; export const A = () => <p>transition-all</p>;',
      { 'package.json': '{"dependencies":{"react":"19.0.0"}}', 'a.tsx': 'export const A = () => <p className="transition-all">Not a Tailwind project</p>;' },
    ],
  },
];
