/* Compares design C with its approved design, 03-design/ai-studio-design/.  npm run compare:c
   Saves the film at its six resting places in six window sizes, then the page below, the menu, the cart and the states at 390 and
   1440 px, side by side (design, build, difference), in checks/design-c/. Expected differences: see README, "Design C". */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createSite } from '../server.mjs';
import { sideBySide } from './side-by-side.mjs';

const at = path => fileURLToPath(new URL(path, import.meta.url)), OUT = at('../checks/design-c/'), DESIGN = normalize(at('../../03-design/ai-studio-design/'));
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const REST = [['0-opening', 0], ['1-slow-ember', .175], ['2-jar-raid', .38], ['3-front-row', .585], ['4-blue-hour', .79], ['5-categories', .985]];
const SECTIONS = [['6-products', '#shop', '#products'], ['7-benefits', '.benefits', '.benefits'], ['8-reviews', '.reviews', '.reviews'], ['9-about', '.about', '.about'], ['9-footer', '.foot', '.site-footer']];
const TOUCH = { isMobile: true, hasTouch: true };

const design = createServer(async (request, response) => {
  const file = join(DESIGN, new URL(request.url, 'http://localhost').pathname.replace(/\/$/, '/index.html'));
  try { if (!file.startsWith(DESIGN.endsWith(sep) ? DESIGN : DESIGN + sep)) throw new Error('outside'); const body = await readFile(file); response.setHeader('Content-Type', TYPES[extname(file)] ?? 'text/plain'); response.end(body); } catch { response.statusCode = 404; response.end(); }
}), site = createSite();
for (const server of [design, site]) await new Promise(done => { server.listen(0, '127.0.0.1', done); });
const URLS = [`http://127.0.0.1:${design.address().port}/`, `http://127.0.0.1:${site.address().port}/design-c/`], browser = await chromium.launch({ channel: 'chrome' }), results = [];
await mkdir(OUT, { recursive: true });

const open = (size, queries = ['', '']) => Promise.all(URLS.map(async (url, i) => {
  const page = await (await browser.newContext({ viewport: { width: size[0], height: size[1] }, ...(size[0] < 860 && TOUCH) })).newPage();
  await page.goto(url + queries[i]); await page.waitForLoadState('networkidle'); await page.waitForTimeout(600);
  return page;
}));
const both = (pages, act) => Promise.all(pages.map(act));
const save = async (size, name, pages) => { const [a, b] = await both(pages, page => page.screenshot({ scale: 'css' })); results.push(await sideBySide(OUT, `${size[0]}x${size[1]}-${name}`, a, b)); };
const close = pages => both(pages, page => page.context().close());
const film = (pages, share) => both(pages, async page => { await page.evaluate(s => { const f = document.querySelector('.film'); scrollTo({ top: s * (f.offsetHeight - innerHeight), behavior: 'instant' }); }, share); await page.waitForTimeout(3000); });

for (const size of [[320, 568], [375, 667], [390, 844], [768, 1024], [1440, 900]]) {
  const pages = await open(size);
  for (const [name, share] of REST) { if (![390, 1440].includes(size[0]) && /1|3/.test(name[0])) continue; await film(pages, share); await save(size, name, pages); }
  await close(pages);
}
{ const size = [667, 375], pages = await open(size); await save(size, '0-still-opening', pages); await both(pages, async (page, i) => { await page.locator(['.card', '.film-card'][i]).first().evaluate(e => e.scrollIntoView({ block: 'start', behavior: 'instant' })); await page.waitForTimeout(500); }); await save(size, '1-still-card', pages); await close(pages); }

for (const size of [[390, 844], [1440, 900]]) {
  const pages = await open(size);
  for (const [name, ...selectors] of SECTIONS) {
    await both(pages, async (page, i) => { await page.locator(selectors[i]).evaluate(e => scrollTo({ top: e.getBoundingClientRect().top + scrollY, behavior: 'instant' })); await page.waitForTimeout(1200); });
    await save(size, name, pages);
  }
  await both(pages, page => page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))); await pages[0].waitForTimeout(1200); await save(size, '9-end', pages);
  await film(pages, .38);
  await pages[0].locator('.card .btn').nth(1).click(); await pages[1].locator('.film-card .add-button').nth(1).click(); await pages[0].waitForTimeout(700); await save(size, 'state-added', pages);
  await pages[0].locator('header.nav button').last().click(); await pages[1].click('.cart-button'); await pages[0].waitForTimeout(700); await save(size, 'state-cart', pages);
  await close(pages);
  for (const [name, a, b] of [['state-loading', '?state=loading', '?state=products-loading'], ['state-error', '?state=error', '?state=products-error']]) { const states = await open(size, [a, b]); await both(states, async (page, i) => { await page.locator(SECTIONS[0][i + 1]).evaluate(e => e.scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(700); }); await save(size, name, states); await close(states); }
}
await browser.close(); for (const server of [design, site]) { server.close(); server.closeAllConnections(); }
await writeFile(`${OUT}comparison.txt`, `Compared with 03-design/ai-studio-design/index.html\nEach picture: design, build, difference\n\n${results.join('\n')}\n`);
console.log(results.join('\n'));
