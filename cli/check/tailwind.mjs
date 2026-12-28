// The Tailwind classes the rules need, as the same names a style in React has: 'h-6' → { height: 24 }.
// null as a value: the class sets it, but not to something that can be seen here (a colour of the project, var(), calc()).
// Where version 3 and 4 differ and nobody knows which one it is, that is null as well.
import { colour, hex, ms, px, round } from './tools.mjs';

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const three = {
  slate: 'f8fafc f1f5f9 e2e8f0 cbd5e1 94a3b8 64748b 475569 334155 1e293b 0f172a 020617',
  gray: 'f9fafb f3f4f6 e5e7eb d1d5db 9ca3af 6b7280 4b5563 374151 1f2937 111827 030712',
  zinc: 'fafafa f4f4f5 e4e4e7 d4d4d8 a1a1aa 71717a 52525b 3f3f46 27272a 18181b 09090b',
  neutral: 'fafafa f5f5f5 e5e5e5 d4d4d4 a3a3a3 737373 525252 404040 262626 171717 0a0a0a',
  stone: 'fafaf9 f5f5f4 e7e5e4 d6d3d1 a8a29e 78716c 57534e 44403c 292524 1c1917 0c0a09',
  red: 'fef2f2 fee2e2 fecaca fca5a5 f87171 ef4444 dc2626 b91c1c 991b1b 7f1d1d 450a0a',
  orange: 'fff7ed ffedd5 fed7aa fdba74 fb923c f97316 ea580c c2410c 9a3412 7c2d12 431407',
  amber: 'fffbeb fef3c7 fde68a fcd34d fbbf24 f59e0b d97706 b45309 92400e 78350f 451a03',
  yellow: 'fefce8 fef9c3 fef08a fde047 facc15 eab308 ca8a04 a16207 854d0e 713f12 422006',
  lime: 'f7fee7 ecfccb d9f99d bef264 a3e635 84cc16 65a30d 4d7c0f 3f6212 365314 1a2e05',
  green: 'f0fdf4 dcfce7 bbf7d0 86efac 4ade80 22c55e 16a34a 15803d 166534 14532d 052e16',
  emerald: 'ecfdf5 d1fae5 a7f3d0 6ee7b7 34d399 10b981 059669 047857 065f46 064e3b 022c22',
  teal: 'f0fdfa ccfbf1 99f6e4 5eead4 2dd4bf 14b8a6 0d9488 0f766e 115e59 134e4a 042f2e',
  cyan: 'ecfeff cffafe a5f3fc 67e8f9 22d3ee 06b6d4 0891b2 0e7490 155e75 164e63 083344',
  sky: 'f0f9ff e0f2fe bae6fd 7dd3fc 38bdf8 0ea5e9 0284c7 0369a1 075985 0c4a6e 082f49',
  blue: 'eff6ff dbeafe bfdbfe 93c5fd 60a5fa 3b82f6 2563eb 1d4ed8 1e40af 1e3a8a 172554',
  indigo: 'eef2ff e0e7ff c7d2fe a5b4fc 818cf8 6366f1 4f46e5 4338ca 3730a3 312e81 1e1b4b',
  violet: 'f5f3ff ede9fe ddd6fe c4b5fd a78bfa 8b5cf6 7c3aed 6d28d9 5b21b6 4c1d95 2e1065',
  purple: 'faf5ff f3e8ff e9d5ff d8b4fe c084fc a855f7 9333ea 7e22ce 6b21a8 581c87 3b0764',
  fuchsia: 'fdf4ff fae8ff f5d0fe f0abfc e879f9 d946ef c026d3 a21caf 86198f 701a75 4a044e',
  pink: 'fdf2f8 fce7f3 fbcfe8 f9a8d4 f472b6 ec4899 db2777 be185d 9d174d 831843 500724',
  rose: 'fff1f2 ffe4e6 fecdd3 fda4af fb7185 f43f5e e11d48 be123c 9f1239 881337 4c0519',
};
const four = {
  red: 'fef2f2 ffe2e2 ffc9c9 ffa2a2 ff6467 fb2c36 e7000b c10007 9f0712 82181a 460809',
  orange: 'fff7ed ffedd4 ffd6a7 ffb86a ff8904 ff6900 f54900 ca3500 9f2d00 7e2a0c 441306',
  amber: 'fffbeb fef3c6 fee685 ffd230 ffb900 fe9a00 e17100 bb4d00 973c00 7b3306 461901',
  yellow: 'fefce8 fef9c2 fff085 ffdf20 fdc700 f0b100 d08700 a65f00 894b00 733e0a 432004',
  lime: 'f7fee7 ecfcca d8f999 bbf451 9ae600 7ccf00 5ea500 497d00 3c6300 35530e 192e03',
  green: 'f0fdf4 dcfce7 b9f8cf 7bf1a8 05df72 00c950 00a63e 008236 016630 0d542b 032e15',
  emerald: 'ecfdf5 d0fae5 a4f4cf 5ee9b5 00d492 00bc7d 009966 007a55 006045 004f3b 002c22',
  teal: 'f0fdfa cbfbf1 96f7e4 46ecd5 00d5be 00bba7 009689 00786f 005f5a 0b4f4a 022f2e',
  cyan: 'ecfeff cefafe a2f4fd 53eafd 00d3f2 00b8db 0092b8 007595 005f78 104e64 053345',
  sky: 'f0f9ff dff2fe b8e6fe 74d4ff 00bcff 00a6f4 0084d1 0069a8 00598a 024a70 052f4a',
  blue: 'eff6ff dbeafe bedbff 8ec5ff 51a2ff 2b7fff 155dfc 1447e6 193cb8 1c398e 162456',
  indigo: 'eef2ff e0e7ff c6d2ff a3b3ff 7c86ff 615fff 4f39f6 432dd7 372aac 312c85 1e1a4d',
  violet: 'f5f3ff ede9fe ddd6ff c4b4ff a684ff 8e51ff 7f22fe 7008e7 5d0ec0 4d179a 2f0d68',
  purple: 'faf5ff f3e8ff e9d4ff dab2ff c27aff ad46ff 9810fa 8200db 6e11b0 59168b 3c0366',
  fuchsia: 'fdf4ff fae8ff f6cfff f4a8ff ed6aff e12afb c800de a800b7 8a0194 721378 4b004f',
  pink: 'fdf2f8 fce7f3 fccee8 fda5d5 fb64b6 f6339a e60076 c6005c a3004c 861043 510424',
  rose: 'fff1f2 ffe4e6 ffccd3 ffa1ad ff637e ff2056 ec003f c70036 a50036 8b0836 4d0218',
  slate: 'f8fafc f1f5f9 e2e8f0 cad5e2 90a1b9 62748e 45556c 314158 1d293d 0f172b 020618',
  gray: 'f9fafb f3f4f6 e5e7eb d1d5dc 99a1af 6a7282 4a5565 364153 1e2939 101828 030712',
  zinc: 'fafafa f4f4f5 e4e4e7 d4d4d8 9f9fa9 71717b 52525c 3f3f46 27272a 18181b 09090b',
  neutral: 'fafafa f5f5f5 e5e5e5 d4d4d4 a1a1a1 737373 525252 404040 262626 171717 0a0a0a',
  stone: 'fafaf9 f5f5f4 e7e5e4 d6d3d1 a6a09b 79716b 57534d 44403b 292524 1c1917 0c0a09',
  mauve: 'fafafa f3f1f3 e7e4e7 d7d0d7 a89ea9 79697b 594c5b 463947 2a212c 1d161e 0c090c',
  olive: 'fbfbf9 f4f4f0 e8e8e3 d8d8d0 abab9c 7c7c67 5b5b4b 474739 2b2b22 1d1d16 0c0c09',
  mist: 'f9fbfb f1f3f3 e3e7e8 d0d6d8 9ca8ab 67787c 4b585b 394447 22292b 161b1d 090b0c',
  taupe: 'fbfaf9 f3f1f1 e8e4e3 d8d2d0 aba09c 7c6d67 5b4f4b 473c39 2b2422 1d1816 0c0a09',
};
const read = (all) => Object.fromEntries(Object.entries(all).flatMap(([n, l]) => l.split(' ').map((h, i) => [`${n}-${SHADES[i]}`, `#${h}`])));
const PALETTE = { 3: read(three), 4: read(four) };
const TEXT = { xs: [12, 16], sm: [14, 20], base: [16, 24], lg: [18, 28], xl: [20, 28], '2xl': [24, 32], '3xl': [30, 36], '4xl': [36, 40], '5xl': [48, 1], '6xl': [60, 1], '7xl': [72, 1], '8xl': [96, 1], '9xl': [128, 1] };
const LEADING = { none: 1, tight: 1.25, snug: 1.375, normal: 1.5, relaxed: 1.625, loose: 2 };
const TRACKING = { tighter: '-0.05em', tight: '-0.025em', normal: '0em', wide: '0.025em', wider: '0.05em', widest: '0.1em' };
const WEIGHT = { thin: 100, extralight: 200, light: 300, normal: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800, black: 900 };
const ROUND = { 3: { none: 0, sm: 2, '': 4, md: 6, lg: 8, xl: 12, '2xl': 16, '3xl': 24, full: 9999 }, 4: { none: 0, xs: 2, sm: 4, '': 4, md: 6, lg: 8, xl: 12, '2xl': 16, '3xl': 24, '4xl': 32, full: 9999 } };
const WIDE = { '3xs': 256, '2xs': 288, xs: 320, sm: 384, md: 448, lg: 512, xl: 576, '2xl': 672, '3xl': 768, '4xl': 896, '5xl': 1024, '6xl': 1152, '7xl': 1280 };
const STEPS = new Set([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72, 80, 96]);
const TIMES = new Set([0, 75, 100, 150, 200, 300, 500, 700, 1000]);
const EASE = { linear: 'linear', in: 'cubic-bezier(0.4, 0, 1, 1)', out: 'cubic-bezier(0, 0, 0.2, 1)', 'in-out': 'cubic-bezier(0.4, 0, 0.2, 1)' };
const MOVES = { '': 'some', all: 'all', none: 'none', colors: 'colors', opacity: 'opacity', shadow: 'box-shadow', transform: 'transform' };
// The names in a style for what stands in front of the size. The first number says which wins: p-2 gives way to px-4, px-4 to pl-1.
const ROOM = {
  size: [0, 'width', 'height'], w: [1, 'width'], h: [1, 'height'], 'min-w': [1, 'minWidth'], 'min-h': [1, 'minHeight'], 'max-w': [1, 'maxWidth'], 'max-h': [1, 'maxHeight'], basis: [1, 'flexBasis'],
  p: [0, 'padding'], px: [1, 'paddingHorizontal'], py: [1, 'paddingVertical'], pt: [2, 'paddingTop'], pr: [2, 'paddingRight'], pb: [2, 'paddingBottom'], pl: [2, 'paddingLeft'], ps: [2, 'paddingStart'], pe: [2, 'paddingEnd'],
  m: [0, 'margin'], mx: [1, 'marginHorizontal'], my: [1, 'marginVertical'], mt: [2, 'marginTop'], mr: [2, 'marginRight'], mb: [2, 'marginBottom'], ml: [2, 'marginLeft'], ms: [2, 'marginStart'], me: [2, 'marginEnd'],
  gap: [0, 'gap'], 'gap-x': [1, 'columnGap'], 'gap-y': [1, 'rowGap'],
  inset: [0, 'inset'], 'inset-x': [1, 'left', 'right'], 'inset-y': [1, 'top', 'bottom'], top: [2, 'top'], right: [2, 'right'], bottom: [2, 'bottom'], left: [2, 'left'], start: [2, 'start'], end: [2, 'end'],
  indent: [0, 'textIndent'], 'translate-x': [1, 'translateX'], 'translate-y': [1, 'translateY'], translate: [0, 'translateX', 'translateY'],
  'space-x': [1, 'spaceX'], 'space-y': [1, 'spaceY'], 'scroll-m': [0, 'scrollMargin'], 'scroll-mt': [1, 'scrollMarginTop'], 'underline-offset': [0, 'textUnderlineOffset'], 'outline-offset': [0, 'outlineOffset'],
};
const CORNERS = { '': [0, 'borderRadius'], t: [1, 'borderTopLeftRadius', 'borderTopRightRadius'], b: [1, 'borderBottomLeftRadius', 'borderBottomRightRadius'], l: [1, 'borderTopLeftRadius', 'borderBottomLeftRadius'], r: [1, 'borderTopRightRadius', 'borderBottomRightRadius'], tl: [2, 'borderTopLeftRadius'], tr: [2, 'borderTopRightRadius'], bl: [2, 'borderBottomLeftRadius'], br: [2, 'borderBottomRightRadius'], s: [1, 'borderStartRadius'], e: [1, 'borderEndRadius'], ss: [2, 'borderStartStartRadius'], se: [2, 'borderStartEndRadius'], es: [2, 'borderEndStartRadius'], ee: [2, 'borderEndEndRadius'] };
const SIDES = { '': [''], x: ['Left', 'Right'], y: ['Top', 'Bottom'], t: ['Top'], r: ['Right'], b: ['Bottom'], l: ['Left'], s: ['Start'], e: ['End'] };
const PAINT = { bg: 'backgroundColor', border: 'borderColor', fill: 'fill', stroke: 'stroke', ring: 'ringColor', outline: 'outlineColor', decoration: 'textDecorationColor', caret: 'caretColor', accent: 'accentColor', placeholder: 'placeholderColor', divide: 'divideColor', shadow: 'shadowColor' };
const ONE = {
  block: { display: 'block' }, inline: { display: 'inline' }, 'inline-block': { display: 'inline-block' }, flex: { display: 'flex' }, 'inline-flex': { display: 'inline-flex' }, grid: { display: 'grid' }, 'inline-grid': { display: 'inline-grid' }, contents: { display: 'contents' }, hidden: { display: 'none' }, table: { display: 'table' }, 'flow-root': { display: 'flow-root' },
  static: { position: 'static' }, relative: { position: 'relative' }, absolute: { position: 'absolute' }, fixed: { position: 'fixed' }, sticky: { position: 'sticky' },
  visible: { visibility: 'visible' }, invisible: { visibility: 'hidden' }, collapse: { visibility: 'collapse' },
  uppercase: { textTransform: 'uppercase' }, lowercase: { textTransform: 'lowercase' }, capitalize: { textTransform: 'capitalize' }, 'normal-case': { textTransform: 'none' },
  italic: { fontStyle: 'italic' }, 'not-italic': { fontStyle: 'normal' }, underline: { textDecorationLine: 'underline' }, overline: { textDecorationLine: 'overline' }, 'line-through': { textDecorationLine: 'line-through' }, 'no-underline': { textDecorationLine: 'none' },
  truncate: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, 'tabular-nums': { fontVariantNumeric: 'tabular-nums' }, 'normal-nums': { fontVariantNumeric: 'normal' }, antialiased: { fontSmoothing: 'antialiased' }, 'subpixel-antialiased': { fontSmoothing: 'auto' },
  'flex-row': { flexDirection: 'row' }, 'flex-col': { flexDirection: 'column' }, 'flex-row-reverse': { flexDirection: 'row-reverse' }, 'flex-col-reverse': { flexDirection: 'column-reverse' }, 'flex-wrap': { flexWrap: 'wrap' }, 'flex-nowrap': { flexWrap: 'nowrap' }, 'flex-1': { flex: 1 }, 'flex-auto': { flex: 'auto' }, 'flex-initial': { flex: 'initial' }, 'flex-none': { flex: 'none' },
  grow: { flexGrow: 1 }, 'grow-0': { flexGrow: 0 }, 'flex-grow': { flexGrow: 1 }, 'flex-grow-0': { flexGrow: 0 }, shrink: { flexShrink: 1 }, 'shrink-0': { flexShrink: 0 }, 'flex-shrink': { flexShrink: 1 }, 'flex-shrink-0': { flexShrink: 0 },
  // `outline-none` hides the ring in both versions, in 3 with a line nobody sees.
  'outline-none': { outlineStyle: 'none' }, 'outline-hidden': { outlineStyle: 'none' }, outline: { outlineStyle: 'solid' },
};
// Whose first word is one of these is a Tailwind class, even when no rule asks what it does.
const REST = new Set(('align animate appearance aspect auto-cols auto-rows backdrop backface bg blend blur border bottom box break brightness clear col color-scheme columns container content contrast cursor decoration delay diagonal divide drop-shadow duration ease end field-sizing fill filter '
  + 'flex float font forced-color-adjust from grayscale grid group hue-rotate hyphens inset inset-ring inset-shadow invert isolate isolation items justify justify-items justify-self leading left line-clamp lining-nums list mask max min mix-blend not-sr-only object oldstyle-nums opacity order ordinal origin outline overflow overscroll peer perspective perspective-origin '
  + 'place place-content place-items place-self pointer-events proportional-nums resize right ring rotate rounded row saturate scale scheme scroll select self sepia shadow size skew slashed-zero snap space sr-only stacked-fractions start stroke text text-shadow to top touch tracking transform transform-gpu transform-none transition translate typography prose underline via wrap whitespace will-change z zoom fade-in fade-out zoom-in zoom-out slide-in-from slide-out-to spin-in spin-out').split(' '));
const STATE = /^(?:\*{1,2}|\[.*\]|@.+|(?:group|peer|has|not|in|data|aria|supports|nth|nth-last|nth-of-type|min|max)(?:[-/[].*)?|(?:any-)?pointer-(?:fine|coarse|none)|hover|focus|focus-visible|focus-within|active|visited|target|disabled|enabled|checked|indeterminate|default|required|optional|valid|invalid|user-valid|user-invalid|in-range|out-of-range|placeholder-shown|autofill|read-only|empty|first|last|only|odd|even|first-of-type|last-of-type|only-of-type|open|inert|details-content|before|after|placeholder|file|marker|selection|first-line|first-letter|backdrop|sm|md|lg|xl|2xl|dark|light|motion-safe|motion-reduce|contrast-more|contrast-less|forced-colors|inverted-colors|portrait|landscape|print|ltr|rtl|starting|noscript|ios|android|native|web|windows|macos)$/;

/** Cuts 'hover:[&_a]:h-6' at its colons. */
function cut(raw) {
  const out = [];
  let deep = 0, from = 0;
  for (let i = 0; i < raw.length; i++) { const c = raw[i]; if (c === '[' || c === '(') deep++; else if (c === ']' || c === ')') deep--; else if (c === ':' && !deep) { out.push(raw.slice(from, i)); from = i + 1; } }
  return [...out, raw.slice(from)];
}
/**
 * One class. { raw, name, at, variants, important, set, rank, known }
 *   name      without variants and without `!`: 'h-6'
 *   variants  what stands in front: ['hover', 'md']
 *   set       what it does: { height: 24 }
 *   known     false when it is no Tailwind class we know. Then anything can be behind it
 * `app`: { tailwind, rem, theme } from `project`.
 */
export function tw(raw, at, app = {}) {
  const variants = cut(raw);
  let name = variants.pop(), important = false;
  if (name[0] === '!') { name = name.slice(1); important = true; } else if (name.at(-1) === '!') { name = name.slice(0, -1); important = true; }
  const u = app.tailwind && variants.every((v) => STATE.test(v)) ? utility(name, app) : undefined;
  return { raw, name, at, variants, important, set: u?.set ?? {}, rank: u?.rank ?? 0, known: !!u };
}
/** What stands in [ ] or ( ), and the opacity after a slash. */
function arbitrary(v) {
  const m = /^\[(?:([a-z-]+):)?(.*)\]$/s.exec(v);
  if (m) return { hint: m[1], value: m[2].replace(/(?<!\\)_/g, ' ').replace(/\\_/g, '_') };
  return /^\(.*\)$/.test(v) ? { hint: /^\(([a-z-]+):/.exec(v)?.[1], value: 'var()' } : undefined;
}
const certain = (v) => (/\bvar\(|\bcalc\(|\btheme\(|--/.test(v) ? null : v);

function utility(name, app) {
  const v4 = app.tailwind === 4, v3 = app.tailwind === 3, rem = app.rem === undefined ? 16 : app.rem;
  /** Whether the project has its own value for one of the names Tailwind has. */
  const own = (family, key) => !!app.theme?.(family, key);
  const scaled = (n) => (rem ? round((n * rem) / 16) : null);
  const some = (set, rank = 0) => ({ set, rank });
  const all = (keys, value) => Object.fromEntries(keys.map((k) => [k, value]));
  if (Object.hasOwn(ONE, name)) return some(ONE[name]);
  if (/^\[[\w-]+:.+\]$/.test(name)) { const [, k, v] = /^\[([\w-]+):(.+)\]$/.exec(name); return k.startsWith('--') ? some({}) : some({ [k.replace(/-(\w)/g, (_, c) => c.toUpperCase())]: certain(v.replace(/_/g, ' ')) }, 3); }

  const minus = name[0] === '-', plus = minus ? name.slice(1) : name;
  /** The room behind h-, p-, gap- and their like. undefined: there is no such class. */
  const room = (v, kind) => {
    const a = arbitrary(v);
    if (a) { const n = px(a.value, { rem: rem || NaN }); return n ?? (/rem|em$/.test(a.value) ? null : certain(a.value)); }
    if (v === 'px') return 1;
    if (v === 'auto' || v === 'none') return v;
    if (v === 'full') return '100%';
    if (/^(min|max|fit)$/.test(v)) return `${v}-content`;
    if (v === 'screen') return kind.includes('h') ? '100vh' : '100vw';
    if (/^[dsl]v[hw]$/.test(v)) return `100${v}`;
    if (/^\d+\/\d+$/.test(v)) { const [x, y] = v.split('/'); return `${round((x / y) * 100)}%`; }
    if (/^\d+(\.\d+)?$/.test(v)) {
      const n = +v;
      if (kind === 'underline-offset' || kind === 'outline-offset') return n;
      if (own('spacing', v)) return null;
      if (STEPS.has(n)) return own('spacing', '') ? null : scaled(n * 4);
      return v4 && n * 4 === Math.round(n * 4) ? (own('spacing', '') ? null : scaled(n * 4)) : v3 ? undefined : null;
    }
    if (/w$|^size$|^basis$/.test(kind)) { if (v === 'prose') return '65ch'; if (v in WIDE && (kind === 'max-w' || v4)) return own('container', v) || own('maxWidth', v) ? null : scaled(WIDE[v]); }
    if (own('spacing', v) || own('width', v) || own('container', v) || own('maxWidth', v)) return null;
    return undefined;
  };
  const paint = (v) => {
    const m = /^(.+?)(?:\/(\d+(?:\.\d+)?|\[[^\]]*\]|\([^)]*\)))?$/.exec(v), a = m && arbitrary(m[1]);
    if (!m) return undefined;
    let c;
    if (a) { if (a.hint && a.hint !== 'color') return undefined; if (!certain(a.value)) return a.hint === 'color' || /^var/.test(a.value) ? null : undefined; c = a.value; if (!colour(c)) return undefined; } else if (/^(black|white|transparent)$/.test(m[1])) c = own('color', m[1]) ? null : m[1];
    else if (/^(current|inherit)$/.test(m[1])) return m[2] ? null : m[1] === 'current' ? 'currentColor' : 'inherit';
    else if (/^[a-z]+-(50|[1-9]00|950)$/.test(m[1])) {
      const x = PALETTE[3][m[1]], y = PALETTE[4][m[1]];
      c = own('color', m[1]) || own('color', m[1].replace(/-\d+$/, '')) ? null : v4 ? y : v3 ? x : x === y ? x : null;
      if (c === undefined) return undefined;
    } else return undefined;
    if (!c || !m[2]) return c;
    const f = +m[2].replace(/[[\]%]/g, ''), solid = colour(c);
    return Number.isNaN(f) ? null : hex({ ...solid, a: solid.a * (f > 1 || !m[2].startsWith('[') ? f / 100 : f) });
  };

  for (let cutAt = plus.length; cutAt > 0; cutAt = plus.lastIndexOf('-', cutAt - 1)) {
    const kind = plus.slice(0, cutAt), v = plus.slice(cutAt + 1);
    if (!v || !Object.hasOwn(ROOM, kind)) continue;
    const [rank, ...keys] = ROOM[kind], n = room(v, kind);
    if (n === undefined) break;
    return some(all(keys, minus ? (typeof n === 'number' ? -n : n === null ? null : `-${n}`) : n), rank);
  }
  if (minus) return /^(rotate|skew|z|order|hue-rotate|col|row|translate|scroll|delay|tracking)-/.test(plus) ? some(/^z-/.test(plus) ? { zIndex: -plus.slice(2) } : {}) : undefined;

  const at = name.search(/-(?![^[]*\])/), kind = at < 0 ? name : name.slice(0, at), v = at < 0 ? '' : name.slice(at + 1), a = arbitrary(v);
  switch (kind) {
    case 'text': {
      const [, size, lead] = /^([^/]+|\[[^\]]*\])(?:\/(.+))?$/.exec(v) ?? [];
      if (Object.hasOwn(TEXT, size ?? '')) {
        const [f, l] = TEXT[size];
        if (own('text', size)) return some({ fontSize: null, lineHeight: null });
        const h = lead ? room(lead, '') ?? LEADING[lead] ?? null : l;
        return some({ fontSize: scaled(f), lineHeight: lead ? (typeof h === 'number' && !(lead in LEADING) ? `${h}px` : h) : l === 1 ? 1 : rem ? `${scaled(l)}px` : null });
      }
      if (/^(left|center|right|justify|start|end)$/.test(v)) return some({ textAlign: v });
      if (/^(wrap|nowrap|balance|pretty)$/.test(v)) return some({ textWrap: v });
      if (/^(ellipsis|clip)$/.test(v)) return some({ textOverflow: v });
      const b = arbitrary(size ?? ''), n = b && b.hint !== 'color' ? px(b.value, { rem: rem || NaN }) : undefined;
      if (n !== undefined) return some(lead ? { fontSize: n, lineHeight: null } : { fontSize: n });
      if (b?.hint === 'length') return some({ fontSize: certain(b.value) });
      const c = paint(v);
      if (c !== undefined) return some(b && c === null && !b.hint ? { color: null, fontSize: null } : { color: c });
      if (b) return some({ fontSize: certain(b.value) });
      // A name of the project: a size or a colour. Both, unless its theme says which.
      const mine = v.replace(/\/.*$/, ''), hue = own('color', mine), big = own('text', mine);
      return some(hue && !big ? { color: null } : big && !hue ? { fontSize: null } : { color: null, fontSize: null });
    }
    case 'font':
      if (v in WEIGHT) return some({ fontWeight: own('fontWeight', v) ? null : WEIGHT[v] });
      if (a) return some(/^\d+$/.test(a.value) ? { fontWeight: +a.value } : { fontFamily: certain(a.value) });
      return some(/^(sans|serif|mono)$/.test(v) ? { fontFamily: v } : { fontFamily: null, fontWeight: null });
    case 'leading': {
      if (Object.hasOwn(LEADING, v)) return some({ lineHeight: own('leading', v) ? null : LEADING[v] }, 1);
      const n = a && /^[\d.]+$/.test(a.value) ? +a.value : room(v, '');
      return n === undefined ? some({ lineHeight: null }, 1) : some({ lineHeight: typeof n === 'number' && !(a && /^[\d.]+$/.test(a.value)) ? `${n}px` : n }, 1);
    }
    case 'tracking': return some({ letterSpacing: a ? certain(a.value) : own('tracking', v) ? null : TRACKING[v] ?? null });
    case 'rounded': {
      const [, c = '', s = ''] = /^(?:(tl|tr|bl|br|ss|se|es|ee|[tblrse])(?:-|$))?(.*)$/.exec(v), [rank, ...keys] = CORNERS[c], b = arbitrary(s);
      const x = ROUND[3][s], y = ROUND[4][s], n = b ? px(b.value, { rem: rem || NaN }) ?? certain(b.value) : own('radius', s) ? null : v4 ? y : v3 ? x : x === y ? x : null;
      return some(all(keys, n === undefined ? null : n && n < 9999 && !b ? scaled(n) : n), rank);
    }
    case 'border': case 'divide': {
      const [, side = '', s = ''] = /^(?:([xytrblse])(?:-|$))?(.*)$/.exec(v), b = arbitrary(s), wide = s === '' ? 1 : /^\d+$/.test(s) ? +s : b && b.hint !== 'color' ? px(b.value) : undefined;
      if (/^(solid|dashed|dotted|double|hidden|none)$/.test(v)) return some({ [`${kind}Style`]: v });
      if (/^(collapse|separate|spacing.*)$/.test(v)) return some({});
      if (wide !== undefined) return some(all(SIDES[side].map((x) => `${kind}${x}Width`), wide), side ? 1 : 0);
      return some(all(SIDES[side].map((x) => `${kind}${x}Color`), paint(s) ?? null), side ? 1 : 0);
    }
    case 'transition': return some({ transitionProperty: a ? certain(a.value) : MOVES[v] ?? null, ...(v === 'none' ? {} : { transitionDuration: own('duration', '') ? null : 150 }) });
    case 'duration': case 'delay': {
      const n = a ? ms(a.value) : v4 || TIMES.has(+v) ? (/^\d+$/.test(v) ? +v : undefined) : undefined;
      return some({ [kind === 'delay' ? 'transitionDelay' : 'transitionDuration']: own(kind, v) ? null : n ?? null }, 1);
    }
    case 'ease': return some({ transitionTimingFunction: a ? certain(a.value) : own('ease', v) ? null : EASE[v] ?? null }, 1);
    case 'opacity': return some({ opacity: a ? certain(a.value) === null || Number.isNaN(+a.value) ? null : +a.value : /^\d+$/.test(v) ? +v / 100 : null });
    case 'z': return some({ zIndex: a ? (/^-?\d+$/.test(a.value) ? +a.value : null) : /^\d+$/.test(v) ? +v : v === 'auto' ? v : null });
    case 'scale': { const m = /^(?:([xyz])-)?(.+)$/.exec(v), b = arbitrary(m?.[2] ?? ''); return some({ [`scale${(m?.[1] ?? '').toUpperCase()}`]: b ? (Number.isNaN(parseFloat(b.value)) ? null : /%$/.test(b.value) ? parseFloat(b.value) / 100 : +b.value) : /^\d+$/.test(m?.[2] ?? '') ? +m[2] / 100 : null }, m?.[1] ? 1 : 0); }
    case 'animate': return some({ animation: a ? certain(a.value) : v });
    case 'will': return /^will-change-/.test(name) ? some({ willChange: arbitrary(name.slice(12))?.value ?? name.slice(12) }) : undefined;
    case 'cursor': return some({ cursor: a ? null : v });
    case 'select': return some({ userSelect: v });
    case 'pointer': return /^pointer-events-/.test(name) ? some({ pointerEvents: name.slice(15) }) : undefined;
    case 'touch': return some({ touchAction: v });
    case 'whitespace': return some({ whiteSpace: v });
    case 'aspect': return some({ aspectRatio: v === 'square' ? 1 : v === 'video' ? 16 / 9 : v === 'auto' ? v : null });
    case 'overflow': { const m = /^(?:([xy])-)?(\w+)$/.exec(v); return some(m ? { [`overflow${(m[1] ?? '').toUpperCase()}`]: m[2] } : {}, m?.[1] ? 1 : 0); }
    case 'line': return /^line-clamp-/.test(name) ? some({ lineClamp: /^\d+$/.test(name.slice(11)) ? +name.slice(11) : null, overflow: 'hidden' }) : undefined;
    case 'shadow': if (v === 'none') return some({ boxShadow: 'none' }); if (a ? !colour(a.value) : /^(|2xs|xs|sm|md|lg|xl|2xl|inner)$/.test(v)) return some({ boxShadow: a ? certain(a.value) : v || 'some' }); break;
    case 'ring': if (/^(\d*|inset|offset-.+)$/.test(v)) return some(/^\d*$/.test(v) ? { ringWidth: v ? +v : v4 ? 1 : v3 ? 3 : null } : {}); break;
    case 'outline': if (/^\d+$/.test(v)) return some({ outlineWidth: +v }); if (/^(solid|dashed|dotted|double)$/.test(v)) return some({ outlineStyle: v }); break;
    case 'stroke': if (/^[\d.]+$/.test(v) || (a && /^[\d.]+$/.test(a.value))) return some({ strokeWidth: +(a ? a.value : v) }); break;
    case 'decoration': if (/^(solid|dashed|dotted|double|wavy|auto|from-font|\d+)$/.test(v)) return some({ textDecorationStyle: v }); break;
    case 'bg': if (/^(none|gradient-to-.+|linear-.+|radial.*|conic.*|\[(url|image|linear|radial|length|position).+)$/.test(v)) return some({ backgroundImage: v === 'none' ? v : null }); if (/^(cover|contain|auto|fixed|local|scroll|center|top|bottom|left|right|(left|right|top|bottom)-.+|repeat.*|no-repeat|clip-.+|origin-.+|blend-.+)$/.test(v)) return some({}); break;
  }
  if (Object.hasOwn(PAINT, kind) && v) return some({ [PAINT[kind]]: paint(v) ?? null });
  for (let k = name; k; k = k.slice(0, Math.max(0, k.lastIndexOf('-')))) if (REST.has(k) || REST.has(k.replace(/\/.*$/, ''))) return some({});
  return undefined;
}
