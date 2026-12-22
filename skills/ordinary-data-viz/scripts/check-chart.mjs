#!/usr/bin/env node
/* Opens a chart in a browser and measures what a glance at the code misses.

     node check-chart.mjs chart.html              at 900 and 390px, light and dark
     node check-chart.mjs http://localhost:3000/report --only "#revenue"

   Reports text that overlaps text, lines and marks that run through text, text
   under 12px, low contrast, clipping, dots too small to see, sideways scroll and a missing text
   alternative. Saves a screenshot per width in the temp folder. Exits 1 when something fails.
   Needs Playwright: npm i -D playwright && npx playwright install chromium

   It cannot see whether the chart is true, or worth looking at. */
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { existsSync, mkdtempSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { execSync } from "node:child_process";

const args = process.argv.slice(2);
const only = args.includes("--only") ? args.splice(args.indexOf("--only"), 2)[1] : "body";
const target = args[0];
if (!target) { console.error('usage: check-chart.mjs <file or url> [--only "<selector>"]'); process.exit(2); }

const load = () => {
  const roots = [join(process.cwd(), "x.js"), import.meta.url];
  try { roots.push(join(execSync("npm root -g", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(), "x.js")); } catch {}
  for (const root of roots) for (const name of ["playwright", "playwright-core", "@playwright/test"]) {
    try { return createRequire(root)(name).chromium; } catch {}
  }
  console.error("Playwright is not installed. Look at the chart at 900 and 390px yourself instead.");
  process.exit(2);
};

const measure = (only) => {
  const out = [], root = document.querySelector(only) || document.body;
  const add = (kind, what) => out.push([kind, what]);
  const name = (s) => `"${s.trim().replace(/\s+/g, " ").slice(0, 34)}"`;
  const rgb = (c) => { const m = c.match(/[\d.]+/g); return m && m.map(Number); };
  const lum = ([r, g, b]) => [r, g, b].map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const shown = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });

  // kept for screen readers only: a tiny box that cuts off its content
  const hidden = (el) => { for (let e = el; e && e !== root; e = e.parentElement) { const s = getComputedStyle(e), b = e.getBoundingClientRect(); if ((s.overflow !== "visible" && b.width < 3) || s.clipPath === "inset(50%)" || /rect\(0(px)?,? 0/.test(s.clip) || b.right < 0) return true; } return false; };

  // every run of text, as the boxes it is painted in
  const texts = [], walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode, el = node.parentElement;
    if (!node.data.trim() || !el || el.closest("script,style,title,desc") || !shown(el)) continue;
    const range = document.createRange(); range.selectNodeContents(node);
    const boxes = [...range.getClientRects()].filter((b) => b.width > 1 && b.height > 1);
    if (!boxes.length) continue;
    const style = getComputedStyle(el), m = el.getScreenCTM?.();
    const px = parseFloat(style.fontSize) * (m ? Math.hypot(m.c, m.d) : 1);
    if (hidden(el)) continue;
    // the letters, not the line box
    const ink = boxes.map((b) => { const cut = (b.height - px * 0.72) / 2; return { l: b.left, r: b.right, t: b.top + cut, b: b.bottom - cut }; });
    texts.push({ el, node, style, px, ink, svg: !!el.closest("svg") });
  }

  const hit = (a, b, slack) => a.l < b.r - slack && b.l < a.r - slack && a.t < b.b - slack && b.t < a.b - slack;
  texts.forEach((a, i) => texts.slice(i + 1).forEach((b) => {
    if (a.el !== b.el && a.ink.some((x) => b.ink.some((y) => hit(x, y, 1)))) add("overlap", `${name(a.node.data)} and ${name(b.node.data)}`);
  }));

  const small = new Map();
  for (const t of texts) if (t.px < 11.95) small.set(t.px.toFixed(1), [...(small.get(t.px.toFixed(1)) || []), t.node.data]);
  for (const [px, list] of small) add("small", `${px}px: ${list.length} text${list.length > 1 ? "s" : ""}, such as ${name(list[0])}`);

  for (const t of texts) for (const b of t.ink) {
    const svg = t.el.closest("svg"), box = svg?.getBoundingClientRect();
    if (b.l < -1 || b.r > innerWidth + 1 || (svg && getComputedStyle(svg).overflow !== "visible" && (b.l < box.left - 3 || b.r > box.right + 3 || b.t < box.top - 3 || b.b > box.bottom + 3)))
      { add("clipped", name(t.node.data)); break; }
  }

  // lines and marks through text, and contrast against what lies underneath
  const shapes = [...root.querySelectorAll("svg :is(line,path,polyline,polygon,rect,circle,ellipse)")].filter((s) => shown(s) && !s.closest("defs,clipPath,mask"));
  const paint = (s) => { const c = getComputedStyle(s); return { c, stroke: c.stroke !== "none" && parseFloat(c.strokeWidth) > 0 && +c.strokeOpacity > 0, fill: c.fill !== "none" && +c.fillOpacity * +c.opacity >= 0.5 && s.tagName !== "line" }; };
  const painted = shapes.map((s) => ({ s, ...paint(s), box: s.getBoundingClientRect(), m: s.getScreenCTM()?.inverse() })).filter((p) => p.m && (p.stroke || p.fill));
  const plate = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c && (c[3] ?? 1) > 0.9) return c; } return matchMedia("(prefers-color-scheme: dark)").matches && getComputedStyle(document.documentElement).colorScheme.includes("dark") ? [18, 18, 18] : [255, 255, 255]; };
  for (const t of texts) {
    const halo = t.svg && t.style.paintOrder.startsWith("stroke") && parseFloat(t.style.strokeWidth) >= 2;
    let under = null, crossed = null;
    if (t.svg) for (const p of painted) {
      const b = t.ink[0];
      if (p.box.right < b.l || p.box.left > b.r || p.box.bottom < b.t || p.box.top > b.b) continue;
      const before = p.s.compareDocumentPosition(t.el) & Node.DOCUMENT_POSITION_FOLLOWING;
      let struck = 0, filled = 0, n = 0;
      for (let i = 1; i < 12; i++) for (let j = 1; j < 8; j++) {
        const q = new DOMPoint(b.l + (b.r - b.l) * i / 12, b.t + (b.b - b.t) * j / 8).matrixTransform(p.m); n++;
        if (p.stroke && p.s.isPointInStroke(q)) struck++;
        if (p.fill && p.s.isPointInFill(q)) filled++;
      }
      if (p.fill && filled === n && before) { under = rgb(p.c.fill); crossed = null; }
      else if (p.fill && filled && (!before || (filled < n * 0.9 && !halo))) crossed = `a filled ${p.s.tagName}`;
      else if (struck && !(halo && before)) crossed = `a ${p.s.tagName} stroke`;
    }
    if (crossed) add("struck", `${crossed} runs through ${name(t.node.data)}`);
    const fg = rgb(t.svg ? t.style.fill : t.style.color), bg = under || plate(t.el);
    if (fg && bg) {
      const a = (fg[3] ?? 1) * (t.svg ? +t.style.fillOpacity : 1), mix = fg.slice(0, 3).map((v, i) => v * a + bg[i] * (1 - a));
      const [lo, hi] = [lum(mix), lum(bg)].sort((x, y) => x - y), ratio = (hi + 0.05) / (lo + 0.05);
      const large = t.px >= 24 || (t.px >= 18.66 && +t.style.fontWeight >= 700);
      if (ratio < (large ? 3 : 4.5)) add("contrast", `${name(t.node.data)} is ${ratio.toFixed(2)}:1`);
    }
  }

  const dots = shapes.filter((s) => s.tagName === "circle"), tiny = dots.filter((s) => s.getBoundingClientRect().width < 4);
  if (tiny.length > 20) add("dust", `${tiny.length} dots are under 4px, draw fewer or use bars`);

  const wide = document.documentElement.scrollWidth;
  if (wide > innerWidth + 1) add("scroll", `page is ${wide}px wide in a ${innerWidth}px window`);
  for (const svg of root.querySelectorAll("svg")) {
    const r = svg.getBoundingClientRect();
    if (r.width < 120 || r.height < 80 || !shown(svg) || svg.closest("[aria-hidden=true]")) continue;
    if (!(svg.getAttribute("aria-label") || svg.getAttribute("aria-labelledby") || svg.querySelector(":scope > title") || svg.closest("[role=img][aria-label],[role=img][aria-labelledby]"))) add("unnamed", "the chart has no text alternative");
  }
  return [...new Set(out.map((o) => o.join("|")))].map((o) => o.split("|"));
};

const url = /^https?:/.test(target) ? target : pathToFileURL(resolve(target)).href;
if (!/^https?:/.test(target) && !existsSync(target)) { console.error(`no file ${target}`); process.exit(2); }
const chromium = load(), browser = await chromium.launch();
const shots = mkdtempSync(join(tmpdir(), "chart-"));
let total = 0;
for (const width of [900, 390]) for (const colorScheme of ["light", "dark"]) {
  const page = await browser.newPage({ viewport: { width, height: 800 }, colorScheme, deviceScaleFactor: 2, reducedMotion: "reduce" });
  page.on("pageerror", (e) => { total++; console.log(`  error     ${e.message}`); });
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(400);
  const found = await page.evaluate(measure, only);
  const shot = join(shots, `${width}-${colorScheme}.png`);
  await page.screenshot({ path: shot, fullPage: true });
  console.log(`${width}px ${colorScheme}  ${found.length ? found.length + " to fix" : "clean"}  ${shot}`);
  for (const [kind, what] of found.slice(0, 14)) console.log(`  ${kind.padEnd(9)} ${what}`);
  if (found.length > 14) console.log(`  and ${found.length - 14} more`);
  total += found.length;
  await page.close();
}
await browser.close();
process.exit(total ? 1 : 0);
