/* Design C: whatever happens to the window, the words or the page, the visitor goes on looking at the same thing (PRD C01.6).
   Tried in the film and further down the page, at six window sizes. */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { filmState, showsAt, toShare, useSite } from './helpers.mjs';

const site = useSite(), C = '/design-c/';
const SIZES = [[320, 568], [375, 667], [390, 844], [768, 1024], [1024, 768], [1440, 900]];
const FILM = { 'the opening': 0, 'the first best seller': .18, 'the third best seller': .6, 'the fourth best seller': .8, 'the categories': .985 };
/* Further down: something at the reading line, one third from the top. How far from that line it may be afterwards, in pixels */
const BELOW = { 'a shelf': '.shelf:nth-of-type(2) h3', 'a card': '#energy-drinks .product-card:nth-child(3) .product-card__name', 'a benefit': '.benefits li:nth-child(2) h3', 'a review': '.review:nth-child(2) blockquote', 'the newsletter': '.newsletter h2' };

const buy = page => page.evaluate(() => { document.querySelector('.film-card .add-button').click(); });
const menu = async page => { if (await page.locator('.menu-button').isVisible()) for (let i = 0; i < 2; i += 1) { await page.evaluate(() => document.querySelector('.menu-button').click()); await page.waitForTimeout(300); } };
const cart = async page => { await page.evaluate(() => document.querySelector('.cart-button').click()); await page.waitForTimeout(350); await page.keyboard.press('Escape'); await page.waitForTimeout(350); };
const turn = async (page, { width, height }) => { await page.setViewportSize({ width: height, height: width }); await page.waitForTimeout(400); await page.setViewportSize({ width, height }); await page.waitForTimeout(400); };
const reload = async page => { await page.waitForTimeout(250); await page.reload(); await page.waitForTimeout(600); };
const EVENTS = {
  'a reload': reload,
  'the back button': async page => { await page.waitForTimeout(250); await page.goto(`${site.url}/nope`); await page.goBack(); await page.waitForTimeout(600); },
  'a shorter and narrower window': async (page, { width, height }) => { await page.setViewportSize({ width: width - (width > 320 ? 14 : 0), height: Math.max(560, height - 90) }); await page.waitForTimeout(400); },
  'turning the device and back': turn,
  'a slightly larger text size': async page => { await (await page.context().newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: 18, fixed: 18 } }); await page.waitForTimeout(500); },
  'double text size': async page => { await (await page.context().newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 32 } }); await page.waitForTimeout(500); },
  'the menu and the cart, with something in it': async page => { await buy(page); await page.waitForTimeout(100); await menu(page); await cart(page); },
  'buying, the menu, turning and a reload': async (page, size) => { await buy(page); await page.waitForTimeout(100); await menu(page); await turn(page, size); await reload(page); await menu(page); },
};

describe('design C keeps the place', () => {
  for (const [name, happen] of Object.entries(EVENTS)) {
    it(`in the film, after ${name}`, async t => {
      for (const [width, height] of SIZES) {
        await Promise.all(Object.entries(FILM).map(async ([place, share]) => {
          const page = await site.open(t, { path: C, width, height }), label = `${width} px, ${place}`;
          await toShare(page, share, 1500);
          const before = await filmState(page);
          assert.equal(before.shows, showsAt(share), `${label}, before: ${JSON.stringify(before)}`);
          await happen(page, { width, height });
          const after = await filmState(page);
          assert.equal(after.shows, before.shows, `${label}: ${JSON.stringify({ before, after })}`);
          if (after.isFilm) assert.ok(Math.abs(after.share - before.share) < .02, `${label}: ${JSON.stringify({ before, after })}`);
          assert.deepEqual(page.problems.filter(p => !p.includes('404')), []);
          await page.context().close();
        }));
      }
    });

    it(`further down, after ${name}`, async t => {
      for (const [width, height] of SIZES) {
        await Promise.all(Object.entries(BELOW).map(async ([place, selector]) => {
          const page = await site.open(t, { path: C, width, height }), label = `${width} px, ${place}`;
          /* cards stand side by side; with much larger text fewer fit in a row, and the first of the row keeps its place */
          const where = () => page.locator(selector).evaluate((e, whole) => { const r = (whole ? e.closest('.shelf') ?? e : e).getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), line: Math.round(innerHeight / 3), window: innerHeight }; }, name === 'double text size');
          await page.locator(selector).evaluate(e => scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight / 3 + 8, behavior: 'instant' })); await page.waitForTimeout(500);
          await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished)));   /* the parts move in */
          const before = await where();
          await happen(page, { width, height });
          const after = await where();
          if (/reload|back|cart/.test(name) && !name.includes('turning')) assert.ok(Math.abs(after.top - before.top) <= 2, `${label}: ${JSON.stringify({ before, after })}`);
          else assert.ok(after.top < after.window && after.bottom > 0, `${label} is no longer on the screen: ${JSON.stringify({ before, after })}`);
          await page.context().close();
        }));
      }
    });
  }

  it('when the fonts arrive after scrolling', async t => {
    for (const [width, height] of SIZES) {
      for (const share of [.18, .6, .985]) {
        let isHeld = true; const held = [], page = await site.open(t, { path: C, width, height, settle: false, prepare: p => p.route('**/*.woff2', route => (isHeld ? held.push(route) : route.continue())) });
        await page.locator('html.is-ready').waitFor({ state: 'attached' }); await toShare(page, share, 300);
        isHeld = false; await Promise.all(held.map(route => route.continue()));
        await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1500);
        const now = await filmState(page);
        assert.equal(now.shows, showsAt(share), `${width} px at ${share}: ${JSON.stringify(now)}`);
        await page.context().close();
      }
    }
  });

  it('after a reload with a section in the address, and each section still opens on a new visit', async t => {
    await Promise.all([[390, 844], [1440, 900]].map(async ([width, height]) => {
      const page = await site.open(t, { path: C, width, height }), y = () => page.evaluate(() => Math.round(scrollY));
      if (width < 860) await page.click('.menu-button');
      await page.locator('.site-nav').getByRole('link', { name: 'Benefits' }).click(); await page.waitForTimeout(300);
      const benefits = await y(), end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      for (const target of [40, 900, 2500, benefits - 900, benefits, benefits + 700, end]) {
        await page.evaluate(top => scrollTo(0, top), target); await page.waitForTimeout(400);
        await page.reload(); await page.waitForTimeout(600);
        assert.ok(page.url().endsWith('#benefits'));
        assert.ok(Math.abs(await y() - target) <= 2, `${width} px: ${target} became ${await y()}`);
      }
      for (const id of ['products', 'benefits', 'reviews', 'about', 'snacks', 'protein-bars', 'energy-drinks']) {
        const visit = await site.open(t, { path: `${C}#${id}`, width, height }); await visit.waitForTimeout(500);
        const gap = await visit.evaluate(s => document.querySelector(`#${s} :is(h2, h3)`).getBoundingClientRect().top - document.querySelector('.site-header__bar').getBoundingClientRect().bottom, id);
        assert.ok(gap >= 0 && gap <= 130, `${width} px: a new visit to #${id} stops ${gap} px below the Header`);
        await visit.context().close();
      }
      const visit = await site.open(t, { path: `${C}#best-sellers`, width, height }); await visit.waitForTimeout(1500);
      assert.equal((await filmState(visit)).shows, showsAt(.18));
    }));
  });

  /* The page can come back with other parts than it was left with: a message instead of the shelves, no reviews, one shelf less */
  describe('when the page comes back in another state', () => {
    const PLACES = { products: '.products h2', notice: '.notice', card: '#energy-drinks .product-card:nth-child(3)', benefits: '.benefits li:nth-child(2)', reviews: '.review:nth-child(2)', about: '.about', footer: '.site-footer' };
    const sectionOf = { notice: 'products', card: 'products' };
    /* The section at the reading line, and how far its heading is below the Header */
    const where = page => page.evaluate(() => {
      const line = innerHeight / 3, all = [...document.querySelectorAll('.film, .products, .benefits, .reviews, .about, .site-footer')], e = all.findLast(x => x.getBoundingClientRect().top <= line + 1);
      return { section: e.className.replace('site-', '').split(' ')[0], start: Math.round(e.querySelector('h1, h2').getBoundingClientRect().top - document.querySelector('.site-header__bar').getBoundingClientRect().bottom) };
    });
    const leaveAndReturn = { 'a reload': page => page.reload(), 'the back button': async page => { await page.goto(`${site.url}/nope`); await page.goBack(); } };
    for (const [how, happen] of Object.entries(leaveAndReturn)) {
      for (const [first, second] of [[true, false], [false, true], [true, true]]) {
        it(`products ${first ? 'failed' : 'loaded'}, then ${how}, then products ${second ? 'failed' : 'loaded'}`, async t => {
          await Promise.all([[320, 568], [390, 844], [1440, 900]].flatMap(([width, height]) => Object.entries(PLACES).map(async ([place, selector]) => {
            if (first ? place === 'card' : place === 'notice') return;
            let fails = first; const page = await site.open(t, { path: C, width, height, prepare: p => p.route('**/catalog.json', route => (fails ? route.abort() : route.continue())) }), label = `${width} px, ${place}`;
            await page.waitForTimeout(400); if (place === 'notice') { await page.locator('.notice .btn').click(); await page.waitForTimeout(400); }
            await page.locator(selector).evaluate(e => scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight / 3 + 20, behavior: 'instant' })); await page.waitForTimeout(600);
            const before = await where(page); assert.equal(before.section, sectionOf[place] ?? place, label);
            fails = second; await happen(page); await page.waitForTimeout(1000);
            for (let i = 0; i < 8 && (await where(page)).section !== before.section; i += 1) await page.waitForTimeout(500);   /* a busy computer needs longer than a second */
            await page.waitForTimeout(300);   /* and there it stays */
            const after = await where(page); assert.equal(after.section, before.section, `${label}: ${JSON.stringify({ before, after })}`);
            if (['notice', 'card'].includes(place) && first !== second) assert.ok(after.start >= 0 && after.start < 140, `${label}, the heading shows: ${JSON.stringify(after)}`);
            if (place === 'products') assert.ok(Math.abs(after.start - before.start) <= 3, `${label}: ${JSON.stringify({ before, after })}`);
            await page.context().close();
          })));
        });
      }
    }
    it('reviews, shelves and the still version', async t => {
      for (const [from, to, selector, want, reducedMotion] of [
        ['', 'reviews-none', '.review:nth-child(2)', 'about'], ['reviews-none', '', '.about', 'about'], ['', 'reviews-loading', '.review:nth-child(3)', 'reviews'], ['reviews-loading', '', '.review:nth-child(2)', 'reviews'],
        ['products-empty', '', '#energy-drinks .product-card:nth-child(2)', 'products'], ['', 'products-empty', '#snacks .product-card:nth-child(2)', 'products'], ['products-error', '', '.reviews h2', 'reviews', 'reduce'], ['', 'products-error', '.reviews h2', 'reviews', 'reduce'],
      ]) {
        const page = await site.open(t, { path: `${C}?state=${from}`, width: 390, height: 844, reducedMotion }), label = `${from || 'ordinary'} to ${to || 'ordinary'}`; await page.waitForTimeout(400);
        await page.locator(selector).evaluate(e => scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight / 3 + 20, behavior: 'instant' })); await page.waitForTimeout(600);
        const place = await page.evaluate(() => history.state);
        /* the same history entry, in the other state: a change of the address itself would make a new one */
        await page.evaluate(query => { const { place: kept } = history.state; addEventListener('pagehide', () => history.replaceState({ place: kept }, '')); history.replaceState(history.state, '', query); }, `?state=${to}`);
        await page.reload(); await page.waitForTimeout(1000);
        const now = await where(page); assert.equal(now.section, want, `${label}: ${JSON.stringify({ place, now })}`);
        if (selector.startsWith('#energy')) assert.ok(await page.locator(selector).evaluate(e => Math.abs(e.getBoundingClientRect().top - innerHeight / 3 + 20) <= 3), `${label}: the same card`);
        await page.context().close();
      }
    });
  });

  it('a place saved by someone else in the browser history is checked before it is used', async t => {
    for (const place of [{ share: 1e9 }, { share: 'x' }, { spot: -1, share: .5 }, { spot: 1e6, share: .5 }, { part: 99 }, { spot: 'body', share: 0 }, 7, null, { share: null }, [1, 2],
      { spot: 3, share: .5 }, { section: 'body', item: '', share: .5 }, { section: '__proto__', item: '', share: .5 }, { section: ['products'], item: '', share: .5 }, { section: 'products', item: '"],*{}<img src=x onerror=alert(1)>', share: .5 }, { section: 'products', item: 'x'.repeat(1e6), share: .5 }, { section: 'products', item: 'no-such-card', share: 1e9 }]) {
      const page = await site.open(t, { path: C }); await toShare(page, .6, 1000);
      await page.evaluate(p => { addEventListener('pagehide', () => history.replaceState({ place: p }, '')); }, place);
      await page.reload(); await page.waitForTimeout(600);
      const now = await filmState(page);
      assert.deepEqual(page.problems, [], JSON.stringify(place));
      assert.ok(now.shows, `${JSON.stringify(place)}: ${JSON.stringify(now)}`);
      await page.context().close();
    }
  });
});
