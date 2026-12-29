/* Compares the built page with the approved design, 03-design/home-page-v7.html.  npm run compare
   1. Measures: the place, size, type and color of every part, at six widths.
   2. Pictures: each section side by side (design, build, difference) at 390 and 1440 px, saved in checks/. */
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { createSite } from '../server.mjs';
import { sideBySide } from './side-by-side.mjs';

const at = path => fileURLToPath(new URL(path, import.meta.url));
const DESIGN = pathToFileURL(at('../../03-design/home-page-v7.html')).href, OUT = at('../checks/');

/* the same part in the design and in the build */
const PARTS = [
  ['.head', '.site-header'], ['.head .logo img', '.site-header .logo img'], ['#nav a', '.site-nav a'], ['.menu-btn', '.menu-button'], ['.cart', '.cart-button'],
  ['.hero', '.hero'], ['.l1', '.hero__line-1'], ['.l2 b', '.hero__line-2 b'], ['.it', '.hero__pack'], ['.it img', '.hero__pack img'], ['.lede', '.hero__sentence'], ['.hero .btn', '.hero .btn'], ['.sig', '.hero__tagline'],
  ['#cats-title', '#categories-title'], ['.tile', '.band'], ['.tile strong', '.band__name'], ['.tile .ar', '.band__arrow'], ['.pk', '.band__pack'], ['.pk img', '.band__pack img'],
  ['#products-title', '#products-title'], ['.filters button', '.filters button'], ['.card', '.product-card'], ['article', 'article'], ['.media', '.product-card .product-card__media'], ['.def', '.product-card__packshot'], ['.badge', '.product-card__badge'], ['.cat', '.product-card__category'],
  ['.card h3', '.product-card h3'], ['.flavor', '.product-card__flavor'], ['.desc', '.product-card__description'], ['.spec li', '.product-card__facts li'], ['.price', '.price'], ['.add', '.add-button'], ['.sold', '.product-card__sold-out'],
  ['.benefits', '.benefits'], ['.benefits h2', '.benefits h2'], ['.rows li', '.benefits__rows li'], ['.rows img', '.benefits__rows img'], ['.rows h3', '.benefits__rows h3'], ['.rows p', '.benefits__rows p'],
  ['.about', '.about'], ['.about h2', '.about h2'], ['.about p', '.about p'], ['.about .pic', '.about__picture'], ['.about .pic img', '.about__picture img'],
  ['.reviews h2', '.reviews h2'], ['.quotes figure', '.review'], ['.stars svg', '.star'], ['.quotes blockquote', '.review blockquote'], ['.quotes .thumb', '.review .thumb'], ['.quotes .thumb img', '.review .thumb img'], ['.quotes figcaption b', '.review figcaption b'],
  ['.news', '.newsletter'], ['.news h2', '.newsletter h2'], ['.news .side>p', '.newsletter__side>p'], ['.news label', '.newsletter label'], ['#email', '#email'], ['.note', '.newsletter__message'], ['.news .btn', '.newsletter .btn'],
  ['.foot', '.site-footer'], ['.foot .logo img', '.site-footer .logo img'], ['.foot nav a', '.site-footer nav a'], ['.close', '.site-footer__tagline'],
];
const DRAWER = [
  ['.cart', '.cart-button'], ['.count', '.cart-button__count'],
  ['.drawer', '.cart-drawer'], ['.d-top h2', '.cart-drawer__top h2'], ['.d-top .util', '.cart-drawer__top .util'], ['.line', '.cart-line'], ['.line .thumb', '.cart-line .thumb'], ['.line .thumb img', '.cart-line .thumb img'], ['.line h3', '.cart-line h3'], ['.each', '.cart-line__each'],
  ['.step', '.stepper'], ['.step button', '.stepper button'], ['.step output', '.stepper output'], ['.rm', '.cart-line__remove'], ['.sum p', '.cart-line__total p'], ['.max', '.cart-line__limit'], ['.d-end', '.cart-drawer__end'], ['.d-end p', '.cart-drawer__end p'], ['.bare img', '.cart-empty img'], ['.bare h3', '.cart-empty h3'], ['.bare p', '.cart-empty p'], ['.bare .btn', '.cart-empty .btn'],
];
const SECTIONS = [['1-header-hero', '.head,.hero', '.site-header,.hero'], ['2-categories', '.cats', '.categories'], ['3-products', '.products', '.products'], ['4-benefits', '.benefits', '.benefits'], ['5-about', '.about', '.about'], ['6-reviews', '.reviews', '.reviews'], ['7-newsletter', '.news', '.newsletter'], ['8-footer', '.foot', '.site-footer']];
const SIZES = [[375, 667], [390, 844], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]];

const browser = await chromium.launch({ channel: 'chrome' }), site = createSite();
await new Promise(done => { site.listen(0, '127.0.0.1', done); });
const BUILD = `http://127.0.0.1:${site.address().port}/`;
await mkdir(OUT, { recursive: true });

async function open(url, [width, height], scale = 1) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: 'reduce' }), page = await context.newPage();
  await page.goto(url);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const pictures = [...document.images].filter(i => i.getAttribute('src'));
    pictures.forEach(i => { i.loading = 'eager'; });
    await Promise.all(pictures.map(i => i.decode().catch(() => {})));
  });
  await page.waitForTimeout(300);
  return page;
}

/* textWrapStyle, not textWrap: the build lets some words wrap when a reader enlarges or spaces them. A wrap that really happens changes a size, and is reported. */
const measure = (page, selectors) => page.evaluate(list => list.map(selector => [...document.querySelectorAll(selector)].map(e => {
  const r = e.getBoundingClientRect(), s = getComputedStyle(e);
  return { box: r.width ? [r.x, r.y + scrollY, r.width, r.height] : null, style: ['fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'color', 'backgroundColor', 'borderRadius', 'borderTopWidth', 'borderTopColor', 'filter', 'textWrapStyle'].map(k => `${k}:${s[k]}`), text: e.children.length ? null : e.textContent.trim() };
})), selectors);

let compared = 0; const differences = [];
function compare(label, parts, design, build) {
  parts.forEach(([name], i) => {
    if (design[i].length !== build[i].length) { differences.push(`${label} ${name}: ${design[i].length} in the design, ${build[i].length} in the build`); return; }
    design[i].forEach((d, k) => {
      const b = build[i][k], off = d.box && b.box ? Math.max(...d.box.map((n, j) => Math.abs(n - b.box[j]))) : Number(Boolean(d.box) !== Boolean(b.box)) * 999;
      compared += 1;
      if (off > 0.6) differences.push(`${label} ${name}[${k}] is ${off.toFixed(1)} px off: ${d.box?.map(Math.round)} and ${b.box?.map(Math.round)}`);
      d.style.forEach((s, j) => { if (d.box && s !== b.style[j]) differences.push(`${label} ${name}[${k}] ${s} and ${b.style[j]}`); });
      if (d.text !== b.text) differences.push(`${label} ${name}[${k}] "${d.text}" and "${b.text}"`);
    });
  });
}

const VIEWS = [['page', '', '', PARTS, null], ['cart', '?cart=5&open=cart', '?state=cart-5,cart-open', DRAWER, null], ['cart-limit', '?state=limit&open=cart', '?state=limit,cart-open', DRAWER, null], ['cart-empty', '?open=cart', '?state=cart-open', DRAWER, null],
  ...['Snacks', 'Protein Bars', 'Energy Drinks'].map(f => [f, '', '', PARTS, p => p.click(`.filters button[data-filter="${f}"]`)])];
for (const size of SIZES) {
  for (const [name, designQuery, buildQuery, parts, act] of VIEWS) {
    const d = await open(DESIGN + designQuery, size), b = await open(BUILD + buildQuery, size);
    if (act) { await act(d); await act(b); await d.waitForTimeout(400); await b.waitForTimeout(400); }
    compare(`${size[0]} ${name}`, parts, await measure(d, parts.map(p => p[0])), await measure(b, parts.map(p => p[1])));
    await d.context().close(); await b.context().close();
  }
}

/* ---- pictures ---- */
const clip = (page, selector) => page.evaluate(s => { const r = [...document.querySelectorAll(s)].map(e => e.getBoundingClientRect()), y = Math.round(Math.min(...r.map(x => x.top)) + scrollY); return { x: 0, y, width: document.documentElement.clientWidth, height: Math.round(Math.max(...r.map(x => x.bottom)) + scrollY) - y }; }, selector);

const pictures = [];
for (const size of [[390, 844], [1440, 900]]) {
  const d = await open(DESIGN, size), b = await open(BUILD, size);
  for (const p of [d, b]) await p.addStyleTag({ content: '' }).catch(() => {}).then(() => p.evaluate(() => { document.querySelector('header').style.position = 'static'; }));
  for (const [name, ds, bs] of SECTIONS) pictures.push(await sideBySide(OUT, `${size[0]}-${name}`, await d.screenshot({ fullPage: true, clip: await clip(d, ds) }), await b.screenshot({ fullPage: true, clip: await clip(b, bs) })));
  await d.context().close(); await b.context().close();
  for (const [name, dq, bq] of [['9-cart', '?cart=5&open=cart', '?state=cart-5,cart-open'], ['9-cart-empty', '?open=cart', '?state=cart-open'], ['9-cart-limit', '?state=limit&open=cart', '?state=limit,cart-open'], ['9-products-loading', '?state=loading', '?state=products-loading'], ['9-products-error', '?state=error', '?state=products-error'], ['9-products-empty', '?state=empty', '?state=products-empty']]) {
    const x = await open(DESIGN + dq, size), y = await open(BUILD + bq, size);
    if (name.includes('products')) for (const p of [x, y]) { await p.evaluate(() => { document.querySelector('header').style.position = 'static'; document.querySelector('.filters').scrollIntoView(); }); await p.waitForTimeout(200); }
    pictures.push(await sideBySide(OUT, `${size[0]}-${name}`, await x.screenshot(), await y.screenshot()));
    await x.context().close(); await y.context().close();
  }
  if (size[0] === 390) {
    const x = await open(DESIGN, size), y = await open(BUILD, size);
    await x.click('.menu-btn'); await y.click('.menu-button'); await x.waitForTimeout(500); await y.waitForTimeout(500);
    pictures.push(await sideBySide(OUT, '390-9-menu', await x.screenshot(), await y.screenshot()));
    await x.context().close(); await y.context().close();
  }
}
await browser.close(); site.close(); site.closeAllConnections();

const report = [`Compared with 03-design/home-page-v7.html`, `${compared} parts measured at ${SIZES.map(s => s.join(' x ')).join(', ')}`, `${differences.length} differences`, ...differences, '', ...pictures].join('\n');
await writeFile(`${OUT}comparison.txt`, `${report}\n`);
console.log(report.split('\n').slice(0, 60).join('\n'), `\n...\n`, pictures.join('\n'));
