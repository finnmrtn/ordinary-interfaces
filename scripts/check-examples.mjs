// Drives every interaction example like a person would: pointer, keyboard, reduced motion, 320px.
//   node scripts/check-examples.mjs [name]      needs Playwright
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = fileURLToPath(new URL('../skills/', import.meta.url));
const file = n => `${root}ordinary-${{ 'morph-card': 'morph', 'scroll-story': 'scroll' }[n] ?? n}/examples/${n}.html`;
// a real origin, so that localStorage behaves as it does on a site
const server = createServer((q, r) => { const f = file(q.url.slice(1)); r.setHeader('content-type', 'text/html'); r.end(existsSync(f) ? readFileSync(f) : ''); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const is = (ok, what) => { if (!ok) throw new Error(what); };
const status = p => p.locator('[role=status]').first().textContent();
const drag = async (p, sel, dx, dy, steps = 12, pause = 12, rest = 60) => {
  const b = await p.locator(sel).first().boundingBox(), x = b.x + Math.min(b.width / 2, 60), y = b.y + b.height / 2;
  await p.mouse.move(x, y); await p.mouse.down();
  for (let i = 1; i <= steps; i++) { await p.mouse.move(x + dx * i / steps, y + dy * i / steps); await p.waitForTimeout(pause); }
  await p.waitForTimeout(rest); await p.mouse.up(); await p.waitForTimeout(450);
};
const order = p => p.locator('li').evaluateAll(l => l.map(x => x.dataset.t).join());
const tests = {
  morph: async p => {
    await p.click('#open'); await p.waitForTimeout(60); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    is(await p.evaluate(() => document.activeElement.id === 'open' && getComputedStyle(panel).visibility === 'hidden'), 'closing halfway returns to the button');
    await p.click('#open'); await p.waitForTimeout(400); is(await p.evaluate(() => document.activeElement.id === 'name'), 'focus moves in');
  },
  'morph-card': async p => {
    await p.locator('.card').nth(1).click(); await p.waitForTimeout(120); await p.keyboard.press('Escape'); await p.waitForTimeout(700); is(await p.evaluate(() => document.activeElement.dataset.i === '1'), 'back on the same card');
    await p.keyboard.press('Enter'); await p.waitForTimeout(600); is(await p.evaluate(() => document.activeElement.tagName === 'H1'), 'opens by keyboard'); is(await p.evaluate(() => page.style.clipPath === ''), 'ends clean'); await p.goBack(); await p.waitForTimeout(900); is(await p.evaluate(() => page.hidden && !document.querySelector('.card[style*=opacity]')), 'the back button closes it');
  },
  number: async p => {
    await p.click('[data-by="950"]'); await p.waitForTimeout(1000); is(await p.textContent('#say') === '1,046', 'the value is announced');
    is(await p.locator('.digit').count() === 4, 'a digit is added'); for (let i = 0; i < 3; i++) await p.click('[data-by="-7"]'); await p.waitForTimeout(500); is(await p.textContent('#say') === '1,025', 'fast clicks count');
  },
  'icon-swap': async p => { await p.click('[data-off="Copy link"]'); is(await status(p) === 'Copied', 'says it worked'); await p.waitForTimeout(1800); is(await p.getAttribute('.icon', 'aria-label') === 'Copy link', 'returns'); await p.click('.menu'); is(await p.getAttribute('.menu', 'aria-label') === 'Close menu', 'label follows'); },
  reorder: async p => {
    await drag(p, 'li', 0, 125); is((await order(p)).startsWith('Night bus,Low tide,Intro'), 'drag: ' + await order(p));
    await p.locator('.grip').nth(0).click(); await p.locator('.grip').nth(3).click(); is((await order(p)).endsWith('Night bus'), 'press, then press: ' + await order(p));
    const was = await order(p); await p.locator('.grip').nth(0).focus(); await p.keyboard.press('Space'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); is(await order(p) !== was, 'arrows move'); await p.keyboard.press('Escape'); is(await order(p) === was, 'Esc puts it back'); await p.locator('.grip').nth(0).click(); await p.click('#cancel'); is(await order(p) === was, 'cancel by button'); await p.locator('.grip').nth(3).focus(); await p.keyboard.press('Space'); await p.keyboard.press('ArrowUp'); const now = await order(p); await p.evaluate(() => { const b = document.body.appendChild(document.createElement('button')); b.focus(); }); is(await p.locator('.held').count() === 0 && await order(p) === now, 'leaving drops it');
  },
  swipe: async p => {
    await drag(p, '.row', -70, 0); is(await p.locator('li.open').count() === 1, 'a short swipe opens'); await drag(p, 'li', 80, 0); is(await p.locator('li.open').count() === 0, 'and closes');
    await drag(p, '.row', -260, 0); is(await p.locator('li').count() === 2, 'a long swipe archives'); await p.locator('.more').first().click(); await p.keyboard.press('Enter'); await p.waitForTimeout(400); is(await p.locator('li').count() === 1, 'works without swiping');
  },
  sheet: async p => {
    const isOpen = () => p.evaluate(() => document.querySelector('dialog').open);
    await p.dblclick('#open'); await p.waitForTimeout(700); is(await isOpen(), 'survives a double click'); { const t = () => p.evaluate(() => document.querySelector('dialog').scrollTop), y = await t(); await p.focus('#done'); await p.waitForTimeout(80); is(Math.abs(await t() - y) < 2, 'focus on a fixed button does not scroll'); await p.keyboard.press('Escape'); await p.waitForTimeout(700); await p.click('#open'); await p.waitForTimeout(40); if (await p.evaluate(() => !!frame)) { await p.mouse.move((await p.evaluate(() => innerWidth)) / 2, 695); await p.mouse.down(); await p.mouse.up(); } await p.waitForTimeout(800); is(await isOpen(), 'a touch while opening does not close it'); { const b = await p.locator('#open').boundingBox(); await p.mouse.move(b.x + 20, b.y + 10); await p.keyboard.press('Escape'); if (await p.evaluate(async h => { while (frame && y > h) await new Promise(requestAnimationFrame); return !!frame; }, 700 - b.y - b.height - 10)) { await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(800); is(await isOpen(), 'a press while closing opens it again'); } else await p.click('#open'); await p.waitForTimeout(700); } } await drag(p, '.top', 0, 40, 12, 30); is(await isOpen(), 'a short pull springs back'); { const t = () => p.evaluate(() => document.querySelector('dialog').scrollTop), max = await p.evaluate(() => { put(d.scrollHeight - H); return y - H; }); if (max > 20) { const y = await t(); await drag(p, '.top', 0, 40, 12, 30); await p.waitForTimeout(300); is(await isOpen() && Math.abs(await t() - y) < 2, 'pulled by the header, the list keeps its place'); await drag(p, '.top', 0, 160, 5, 10, 0); await p.waitForTimeout(500); is(!await isOpen(), 'the header closes it also when scrolled'); await p.click('#open'); await p.waitForTimeout(900); } }
    await drag(p, '.list label', 0, 150, 5, 10, 0); await p.waitForTimeout(300); is(!await isOpen(), 'a flick from the list closes'); is(await p.locator(':checked').count() === 0, 'and ticks nothing'); await drag(p, '#open', 0, -200, 8, 10); await p.waitForTimeout(500); is(await isOpen(), 'pulled up from the button'); await p.keyboard.press('Escape'); await p.waitForTimeout(700);
    await p.click('#open'); await p.waitForTimeout(800); await p.mouse.move((await p.evaluate(() => innerWidth)) / 2, 690); await p.keyboard.press('Escape'); await p.waitForTimeout(30); if (await isOpen()) { const Y = 690; const X = (await p.evaluate(() => innerWidth)) / 2; await p.mouse.down(); for (let i = 1; i < 9; i++) { await p.mouse.move(X, Y - i * 8); await p.waitForTimeout(15); } await p.mouse.up(); await p.waitForTimeout(700); is(await isOpen(), 'caught on its way out'); await p.keyboard.press('Escape'); }
    await p.waitForTimeout(700); is(!await isOpen() && await p.evaluate(() => document.activeElement.id === 'open'), 'closes and returns focus');
  },
  pill: async p => { await p.click('#c'); await p.keyboard.press('ArrowRight'); is(await p.getAttribute('#a', 'aria-selected') === 'true', 'arrows wrap'); await p.click('#b'); await p.waitForTimeout(400); const [l, x] = await p.evaluate(() => [parseFloat(document.querySelector('.on').style.getPropertyValue('--l')), b.offsetLeft - 4]); is(l === x, 'the pill sits on the tab'); },
  collapse: async p => { const h = () => p.locator('.fold').first().evaluate(e => e.offsetHeight); await p.locator('.head').first().click(); await p.waitForTimeout(400); is(await h() > 30, 'opens'); await p.locator('.head').first().click(); await p.waitForTimeout(400); is(await h() === 0, 'closes'); is(await p.locator('.fold').first().evaluate(e => getComputedStyle(e).visibility) === 'hidden', 'closed text is out of reach'); },
  'scroll-story': async p => { const on = () => p.locator('.words .on h2').textContent(); for (let i = 0; i < 4; i++) { await p.locator('nav a').nth(i).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(250); is(await p.getAttribute(`nav a:nth-child(${i + 1})`, 'aria-current') === 'step', 'step ' + i); } is((await on()).includes('books') && await p.textContent('#due') === '€0', 'lands on a finished picture'); },
  scroll: async p => { await p.evaluate(() => scrollTo(0, 500)); await p.waitForTimeout(100); await p.locator('nav a').nth(2).click(); await p.waitForTimeout(1200); is(await p.getAttribute('nav a:nth-child(3)', 'aria-current') === 'step', 'the step bar follows'); is(await p.locator('.card').evaluateAll(c => c.every(x => getComputedStyle(x).opacity === '1')), 'nothing waits invisibly'); },
'toast-stack': async p => { const save = p.locator('[data-text]').nth(0), del = p.locator('[data-text]').nth(1), up = p.locator('[data-text]').nth(2); for (let i = 0; i < 5; i++) await save.click(); is((await p.textContent('.toast span')) === 'Saved (5)', 'counts repeats'); await del.click(); await up.click(); await p.waitForTimeout(500); is(await p.locator('.toast:not(.back)').count() === 3 && await p.locator('.toast[inert]').count() === 0, 'everything to act on is in reach'); await p.getByText('Undo').hover(); await p.waitForTimeout(5400); is(await p.locator('.toast').count() === 3, 'waits while hovered'); await p.getByText('Undo').click(); await p.click('#net'); await p.click('#net'); is(await p.getByText('Back online').count() === 1 && await p.getByText('offline.').count() === 0, 'a new state replaces the old'); await drag(p, '.toast:has-text("Saved")', 150, 0, 4, 8); is(await p.getByText('Saved').count() === 0, 'swiped away'); await p.mouse.move(5, 5); await p.waitForTimeout(6000); is(await p.locator('.toast').count() === 1 && (await p.textContent('.toast span')).includes('failed'), 'only the error stays'); },
  hold: async p => {
    await p.click('#hold'); is(await p.isVisible('#sure') && !(await status(p)).startsWith('Deleted'), 'a click only offers'); await p.focus('#hold'); await p.keyboard.down('Enter'); await p.waitForTimeout(500); await p.keyboard.up('Enter'); await p.waitForTimeout(1000); is(!(await status(p)).startsWith('Deleted'), 'letting go cancels');
    await p.hover('#hold'); await p.mouse.down(); await p.waitForTimeout(1400); await p.mouse.up(); is((await status(p)).startsWith('Deleted'), 'holding deletes');
  },
  undo: async p => { const l = () => p.locator('li').evaluateAll(x => x.map(e => e.dataset.f).join()), all = await l(); await p.locator('li button').nth(1).click(); is(await p.locator('li').count() === 2, 'gone at once'); await p.keyboard.press('Control+z'); is(await l() === all, 'back in its place'); await p.locator('li button').nth(2).click(); await p.locator('li button').nth(0).click(); await p.waitForTimeout(100); is((await l()).includes('Notes.txt') && (await status(p)).includes('locked'), 'a refused delete comes back'); },
  shortcuts: async p => { await p.keyboard.press('g'); await p.keyboard.press('i'); is(await status(p) === 'Inbox', 'sequence'); await p.fill('input[type=text]', ''); await p.type('input[type=text]', 'n?'); is(await status(p) === 'Inbox', 'typing is safe'); await p.locator('input[type=text]').blur(); await p.keyboard.press('?'); is(await p.evaluate(() => document.querySelector('dialog').open), 'help'); await p.uncheck('#use'); await p.click('#close'); await p.keyboard.press('n'); is(await status(p) === 'Inbox', 'can be turned off'); },
  combobox: async p => { await p.click('#i'); await p.type('#i', 'cote'); await p.keyboard.press('Enter'); is(await p.inputValue('#i') === 'Côte d’Ivoire', 'accents'); await p.fill('#i', 'zzz'); is((await p.textContent('#l')).includes('No country'), 'nothing found'); await p.keyboard.press('Escape'); await p.fill('#i', 'an'); await p.keyboard.press('Escape'); await p.locator('#i').blur(); is(await p.inputValue('#i') === 'Côte d’Ivoire', 'leaving keeps the last choice'); await p.click('#i'); await p.keyboard.press('ArrowUp'); is(await p.locator('[data-on]').textContent() === 'Türkiye', 'up goes to the end'); await p.locator('[role=option]').nth(3).click(); is(await p.inputValue('#i') === 'Denmark', 'mouse'); },
  'code-input': async p => { await p.focus('#c'); await p.evaluate(() => { c.value = '12 34-57'; c.dispatchEvent(new Event('input')); }); is((await p.textContent('#e')).includes('does not match'), 'pasted and checked'); await p.keyboard.press('Backspace'); await p.keyboard.type('6'); is(await p.textContent('#e') === 'Code accepted.', 'corrected: ' + await p.textContent('#e')); },
  split: async p => { const w = () => p.getAttribute('.sep', 'aria-valuenow').then(Number); await p.focus('.sep'); await p.keyboard.press('ArrowRight'); is(await w() === 37, 'arrows'); await drag(p, '.sep', 80, 0); is(await w() > 45, 'drag'); const v = await w(); await p.reload(); is(await w() === v, 'remembered'); await p.dblclick('.sep'); is(await w() === 35, 'reset'); await p.click('#side'); is((await p.textContent('#side')) === 'Show files', 'closes by button'); },
  tooltip: async p => { const on = () => p.locator('#tip.on').count(), B = p.locator('[data-tip]'); await B.nth(0).hover(); await p.waitForTimeout(200); is(!await on(), 'waits'); await p.waitForTimeout(500); is(await on(), 'shows'); await B.nth(1).hover(); await p.waitForTimeout(30); is((await p.textContent('#tip')).startsWith('Italic'), 'the next is instant'); await p.keyboard.press('Escape'); is(!await on(), 'Esc'); await p.mouse.move(0, 0); await p.keyboard.press('Tab'); is(await on(), 'keyboard shows it at once'); },
  'theme-switch': async p => { await p.locator('label').nth(2).click(); await p.reload(); is(await p.evaluate(() => document.documentElement.dataset.theme === 'dark' && getComputedStyle(document.body).backgroundColor === 'rgb(10, 10, 10)' && document.querySelector('[value=dark]').checked), 'kept after reload'); await p.locator('label').nth(0).click(); is(await p.evaluate(() => localStorage.getItem('theme')) === null, 'system forgets'); },
  skeleton: async p => { await p.waitForTimeout(400); const h = () => p.locator('#list').evaluate(e => e.offsetHeight), full = await h(); await p.click('[data-ms="120"]'); await p.waitForTimeout(90); is(await p.locator('.wait').count() === 0, 'fast stays quiet'); await p.click('[data-ms="1200"]'); await p.waitForTimeout(600); is(await p.locator('.wait').count() === 3 && await h() === full, 'same size'); await p.waitForTimeout(900); is(await p.locator('.item:not(.wait)').count() === 3, 'arrives'); await p.click('[data-ms="-1"]'); await p.waitForTimeout(900); is(await p.isVisible('#again'), 'failure offers a retry'); },
};
const names = process.argv[2] ? [process.argv[2]] : Object.keys(tests), browser = await chromium.launch(); let bad = 0;
await Promise.all(names.map(async n => {
  const errors = [];
  for (const [label, options] of [['320px', { viewport: { width: 320, height: 700 } }], ['reduced motion', { viewport: { width: 1000, height: 700 }, reducedMotion: 'reduce' }], ['desktop', { viewport: { width: 1000, height: 700 } }]]) {
    const context = await browser.newContext(options), p = await context.newPage(); p.on('pageerror', e => errors.push(`${label}: ${e.message}`)); p.setDefaultTimeout(5000);
    try {
      if (!existsSync(file(n))) throw new Error('no example'); await p.goto(`http://127.0.0.1:${server.address().port}/${n}`); await p.waitForTimeout(150);
      if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${n}-${label[0]}.png` });
      await tests[n](p); is(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'scrolls sideways');
      if (label === 'reduced motion') is(await p.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && !(a.effect.getTiming().duration <= 300)).length === 0), 'still moves');
      if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${n}-${label[0]}2.png` });
    } catch (e) { errors.push(`${label}: ${e.message.split('\n')[0]}`); }
    await context.close();
  }
  if (errors.length) bad++; console.log(`  ${errors.length ? 'FAIL' : 'ok  '}  ${n}${errors.length ? '  ' + errors.join('; ') : ''}`);
}));
await browser.close(); server.close(); process.exit(bad ? 1 : 0);
