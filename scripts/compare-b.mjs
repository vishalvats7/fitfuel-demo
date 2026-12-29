/* Compares design B with its concept, 03-design/ai-studio-concept/concept.html.  npm run compare:b
   Saves the scroll scene at five stops, then each section and the cart, side by side (concept, build, difference) at 390 and
   1440 px in checks/design-b/. Where a requirement corrects the concept, a difference is expected: see README. */
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { createSite } from '../server.mjs';
import { sideBySide } from './side-by-side.mjs';

const at = path => fileURLToPath(new URL(path, import.meta.url));
const CONCEPT = pathToFileURL(at('../../03-design/ai-studio-concept/concept.html')).href, OUT = at('../checks/design-b/');
const STOPS = [0, 25, 50, 75, 100];
const SECTIONS = [['2-products', '.products', '.products'], ['3-benefits', '.benefits', '.benefits'], ['4-about', '.about', '.about'], ['5-reviews', '.reviews', '.reviews'], ['6-newsletter', '.news', '.newsletter'], ['7-footer', '.foot', '.site-footer']];

const browser = await chromium.launch({ channel: 'chrome' }), site = createSite();
await new Promise(done => { site.listen(0, '127.0.0.1', done); });
const BUILD = `http://127.0.0.1:${site.address().port}/design-b/`;
await mkdir(OUT, { recursive: true });

async function open(url, [width, height], reducedMotion = 'no-preference') {
  const page = await (await browser.newContext({ viewport: { width, height }, reducedMotion })).newPage();
  await page.goto(url);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const pictures = [...document.images].filter(i => i.getAttribute('src'));
    pictures.forEach(i => { i.loading = 'eager'; });
    await Promise.all(pictures.map(i => i.decode().catch(() => {})));
  });
  await page.waitForTimeout(1500);
  return page;
}
const clip = (page, selector) => page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(), y = Math.round(r.top + scrollY); return { x: 0, y, width: document.documentElement.clientWidth, height: Math.round(r.bottom + scrollY) - y }; }, selector);

const results = [];
for (const size of [[390, 844], [1440, 900]]) {
  const save = async (name, a, b) => { results.push(await sideBySide(OUT, `${size[0]}-${name}`, a, b)); };
  const pair = await Promise.all([open(CONCEPT, size), open(BUILD, size)]);
  for (const stop of STOPS) {
    const shots = await Promise.all(pair.map(async page => {
      await page.evaluate(share => { const scene = document.querySelector('.scene, .moon'); scrollTo(0, share * (scene.offsetHeight - innerHeight - 36)); }, stop / 100);
      await page.waitForTimeout(1200);
      return page.screenshot();
    }));
    await save(`1-scene-${String(stop).padStart(3, '0')}`, ...shots);
  }
  for (const page of pair) await page.context().close();

  const still = await Promise.all([open(CONCEPT, size, 'reduce'), open(BUILD, size, 'reduce')]);
  for (const page of still) await page.evaluate(() => { document.querySelector('header').style.visibility = 'hidden'; });
  for (const [name, ...selectors] of SECTIONS) await save(name, ...await Promise.all(still.map(async (page, i) => page.screenshot({ fullPage: true, clip: await clip(page, selectors[i]) }))));
  for (const page of still) await page.context().close();

  for (const [name, conceptQuery, buildQuery] of [['8-cart', '?cart=5&open=cart', '?state=cart-5,cart-open'], ['8-cart-empty', '?open=cart', '?state=cart-open']]) {
    const carts = await Promise.all([open(CONCEPT + conceptQuery, size, 'reduce'), open(BUILD + buildQuery, size, 'reduce')]);
    await save(name, ...await Promise.all(carts.map(page => page.screenshot())));
    for (const page of carts) await page.context().close();
  }
  if (size[0] === 390) {
    const menus = await Promise.all([open(CONCEPT, size, 'reduce'), open(BUILD, size, 'reduce')]);
    await menus[0].click('.menu-btn'); await menus[1].click('.menu-button');
    for (const page of menus) await page.waitForTimeout(500);
    await save('9-menu', ...await Promise.all(menus.map(page => page.screenshot())));
    for (const page of menus) await page.context().close();
  }
}
await browser.close(); site.close(); site.closeAllConnections();

await writeFile(`${OUT}comparison.txt`, `Compared with 03-design/ai-studio-concept/concept.html\nEach picture: concept, build, difference\n\n${results.join('\n')}\n`);
console.log(results.join('\n'));
