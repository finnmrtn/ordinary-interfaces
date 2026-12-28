// What more than one rule needs: places in a text, sizes, times and colours.
// Everything here answers undefined when the value does not say it for certain (var(), calc(), a name it does not know).

/** Where each line begins. */
export function lines(text) {
  const at = [0];
  for (let i = text.indexOf('\n'); i >= 0; i = text.indexOf('\n', i + 1)) at.push(i + 1);
  return at;
}
/** Line and column of an offset, both counted from 1. */
export function place(starts, at) {
  let a = 0, b = starts.length - 1;
  while (a < b) { const m = (a + b + 1) >> 1; if (starts[m] <= at) a = m; else b = m - 1; }
  return { line: a + 1, column: at - starts[a] + 1 };
}

const UNIT = { px: 1, pt: 4 / 3, pc: 16, in: 96, cm: 96 / 2.54, mm: 9.6 / 2.54, q: 2.4 / 2.54 };
/** A length in px: 24, '24px', '1.5rem'. em only with the size of the letters. '50%', 'auto' and '2vw' are no certain length. */
export function px(value, { rem = 16, em } = {}) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  const m = typeof value === 'string' && /^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(px|pt|pc|in|cm|mm|q|rem|em)?\s*$/i.exec(value);
  if (!m) return undefined;
  const n = +m[1], unit = m[2]?.toLowerCase();
  if (!unit) return n === 0 ? 0 : undefined;
  const by = unit === 'rem' ? rem : unit === 'em' ? em : UNIT[unit];
  return by ? round(n * by) : undefined;
}
/** A time in milliseconds: 200, '200ms', '.2s'. */
export function ms(value) {
  if (typeof value === 'number') return value;
  const m = typeof value === 'string' && /^\s*([+-]?(?:\d+\.?\d*|\.\d+))(ms|s)\s*$/i.exec(value);
  return m ? round(+m[1] * (m[2].toLowerCase() === 's' ? 1000 : 1)) : undefined;
}
/** 3 digits after the point are enough to compare, and 0.1 + 0.2 is 0.3 again. */
export const round = (n, by = 1000) => Math.round(n * by) / by;

/** Splits at commas or spaces that stand in no bracket: '1px 2px, rgb(0 0 0 / 5%)'. */
export function split(value, by = ',') {
  const out = [];
  let deep = 0, from = 0, quote = '';
  for (let i = 0; i <= value.length; i++) {
    const c = value[i];
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; if (i < value.length) continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === '(' || c === '[' || c === '{') deep++;
    else if (c === ')' || c === ']' || c === '}') deep--;
    if (i >= value.length || (!deep && (by === ' ' ? /\s/.test(c) : c === by))) { const part = value.slice(from, i).trim(); if (part) out.push(part); from = i + 1; }
  }
  return out;
}

// Colours. Always { r, g, b, a } with 0 to 255 and a from 0 to 1.
const NAMES = Object.fromEntries((
  'aliceblue f0f8ff antiquewhite faebd7 aqua 00ffff aquamarine 7fffd4 azure f0ffff beige f5f5dc bisque ffe4c4 ' +
  'black 000000 blanchedalmond ffebcd blue 0000ff blueviolet 8a2be2 brown a52a2a burlywood deb887 cadetblue ' +
  '5f9ea0 chartreuse 7fff00 chocolate d2691e coral ff7f50 cornflowerblue 6495ed cornsilk fff8dc crimson dc143c ' +
  'cyan 00ffff darkblue 00008b darkcyan 008b8b darkgoldenrod b8860b darkgray a9a9a9 darkgreen 006400 darkgrey ' +
  'a9a9a9 darkkhaki bdb76b darkmagenta 8b008b darkolivegreen 556b2f darkorange ff8c00 darkorchid 9932cc ' +
  'darkred 8b0000 darksalmon e9967a darkseagreen 8fbc8f darkslateblue 483d8b darkslategray 2f4f4f ' +
  'darkslategrey 2f4f4f darkturquoise 00ced1 darkviolet 9400d3 deeppink ff1493 deepskyblue 00bfff dimgray ' +
  '696969 dimgrey 696969 dodgerblue 1e90ff firebrick b22222 floralwhite fffaf0 forestgreen 228b22 fuchsia ' +
  'ff00ff gainsboro dcdcdc ghostwhite f8f8ff gold ffd700 goldenrod daa520 gray 808080 green 008000 greenyellow ' +
  'adff2f grey 808080 honeydew f0fff0 hotpink ff69b4 indianred cd5c5c indigo 4b0082 ivory fffff0 khaki f0e68c ' +
  'lavender e6e6fa lavenderblush fff0f5 lawngreen 7cfc00 lemonchiffon fffacd lightblue add8e6 lightcoral ' +
  'f08080 lightcyan e0ffff lightgoldenrodyellow fafad2 lightgray d3d3d3 lightgreen 90ee90 lightgrey d3d3d3 ' +
  'lightpink ffb6c1 lightsalmon ffa07a lightseagreen 20b2aa lightskyblue 87cefa lightslategray 778899 ' +
  'lightslategrey 778899 lightsteelblue b0c4de lightyellow ffffe0 lime 00ff00 limegreen 32cd32 linen faf0e6 ' +
  'magenta ff00ff maroon 800000 mediumaquamarine 66cdaa mediumblue 0000cd mediumorchid ba55d3 mediumpurple ' +
  '9370db mediumseagreen 3cb371 mediumslateblue 7b68ee mediumspringgreen 00fa9a mediumturquoise 48d1cc ' +
  'mediumvioletred c71585 midnightblue 191970 mintcream f5fffa mistyrose ffe4e1 moccasin ffe4b5 navajowhite ' +
  'ffdead navy 000080 oldlace fdf5e6 olive 808000 olivedrab 6b8e23 orange ffa500 orangered ff4500 orchid ' +
  'da70d6 palegoldenrod eee8aa palegreen 98fb98 paleturquoise afeeee palevioletred db7093 papayawhip ffefd5 ' +
  'peachpuff ffdab9 peru cd853f pink ffc0cb plum dda0dd powderblue b0e0e6 purple 800080 rebeccapurple 663399 ' +
  'red ff0000 rosybrown bc8f8f royalblue 4169e1 saddlebrown 8b4513 salmon fa8072 sandybrown f4a460 seagreen ' +
  '2e8b57 seashell fff5ee sienna a0522d silver c0c0c0 skyblue 87ceeb slateblue 6a5acd slategray 708090 ' +
  'slategrey 708090 snow fffafa springgreen 00ff7f steelblue 4682b4 tan d2b48c teal 008080 thistle d8bfd8 ' +
  'tomato ff6347 turquoise 40e0d0 violet ee82ee wheat f5deb3 white ffffff whitesmoke f5f5f5 yellow ffff00 ' +
  'yellowgreen 9acd32 ' +
  '').trim().split(' ').reduce((all, w, i, l) => (i % 2 ? all : [...all, [w, l[i + 1]]]), []));
const between = (n, a, b) => Math.min(b, Math.max(a, n));
const part = (s, full) => (s === 'none' ? 0 : /^[+-]?[\d.]+%$/.test(s) ? (parseFloat(s) / 100) * full : /^[+-]?[\d.]+(e[+-]?\d+)?$/i.test(s) ? +s : NaN);
const turn = (s) => { const m = /^([+-]?[\d.]+)(deg|rad|turn|grad)?$/i.exec(s); return s === 'none' ? 0 : !m ? NaN : +m[1] * { deg: 1, rad: 180 / Math.PI, turn: 360, grad: 0.9 }[(m[2] ?? 'deg').toLowerCase()]; };
const bend = (v) => 255 * between(v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055, 0, 1);
const flat = (v) => (v /= 255, v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
function fromOklab(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(bend);
}
function fromHsl(h, s, l) {
  const f = (n) => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  h = ((h % 360) + 360) % 360;
  return [f(0), f(8), f(4)];
}
/** Reads #hex, names, rgb(), hsl(), hwb(), oklch() and oklab(). { r, g, b, a }, or undefined. */
export function colour(value) {
  if (typeof value !== 'string') return undefined;
  const v = value.trim().toLowerCase();
  if (v === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  const hexed = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(v)?.[1] ?? (Object.hasOwn(NAMES, v) ? NAMES[v] : undefined);
  if (hexed) {
    const h = hexed.length < 5 ? [...hexed].map((c) => c + c).join('') : hexed;
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length > 6 ? parseInt(h.slice(6), 16) / 255 : 1 };
  }
  const f = /^(rgba?|hsla?|hwb|oklch|oklab)\(([^()]*)\)$/.exec(v);
  if (!f) return undefined;
  const p = f[2].split(/[\s,/]+/).filter(Boolean);
  if (p.length < 3 || p.length > 4) return undefined;
  const a = p[3] === undefined ? 1 : between(part(p[3], 1), 0, 1);
  let c;
  if (f[1].startsWith('rgb')) c = p.slice(0, 3).map((x) => between(part(x, 255), 0, 255));
  else if (f[1].startsWith('hsl')) c = fromHsl(turn(p[0]), between(parseFloat(p[1]) / 100, 0, 1), between(parseFloat(p[2]) / 100, 0, 1));
  else if (f[1] === 'hwb') { const w = parseFloat(p[1]) / 100, k = parseFloat(p[2]) / 100; c = w + k >= 1 ? [0, 0, 0].map(() => (255 * w) / (w + k)) : fromHsl(turn(p[0]), 1, 0.5).map((x) => x * (1 - w - k) + 255 * w); }
  else if (f[1] === 'oklab') c = fromOklab(part(p[0], 1), part(p[1], 0.4), part(p[2], 0.4));
  else { const h = (turn(p[2]) * Math.PI) / 180, k = part(p[1], 0.4); c = fromOklab(part(p[0], 1), k * Math.cos(h), k * Math.sin(h)); }
  return [...c, a].some(Number.isNaN) ? undefined : { r: c[0], g: c[1], b: c[2], a };
}
/** '#rrggbb', and '#rrggbbaa' when it is not solid. */
export const hex = (c) => '#' + [c.r, c.g, c.b, ...(c.a < 1 ? [c.a * 255] : [])].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
/** What one sees when the front colour lies on the back one. */
export const over = (front, back) => ({ r: front.r * front.a + back.r * (1 - front.a), g: front.g * front.a + back.g * (1 - front.a), b: front.b * front.a + back.b * (1 - front.a), a: 1 });
const light = (c) => 0.2126 * flat(c.r) + 0.7152 * flat(c.g) + 0.0722 * flat(c.b);
/** Contrast as WCAG counts it, 1 to 21, not rounded. The back has to be solid, otherwise nobody can say: undefined. */
export function contrast(front, back) {
  if (!front || !back || back.a < 1) return undefined;
  const a = light(over(front, back)), b = light(back);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
/** The colour nearest to the front one that reaches the contrast, for a fix. Same way as ordinary-contrast. */
export function reach(front, back, need) {
  const from = over(front, back);
  let best;
  for (const way of [-1, 1]) for (let i = 0; i <= 1000; i++) {
    const k = i / 1000, to = (x) => Math.round(way < 0 ? x * (1 - k) : x + (255 - x) * k), c = { r: to(from.r), g: to(from.g), b: to(from.b), a: 1 };
    if (contrast(c, back) < need) continue;
    const far = Math.abs(c.r - from.r) + Math.abs(c.g - from.g) + Math.abs(c.b - from.b);
    if (!best || far < best.far) best = { c, far };
    break;
  }
  return best?.c;
}
