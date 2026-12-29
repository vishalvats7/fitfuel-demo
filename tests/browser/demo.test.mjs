/* The public practice demo, served the way GitHub Pages does it: plain files in a folder of any name, no headers of ours, and 404.html
   for every address that does not exist. Run `npm run build:demo` first. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { cartName, filmState, scan, showsAt } from './helpers.mjs';

const DEMO = fileURLToPath(new URL('../../github-demo/', import.meta.url)), FOLDER = '/fitfuel-demo/';
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const serve = async folder => {
  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost'), send = (status, name, body) => { response.writeHead(status, { 'Content-Type': TYPES[extname(name)] ?? 'application/octet-stream' }); response.end(body); };
    if (`${pathname}/` === folder) { response.writeHead(301, { Location: folder }); response.end(); return; }
    const name = pathname.startsWith(folder) ? decodeURIComponent(pathname.slice(folder.length)) || 'index.html' : null;
    try { if (!name || normalize(name).startsWith('..')) throw new Error('outside'); send(200, name, await readFile(join(DEMO, name))); } catch { send(404, '404.html', await readFile(join(DEMO, '404.html'))); }
  });
  await new Promise(done => { server.listen(0, '127.0.0.1', done); });
  return { url: `http://127.0.0.1:${server.address().port}`, close() { server.close(); server.closeAllConnections(); } };
};
const slowPhone = async cdp => { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 562.5, downloadThroughput: 1474.56 * 1024 / 8, uploadThroughput: 675 * 1024 / 8 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); };
const SIZES = [[320, 568], [390, 844], [667, 375], [768, 1024], [1440, 900]];
const TEXT = "Practice project. Products, prices, nutrition and reviews are invented.";

describe('the public demo in the browser', () => {
  let browser, inFolder, atTop;
  before(async () => { browser = await chromium.launch({ channel: 'chrome' }); inFolder = await serve(FOLDER); atTop = await serve('/'); });
  after(async () => { await browser?.close(); inFolder.close(); atTop.close(); });
  const open = async (t, address, { width = 1440, height = 900, ...options } = {}) => {
    const context = await browser.newContext({ viewport: { width, height }, ...options }), page = await context.newPage();
    t.after(() => context.close());
    page.requests = []; page.problems = [];
    page.on('request', r => page.requests.push(r.url())); page.on('response', r => { if (r.status() >= 400) page.problems.push(`${r.status()} ${r.url()}`); });
    page.on('requestfailed', r => { if (r.failure().errorText !== 'net::ERR_ABORTED') page.problems.push(`${r.failure().errorText} ${r.url()}`); });
    page.on('console', m => { if (['error', 'warning'].includes(m.type())) page.problems.push(m.text()); }); page.on('pageerror', e => page.problems.push(e.message));
    await page.goto(address, { waitUntil: 'networkidle' });
    return page;
  };
  const boxes = page => page.evaluate(() => Object.fromEntries(Object.entries({ note: '.demo-note', bar: '.site-header__bar', title: 'h1', button: '.hero .btn', sentence: '.lede p' }).map(([k, s]) => { const { top, bottom, left, right } = document.querySelector(s).getBoundingClientRect(); return [k, { top, bottom, left, right }]; })));
  const toShare = async (page, share) => { await page.evaluate(s => { const film = document.querySelector('.film'); scrollTo({ top: film.offsetTop + s * (film.offsetHeight - document.querySelector('.film__pin').offsetHeight), behavior: 'instant' }); }, share); await page.waitForTimeout(1500); };

  for (const [width, height] of SIZES) {
    it(`the note, the opening, the film, a sale, the form and the menu at ${width} x ${height}`, async t => {
      const page = await open(t, inFolder.url + FOLDER, { width, height }), isFilm = height > 500, b = await boxes(page);
      /* the note: first on the page, whole, at most two lines, above the Header, and nothing of the opening is covered or pushed out */
      assert.equal(await page.locator('.demo-note').textContent(), TEXT); assert.equal(b.note.top, 0);
      assert.ok(await page.locator('.demo-note p').evaluate(e => e.offsetHeight / parseFloat(getComputedStyle(e).lineHeight)) < 2.1);
      assert.ok(b.note.bottom <= b.bar.top && b.bar.bottom <= b.title.top + 1, JSON.stringify(b)); assert.ok(b.button.bottom <= height && b.sentence.bottom <= height && b.button.right <= width, JSON.stringify(b.button));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.equal((await filmState(page)).isFilm, isFilm);
      /* the four stops: the Header is back in its usual place and clear of the card's words */
      if (isFilm) for (const share of [.18, .39, .6, .8, .985]) {
        await toShare(page, share); assert.equal((await filmState(page)).shows, showsAt(share));
        const { bar, top } = await page.evaluate(() => ({ bar: document.querySelector('.site-header__bar').getBoundingClientRect(), top: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-gap')) })); assert.ok(Math.abs(bar.top - top) < 1);
        assert.ok(await page.evaluate(() => { const bar = document.querySelector('.site-header__bar').getBoundingClientRect().bottom; return [...document.querySelectorAll('.film-card')].filter(c => { const r = c.getBoundingClientRect(); return r.left < innerWidth - 2 && r.right > 2 && r.top < innerHeight - 2; }).every(c => c.querySelector('h3').getBoundingClientRect().top >= bar); }));
      }
      /* the categories and the menu's links stop clear of the Header */
      for (const name of ['Snacks', 'Protein Bars', 'Energy Drinks']) {
        if (isFilm) await toShare(page, .985); else await page.locator('.choose').scrollIntoViewIfNeeded();
        await page.locator('.choose a', { hasText: name }).click(); await page.waitForTimeout(1500);
        const [top, bar] = await page.evaluate(() => [document.activeElement.getBoundingClientRect().top, document.querySelector('.site-header__bar').getBoundingClientRect().bottom]);
        assert.equal(await page.evaluate(() => document.activeElement.textContent), name); assert.ok(top >= bar && top < height * .6, `${name}: ${top}, Header ends at ${bar}`);
      }
      /* the sale */
      await page.getByRole('button', { name: 'Add to Cart, Bakery Window' }).click(); assert.equal(await cartName(page), 'Cart, 1 item');
      await page.waitForTimeout(200); await page.click('.cart-button'); await page.waitForTimeout(500);
      assert.equal(await page.locator('.cart-drawer__end p').last().textContent(), "This is a practice project, so there's no checkout.");
      assert.ok(await page.locator('.cart-line img').evaluate(async e => { await e.decode(); return e.naturalWidth > 0; }));
      await page.keyboard.press('Escape'); await page.waitForTimeout(400);
      /* the form: nothing is sent */
      const sent = page.requests.length; await page.fill('#email', 'name@example.com'); await page.click('.newsletter .btn'); await page.waitForTimeout(300);
      assert.equal(await page.locator('.newsletter__message').textContent(), "The form works. Your address wasn't sent or saved, and you're not signed up."); assert.ok(page.requests.slice(sent).every(u => !u.includes('example.com')));
      /* the menu, opened at the very top, where the note holds it lower */
      await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(400);
      if (await page.locator('.menu-button').isVisible()) { await page.click('.menu-button'); await page.waitForTimeout(400); assert.ok((await page.locator('.site-nav').boundingBox()).y + (await page.locator('.site-nav').boundingBox()).height <= height); }
      await page.locator('.site-nav a', { hasText: 'Reviews' }).click(); await page.waitForTimeout(1500);
      assert.ok(await page.evaluate(() => document.querySelector('.reviews h2').getBoundingClientRect().top >= document.querySelector('.site-header__bar').getBoundingClientRect().bottom));
      for (let y = 0; y < await page.evaluate(() => document.documentElement.scrollHeight); y += height) { await page.evaluate(top => scrollTo({ top, behavior: 'instant' }), y); await page.waitForTimeout(60); }
      await page.waitForLoadState('networkidle');
      assert.deepEqual(await page.locator('img').evaluateAll(list => list.filter(i => i.offsetWidth && (!i.complete || !i.naturalWidth)).map(i => i.src)), []);
      assert.deepEqual(page.problems, []); assert.deepEqual(page.requests.filter(u => !u.startsWith(inFolder.url + FOLDER)), []); assert.deepEqual(await page.context().cookies(), []);
      assert.ok(!page.requests.some(u => u.includes('test-states')));
    });
  }

  it('a reload and the back button keep the place, and at the very top the note stays in sight', async t => {
    for (const [width, height] of [[390, 844], [1440, 900]]) {
      const page = await open(t, inFolder.url + FOLDER, { width, height }), there = () => page.evaluate(() => { const at = document.elementsFromPoint(innerWidth / 2, innerHeight / 3 + 4).map(e => e.closest('section, footer')).find(Boolean); return at?.id || at?.className; });
      await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(300); assert.equal(await page.evaluate(() => scrollY), 0, 'the note is still there after a reload');
      for (const selector of ['#products', '#reviews', '#about']) {
        await page.locator(selector).evaluate(e => e.scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(700); const before = await there();
        await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(500); assert.equal(await there(), before, `reload, ${selector}`);
        await page.goto(`${inFolder.url}${FOLDER}nope`); await page.goBack({ waitUntil: 'networkidle' }); await page.waitForTimeout(500); assert.equal(await there(), before, `back, ${selector}`);
      }
      await toShare(page, .39); await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(1500); assert.equal((await filmState(page)).shows, showsAt(.39));
      await page.locator('.site-header .logo').click(); await page.waitForTimeout(1800); assert.equal(await page.evaluate(() => document.querySelector('.demo-note').getBoundingClientRect().top), 0);
      await page.context().close();
    }
  });
  it('Tab goes from the top to the end without anything covered', async t => {
    for (const [width, height] of [[320, 568], [1440, 900]]) {
      const page = await open(t, inFolder.url + FOLDER, { width, height }), covered = [];
      for (let i = 0, last = ''; i < 60 && last !== 'FitFuel, back to top, end'; i += 1) {
        await page.keyboard.press('Tab'); await page.waitForTimeout(700);
        const [name, isClear, isEnd] = await page.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), bar = document.querySelector('.site-header__bar').getBoundingClientRect(); return [e.getAttribute('aria-label') ?? e.textContent, Boolean(e.closest('.site-header, .skip-link')) || (r.top >= bar.bottom - 1 && r.bottom <= innerHeight + 1), Boolean(e.closest('.demo-footer'))]; });
        if (!isClear) covered.push(name); if (isEnd) last = 'FitFuel, back to top, end';
        if (i === 59) assert.fail('the end was not reached');
      }
      assert.deepEqual(covered, [], `${width}`); await page.context().close();
    }
  });
  it('Page not found works one and three folders deep, in a folder and at the top of a site, and leads back to the demo', async t => {
    for (const [site, base] of [[inFolder, FOLDER], [atTop, '/']]) for (const deep of ['nope', 'a/b/nope', 'a/b/']) {
      const page = await open(t, site.url + base + deep); await page.waitForTimeout(200);
      assert.equal(await page.locator('h1').textContent(), 'Page not found.'); assert.ok(await page.locator('img').evaluate(e => e.naturalWidth > 0)); assert.equal(await page.evaluate(() => document.fonts.check('800 20px Archivo') && [...document.fonts].every(f => f.status === 'loaded')), true);
      assert.deepEqual(page.problems.filter(p => !p.includes('404')), [], 'nothing is blocked by the page\'s own rules');
      await page.click('a'); await page.waitForLoadState('load'); assert.equal(page.url(), site.url + base); assert.equal(await page.title(), 'FitFuel Homepage | Practice Project');
      await page.context().close();
    }
  });
  it('Page not found never leads to a wrong page: no button without JavaScript, or when the demo cannot be found', async t => {
    for (const deep of ['nope', 'a/b/nope']) {
      const page = await open(t, inFolder.url + FOLDER + deep, { javaScriptEnabled: false });
      assert.ok(await page.locator('h1').isVisible() && await page.locator('main p').isVisible(), deep); assert.equal(await page.locator('a[href], a:visible, button:visible').count(), 0, deep); await page.context().close();
    }
    const page = await open(t, 'about:blank'); await page.route('**/icon.png', route => route.abort()); await page.goto(`${inFolder.url + FOLDER}a/nope`, { waitUntil: 'networkidle' });
    assert.ok(await page.locator('h1').isVisible()); assert.equal(await page.locator('a[href], a:visible').count(), 0);
  });
  it('keeps the cart under a name of its own, because all pages of one GitHub account share the browser\'s storage (D04.5)', async t => {
    const context = await browser.newContext(), page = await context.newPage(); t.after(() => context.close());
    await page.goto(inFolder.url + FOLDER); await page.evaluate(() => sessionStorage.setItem('fitfuel-cart', '[["bakery-window-protein-bar",3]]')); await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await cartName(page), 'Cart', 'the cart of another page is not read');
    await page.getByRole('button', { name: 'Add to Cart, Bakery Window' }).click(); await page.waitForTimeout(200);
    assert.deepEqual(await page.evaluate(() => ({ ...sessionStorage })), { 'fitfuel-cart': '[["bakery-window-protein-bar",3]]', 'fitfuel-demo-cart': '[["bakery-window-protein-bar",1]]' });
    await page.reload({ waitUntil: 'networkidle' }); assert.equal(await cartName(page), 'Cart, 1 item');
  });
  it('a slow phone connection: the words and the gym picture show within 2.5 seconds, nothing moves, and the page never stops answering for long (D08.1, N07.2, N07.3)', async t => {
    for (const [width, height, deviceScaleFactor] of [[375, 667, 2], [412, 823, 1.75]]) {
      const runs = [];
      for (let i = 0; i < 5; i += 1) {
        const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, isMobile: true, hasTouch: true }), page = await context.newPage(), cdp = await context.newCDPSession(page);
        await slowPhone(cdp); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
        await page.addInitScript(() => {
          /* Chrome does not always count the picture as the largest part, so it is timed by itself too */
          new MutationObserver((_, self) => { const gym = document.querySelector('.hero__gym img'); if (gym) { gym.setAttribute('elementtiming', 'gym'); self.disconnect(); } }).observe(document, { childList: true, subtree: true });
          window.cls = 0; const watch = (type, use) => new PerformanceObserver(l => l.getEntries().forEach(use)).observe({ type, buffered: true });
          watch('layout-shift', e => { window.cls += e.value; }); watch('largest-contentful-paint', e => { window.lcp = e.startTime; }); watch('element', e => { window.gym = e.renderTime; });
          window.long = []; watch('longtask', e => window.long.push([e.startTime, e.duration])); watch('paint', e => { window.first ??= e.startTime; }); });
        await page.goto(inFolder.url + FOLDER, { waitUntil: 'load', timeout: 60_000 }); await page.waitForTimeout(2000);
        const run = await page.evaluate(() => ({ blocked: Math.round(window.long.reduce((sum, [at, ms]) => sum + (at + ms > window.first ? Math.max(0, ms - 50) : 0), 0)), cls: window.cls, lcp: Math.round(window.lcp), gym: Math.round(window.gym) })); assert.ok(run.cls < .01, `layout movement ${run.cls}`); runs.push(run); await context.close();
      }
      const blocked = runs.map(r => r.blocked).toSorted((a, b) => a - b); t.diagnostic(`${width} px, blocked: ${blocked.join(', ')} ms`); assert.ok(blocked[2] <= 200, `${width} px, blocked for ${blocked[2]} ms`);
      for (const what of ['lcp', 'gym']) { const times = runs.map(r => r[what]).toSorted((a, b) => a - b); t.diagnostic(`${width} px, ${what === 'gym' ? 'gym picture' : 'largest part'}: ${times.join(', ')} ms`); assert.ok(times[2] <= 2500, `${width} px, ${what}: ${times[2]} ms`); }
    }
  });
  it('a reload on a slow phone shows the right section from the first moment, and a link to a section ends there', async t => {
    /* every section that stands at the reading line from the first paint on */
    const watch = () => { window.seen = []; const look = () => { if (performance.getEntriesByName('first-contentful-paint').length) { const at = [...document.querySelectorAll('.film, .products, .benefits, .reviews, .about, .site-footer')].findLast(e => e.getBoundingClientRect().top <= innerHeight / 3 + 1)?.classList[0]; if (window.seen.at(-1) !== at) window.seen.push(at); } requestAnimationFrame(look); }; look(); };
    for (const [selector, name] of [['.benefits', 'benefits'], ['#reviews', 'reviews'], ['#about', 'about'], ['.site-footer', 'site-footer']]) {
      const page = await open(t, inFolder.url + FOLDER, { width: 390, height: 844, isMobile: true, hasTouch: true });
      await page.locator(selector).first().evaluate(e => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 100, behavior: 'instant' })); await page.waitForTimeout(700);
      await slowPhone(await page.context().newCDPSession(page)); await page.addInitScript(watch); await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1000);
      assert.deepEqual(await page.evaluate(() => window.seen), [name], `reload at ${selector}`); await page.context().close();
    }
    const page = await open(t, 'about:blank', { width: 390, height: 844, isMobile: true, hasTouch: true }); await slowPhone(await page.context().newCDPSession(page)); await page.addInitScript(watch);
    await page.goto(`${inFolder.url}${FOLDER}#reviews`, { waitUntil: 'load' }); await page.waitForTimeout(1000); assert.equal(await page.evaluate(() => window.seen.at(-1)), 'reviews');
  });
  it('a link in the Header leads to its section on a slow line, also when it is pressed before the script has started', async t => {
    for (const [name, selector] of [['Benefits', '#benefits'], ['Reviews', '#reviews'], ['About', '#about']]) {
      const page = await open(t, 'about:blank'); await slowPhone(await page.context().newCDPSession(page)); await page.goto(inFolder.url + FOLDER, { waitUntil: 'commit' });
      await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length); await page.locator('.site-nav a', { hasText: name }).click(); assert.equal(await page.evaluate(() => document.documentElement.classList.contains('is-ready')), false, 'pressed early');
      await page.waitForLoadState('load', { timeout: 60_000 }); await page.waitForTimeout(1500);
      const { top, bar } = await page.locator(selector).evaluate(e => ({ top: (e.querySelector('h2') ?? e).getBoundingClientRect().top, bar: document.querySelector('.site-header__bar').getBoundingClientRect().bottom })); assert.ok(top >= bar && top < bar + 120, `${name}: its heading stands at ${top}`); await page.context().close();
    }
  });
  it('a visitor who scrolls before the script has started stays where they are', async t => {
    for (const [width, height] of [[390, 844], [1440, 900]]) for (const [place, share, more] of [['under half of the note', 0, 20], ['300 px down', 0, 300], ['the second best seller', .39, 0], ['the end of the film, moving out', 1, 350], ['Products', 1, height]]) {
      const page = await open(t, 'about:blank', { width, height }), held = []; await page.route('**/js/demo/main.js', route => { held.push(route); });
      await page.goto(inFolder.url + FOLDER, { waitUntil: 'commit' }); await page.locator('.demo-footer').waitFor({ state: 'attached' }); await page.waitForTimeout(400);
      const before = await page.evaluate(([s, px]) => { const film = document.querySelector('.film'); scrollTo({ top: s * (film.offsetTop + film.offsetHeight - document.querySelector('.film__pin').offsetHeight) + px, behavior: 'instant' }); return Math.round(scrollY); }, [share, more]);
      await page.waitForTimeout(200); await Promise.all(held.map(route => route.continue())); await page.waitForFunction(() => document.documentElement.classList.contains('is-ready')); await page.waitForTimeout(1500);
      const { y, shows } = await filmState(page); assert.ok(Math.abs(y - before) <= 3, `${width} px, ${place}: from ${before} to ${y}`); if (share === .39) assert.equal(shows, showsAt(share));
      assert.deepEqual(page.problems, []); await page.context().close();
    }
  });
  it('a visitor who scrolls early sees the same best seller when the words do not fit the film after all', async t => {
    for (const [width, height] of [[390, 844], [1440, 900]]) {
      const page = await open(t, 'about:blank', { width, height }), held = []; await page.route('**/js/demo/main.js', route => { held.push(route); });
      await page.goto(inFolder.url + FOLDER, { waitUntil: 'commit' }); await page.locator('.demo-footer').waitFor({ state: 'attached' }); await page.waitForTimeout(400);
      await page.evaluate(() => { document.querySelector('h1').style.fontSize = '20px'; }); await toShare(page, .39); await Promise.all(held.map(route => route.continue())); await page.waitForTimeout(1500);
      const { isFilm, shows } = await filmState(page); assert.deepEqual([isFilm, shows], [false, showsAt(.39)], `${width} px`); await page.context().close();
    }
  });
  it('works at the top of a site too, and when the last slash of the folder is left out', async t => {
    for (const address of [`${atTop.url}/`, inFolder.url + FOLDER.slice(0, -1)]) { const page = await open(t, address); assert.equal((await filmState(page)).isFilm, true); assert.deepEqual(page.problems, []); await page.context().close(); }
  });
  it('without JavaScript, the note stands above the Header, and every word and product shows', async t => {
    for (const [width, height] of SIZES) {
      const page = await open(t, inFolder.url + FOLDER, { width, height, javaScriptEnabled: false }), [note, header, title] = await Promise.all(['.demo-note', '.site-header__bar', 'h1'].map(s => page.locator(s).boundingBox()));
      assert.ok(note.y === 0 && header.y >= note.height && title.y >= header.y + header.height, JSON.stringify([width, note, header, title])); assert.equal(await page.locator('.product-card:visible').count(), 12);
      assert.deepEqual(page.problems.filter(p => !/^csp .*\.js$/.test(p)), []);   /* with JavaScript off, Chrome reports every script as refused, on the local site too */ await page.context().close();
    }
  });
  it('has no accessibility problem that the scan can find', async t => {
    for (const [width, height] of [[390, 844], [1440, 900]]) { const page = await open(t, inFolder.url + FOLDER, { width, height }); assert.deepEqual(await scan(page), []); await page.context().close(); }
    assert.deepEqual(await scan(await open(t, `${inFolder.url + FOLDER}nope`)), []);
  });
});
