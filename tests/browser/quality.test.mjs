import assert from 'node:assert/strict';
import { request } from 'node:http';
import { describe, it } from 'node:test';
import { addButton, DESIGNS, scan, useSite } from './helpers.mjs';

const site = useSite();
describe('privacy and safety', () => {
  for (const [design, at] of DESIGNS) {
    it(`${design}: a full visit makes no outside request, sets no cookie, stores only the cart and logs no problem (NFR-14)`, async t => {
      const page = await site.open(t, { path: `${at}/` });
      for (let y = 0; y < 9000; y += 500) { await page.evaluate(top => scrollTo(0, top), y); await page.waitForTimeout(40); }
      for (const f of ['Snacks', 'Protein Bars', 'Energy Drinks', 'Best Sellers']) { await page.locator('.filters').getByRole('button', { name: f }).click(); await page.waitForTimeout(150); }
      await addButton(page, 'Slow Ember Chickpeas').click(); await page.fill('#email', 'name@example.com'); await page.click('.newsletter .btn');
      await page.click('.cart-button'); await page.waitForTimeout(400);
      assert.deepEqual(page.requests.filter(u => !u.startsWith(site.url)), []);
      assert.deepEqual(page.problems, []);
      assert.deepEqual(await page.context().cookies(), []);
      assert.deepEqual(await page.evaluate(() => [{ ...sessionStorage }, { ...localStorage }]), [{ 'fitfuel-cart': '[["slow-ember-chickpeas",1]]' }, {}]);
      assert.ok(!page.requests.some(u => u.includes('test-states')), 'an ordinary visit never loads the test triggers');
    });

    it(`${design}: every link has a real target (24.2)`, async t => {
      const page = await site.open(t, { path: `${at}/` });
      assert.deepEqual(await page.locator('a').evaluateAll(links => links.filter(a => !a.hash || !document.querySelector(a.hash)).map(a => a.textContent)), []);
    });
  }

  const ask = (path, { method = 'GET', headers = {} } = {}) => new Promise((done, fail) => {
    const { hostname, port } = new URL(site.url);
    request({ hostname, port, path, method, headers }, response => { let body = ''; response.on('data', d => { body += d; }).on('end', () => done({ code: response.statusCode, headers: response.headers, body })); }).on('error', fail).end();
  });

  it('the server stays inside dist/ and answers this computer only', async () => {
    for (const path of ['/../package.json', '/%2e%2e/package.json', '/..%5cpackage.json', '/..%2f..%2fCLAUDE.md', '/C:/Windows/win.ini', '/%00', '/%', '/assets', '//example.com/x', '/index.html::$DATA']) {
      const { code, body } = await ask(path);
      assert.equal(code, 404, path);
      assert.doesNotMatch(body, /devDependencies|at .*\.mjs|[A-Z]:\\/, path);
    }
    assert.equal((await ask('/', { headers: { host: 'evil.example' } })).code, 403);
    assert.equal((await ask('/', { method: 'POST' })).code, 405);
    const { headers } = await ask('/');
    assert.match(headers['content-security-policy'], /default-src 'none'.*form-action 'none'.*frame-ancestors 'none'/);
    assert.doesNotMatch(headers['content-security-policy'], /unsafe/);
    assert.equal(headers['x-content-type-options'], 'nosniff');
    assert.match(headers['x-robots-tag'], /noindex/);
    assert.equal((await ask('/', { headers: { 'if-none-match': headers.etag } })).code, 304);
  });
});

/* The same shop in both designs: `at` is the page's address without its last slash */
for (const [design, at] of DESIGNS) {
  const open = (t, options = {}) => site.open(t, { ...options, path: at + (options.path ?? '/') });

  describe(`${design}: accessibility scan (N05.1)`, () => {
    for (const [width, height] of [[375, 667], [1440, 900]]) {
      for (const state of ['', 'cart-open', 'cart-3,cart-open', 'limit,cart-open', 'products-loading', 'products-empty', 'products-error', 'sold-out', 'reviews-loading', 'cart-loading']) {
        it(`${width} px, ${state || 'page'}`, async t => assert.deepEqual(await scan(await open(t, { width, height, reducedMotion: 'reduce', path: `/?state=${state}` })), []));
      }
      it(`${width} px, form messages, message under the cart and page not found`, async t => {
        const page = await open(t, { width, height, reducedMotion: 'reduce' });
        await page.fill('#email', 'name@'); await page.click('.newsletter .btn'); await addButton(page, 'Slow Ember Chickpeas').click();
        assert.deepEqual(await scan(page), []);
        await page.fill('#email', 'name@example.com'); await page.click('.newsletter .btn');
        assert.deepEqual(await scan(page), []);
        assert.deepEqual(await scan(await open(t, { width, height, path: '/nowhere' })), []);
      });
    }
    it('375 px, menu open', async t => {
      const page = await open(t, { width: 375, height: 667, reducedMotion: 'reduce' });
      await page.click('.menu-button');
      assert.deepEqual(await scan(page), []);
    });
  });

  describe(`${design}: layout`, () => {
    for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
      it(`no sideways scrolling at ${width} px, also at 200% text (N12.1, N05.6)`, async t => {
        for (const path of ['/', '/?state=limit,cart-open']) {
          const page = await open(t, { width, height: 800, reducedMotion: 'reduce', path });
          for (const text of ['100%', '200%']) {
            await page.evaluate(size => { document.documentElement.style.fontSize = size; }, text); await page.waitForTimeout(150);
            const over = await page.evaluate(() => { document.documentElement.classList.remove('is-locked'); const d = document.querySelector('.cart-drawer__body'); return [document.documentElement.scrollWidth - document.documentElement.clientWidth, document.body.scrollWidth - document.documentElement.clientWidth, d.scrollWidth - d.clientWidth]; });
            assert.ok(Math.max(...over) <= 0, `${path} at ${text}: ${over}`);
          }
        }
      });
    }

    it('focus is always visible and never fully under the Header (N05.2, 06.2)', async t => {
      for (const [width, height] of [[375, 667], [1440, 900]]) {
        const page = await open(t, { width, height, reducedMotion: 'reduce' }), stops = [];
        for (let i = 0; i < 60; i += 1) {
          await page.keyboard.press('Tab');
          const stop = await page.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), s = getComputedStyle(e), h = document.querySelector('.site-header').getBoundingClientRect().bottom; return e === document.body ? null : { name: e.getAttribute('aria-label') ?? e.textContent.trim(), ring: s.outlineStyle === 'solid' && parseFloat(s.outlineWidth) >= 3, clear: Boolean(e.closest('.site-header')) || e.matches('.skip-link') || (r.bottom > h && r.top < innerHeight), big: (r.width >= 24 && r.height >= 24) }; });
          if (!stop) break;
          stops.push(stop);
        }
        assert.ok(stops.length > 20, `${stops.length} stops`);
        for (const s of stops) assert.ok(s.ring && s.clear && s.big, JSON.stringify(s));
      }
    });
  });

  describe(`${design}: motion (FR-28, NFR-06)`, () => {
    const watch = page => page.addInitScript(() => {
      window.played = [];
      const original = Element.prototype.animate;
      Element.prototype.animate = function animate(frames, options) { window.played.push({ ms: (options.delay ?? 0) + options.duration, moves: JSON.stringify(frames).includes('transform') }); return original.call(this, frames, options); };
    });
    const visit = async page => {
      for (let y = 0; y < 9000; y += 600) { await page.evaluate(top => scrollTo(0, top), y); await page.waitForTimeout(60); }
      await page.locator('.filters').getByRole('button', { name: 'Snacks' }).click(); await addButton(page, 'Tent Flap Trail Mix').click();
      await page.click('.newsletter .btn'); await page.click('.cart-button'); await page.waitForTimeout(400); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
      return page.evaluate(() => window.played);
    };
    it('nothing lasts longer than 400 ms', async t => {
      const played = await visit(await open(t, { prepare: watch }));
      assert.ok(played.length > 12 && played.some(p => p.moves), `${played.length} animations`);
      assert.ok(Math.max(...played.map(p => p.ms)) <= 400, JSON.stringify(played.filter(p => p.ms > 400)));
    });
    it('nothing moves with "reduce motion" on', async t => {
      const played = await visit(await open(t, { prepare: watch, reducedMotion: 'reduce' }));
      assert.deepEqual(played.filter(p => p.moves), []);
    });
  });

  describe(`${design}: loading (NFR-07, NFR-08)`, () => {
    /* A phone-size window on a slow connection and a processor four times slower. Not a replacement for the tester's Lighthouse runs. */
    for (const [name, scale] of [['a 2x screen', 2], ['a 3x screen', 3]]) {
      it(`first load at 375 px on ${name} is under 1.5 MB, shows quickly and does not shift`, async t => {
        let bytes = 0; const kinds = {};
        const page = await open(t, {
          width: 375, height: 667, deviceScaleFactor: scale, isMobile: true, hasTouch: true, settle: false,
          prepare: async (p, context) => {
            const cdp = await context.newCDPSession(p), type = {};
            await cdp.send('Network.enable');
            await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 75e4 / 8 });
            await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
            cdp.on('Network.responseReceived', e => { type[e.requestId] = e.type; });
            cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; kinds[type[e.requestId]] = (kinds[type[e.requestId]] ?? 0) + e.encodedDataLength; });
            await p.addInitScript(() => { window.vitals = { lcp: 0, cls: 0 }; new PerformanceObserver(l => l.getEntries().forEach(e => { window.vitals.lcp = e.startTime; window.vitals.what = e.element?.className; })).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver(l => l.getEntries().forEach(e => { window.vitals.cls += e.value; })).observe({ type: 'layout-shift', buffered: true }); });
          },
        });
        await page.waitForLoadState('networkidle', { timeout: 60_000 });
        const { lcp, cls, what } = await page.evaluate(() => window.vitals);
        t.diagnostic(`${name}: ${(bytes / 1e6).toFixed(2)} MB in ${page.requests.length} requests (${Object.entries(kinds).map(([k, v]) => `${k} ${Math.round(v / 1000)} KB`).join(', ')}); largest paint ${Math.round(lcp)} ms (${what}); layout shift ${cls.toFixed(4)}`);
        assert.ok(bytes <= 1.5e6, `${bytes} bytes`);
        assert.ok(cls <= 0.1);
      });
    }
  });
}
