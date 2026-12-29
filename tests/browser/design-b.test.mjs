/* Design B only: the scroll scene, the Blue Hour moment, the category buttons, the row of cards, and one cart for both designs.
   What the two designs share is tested for both in the other files. */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import sharp from 'sharp';
import { copy } from '../../src/data/copy.js';
import { products } from '../../src/data/products.js';
import { formatMoney } from '../../src/client/money.js';
import { cartName, scan, shownCards, useSite } from './helpers.mjs';

const site = useSite();
const B = '/design-b/', BLUE = products.find(p => p.id === 'blue-hour-energy-drink');
const PHONE = { width: 375, height: 667 }, DESKTOP = { width: 1440, height: 900 };
const WINDOWS = [[320, 568], [360, 740], [375, 667], [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]];
const open = (t, options = {}) => site.open(t, { ...options, path: B + (options.query ?? '') });

/* Scrolls to a share of the scene and waits until it is at rest. Runs in the page. */
const to = async (page, share, wait = 700) => { await page.evaluate(s => { const scene = document.querySelector('.scene'); scrollTo(0, s * (scene.offsetHeight - innerHeight - 36)); }, share); await page.waitForTimeout(wait); };
const place = page => page.evaluate(() => { const scene = document.querySelector('.scene'); return scrollY / (scene.offsetHeight - innerHeight - 36); });
const opacity = (page, selector) => page.locator(selector).evaluate(e => Number(getComputedStyle(e).opacity));
/* The browser's own text size setting */
const largeText = percent => async (page, context) => { await (await context.newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: .16 * percent, fixed: .16 * percent } }); };
const isLive = page => page.locator('.scene').evaluate(e => e.classList.contains('is-live'));
/* What the canvas shows, as a small copy of 72 x 72 colors. Two are the same if no color differs by more than a few steps:
   the browser may switch between two ways of drawing, which round differently. */
const picture = (page, selector = '.scene__view') => page.locator(selector).first().evaluate(canvas => { const small = new OffscreenCanvas(72, 72).getContext('2d'); small.imageSmoothingQuality = 'high'; small.drawImage(canvas, 0, 0, 72, 72); return [...small.getImageData(0, 0, 72, 72).data]; });
const isSame = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 5);

describe('scroll scene (FR-B01)', () => {
  for (const size of [PHONE, DESKTOP]) {
    it(`adds at most 3.5 screens, changes at every stop, and runs backwards the same way at ${size.width} px`, async t => {
      const page = await open(t, size);
      await page.waitForTimeout(1500);
      assert.ok(await isLive(page));
      const extra = await page.evaluate(() => document.querySelector('.scene').offsetHeight / innerHeight - 1);
      assert.ok(extra <= 3.5, `${extra} screens`);
      const down = [], up = [], stops = [0, .06, .12, .18, .25, .32, .39, .5, .62, .7, .75, .8, .86, 1];
      for (const s of stops) { await to(page, s); down.push(await picture(page)); }
      for (const s of stops.toReversed()) { await to(page, s); up.unshift(await picture(page)); }
      down.forEach((shot, i) => { assert.ok(!i || !isSame(shot, down[i - 1]), `nothing new at ${stops[i]}`); assert.ok(isSame(shot, up[i]), `different on the way back at ${stops[i]}`); });
    });

    it(`the tagline is gone before anything printed on the can shows, both ways, at ${size.width} px (B02.5)`, async t => {
      /* The second page never gets the can's picture, so its canvas shows only plain shapes. While the tagline is visible, both must look the same. */
      const page = await open(t, size), plain = await open(t, { ...size, prepare: p => p.route('**/assets/scene/*', r => r.abort()) });
      await page.waitForTimeout(1500); await plain.waitForTimeout(500);
      const shares = Array.from({ length: 16 }, (_, i) => i / 50);
      let sawBoth = 0;
      for (const s of [...shares, ...shares.toReversed()]) {
        await Promise.all([to(page, s), to(plain, s)]);
        const tagline = await opacity(page, '.opening'), hasPrint = !isSame(await picture(page), await picture(plain));
        assert.ok(!(tagline > 0 && hasPrint), `at ${s}: tagline ${tagline}`);
        if (s < .4 && await opacity(page, '.moment') > 0) assert.equal(tagline, 0);
        sawBoth += Number(hasPrint) + Number(tagline > 0);
      }
      assert.ok(sawBoth > 10, 'the test saw both the tagline and the print');
    });
  }

  it('comes to rest within a second, also after a fast scroll (B01.2)', async t => {
    const page = await open(t, DESKTOP);
    await page.waitForTimeout(1500);
    await page.mouse.move(700, 500);
    for (let i = 0; i < 6; i += 1) { await page.mouse.wheel(0, 200); await page.waitForTimeout(20); }
    await page.waitForFunction(() => { const now = scrollY, same = now === window.lastY; window.lastY = now; return same && now > 1000; }, null, { polling: 100 });
    await page.waitForTimeout(1000);
    const rest = await picture(page); await page.waitForTimeout(400);
    assert.ok(isSame(await picture(page), rest));
  });

  it('never holds the page: the mouse wheel, Page Down and touch-size steps all pass through (B01.3, 10.17)', async t => {
    const page = await open(t, DESKTOP), y = () => page.evaluate(() => scrollY), end = await page.locator('.products').evaluate(e => e.offsetTop);
    await page.mouse.move(700, 500);
    let last = 0;
    while (last < end) { await page.mouse.wheel(0, 500); await page.waitForTimeout(150); const now = await y(); assert.ok(now > last, `stuck at ${now}`); last = now; }
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(200);
    await page.keyboard.press('PageDown'); await page.waitForTimeout(500);
    assert.ok(await y() > 500);
  });

  it('the Header links and the first button go straight to their sections from anywhere in the scene (B01.4)', async t => {
    for (const size of [PHONE, DESKTOP]) {
      const page = await open(t, size);
      for (const [link, id] of [['Shop', 'products'], ['Benefits', 'benefits'], ['About', 'about'], ['Reviews', 'reviews']]) {
        await to(page, .5, 300);
        if (size === PHONE) await page.click('.menu-button');
        await page.locator('.site-nav').getByRole('link', { name: link }).click();
        await page.waitForTimeout(150);
        const { top, bar, bottom } = await page.evaluate(s => { const r = document.querySelector(`#${s} h2`).getBoundingClientRect(); return { top: r.top, bottom: r.bottom, bar: document.querySelector('.site-header__bar').getBoundingClientRect().bottom }; }, id);
        assert.ok(top >= bar && bottom <= size.height, `${link}: ${top} under ${bar}`);
      }
      await to(page, 0);
      await page.getByRole('link', { name: 'Shop Best Sellers' }).click();
      await page.waitForTimeout(100);
      assert.ok(Math.abs(await page.locator('.products').evaluate(e => e.getBoundingClientRect().top)) <= 1);
      assert.equal(await page.locator('.filters [aria-pressed=true]').textContent(), 'Best Sellers');
    }
  });

  it('the keyboard brings the page to the moment that shows the control, forwards and backwards (B01.5)', async t => {
    for (const size of [PHONE, DESKTOP]) {
      const page = await open(t, size), names = ['Shop Best Sellers', 'Add to Cart, Blue Hour Energy Drink', 'Snacks', 'Protein Bars', 'Energy Drinks'];
      const check = async name => {
        await page.waitForTimeout(900);
        const seen = await page.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { name: e.getAttribute('aria-label') ?? e.textContent, onTop: e.contains(hit), opacity: Number(getComputedStyle(e.closest('.scene__part')).opacity) }; });
        assert.deepEqual([seen.name, seen.onTop], [name, true], JSON.stringify(seen));
        assert.ok(seen.opacity > .95, `${name}: ${seen.opacity}`);
      };
      await page.locator('.cart-button').focus();
      for (const name of names) { await page.keyboard.press('Tab'); await check(name); }
      await page.keyboard.press('Tab'); await page.waitForTimeout(400);
      assert.ok(await place(page) > 1, 'then on to the products');
      for (const name of names.toReversed()) { await page.keyboard.press('Shift+Tab'); await check(name); }
    }
  });

  it('controls that are not showing cannot be clicked (B01.5)', async t => {
    for (const size of [PHONE, DESKTOP]) {
      const page = await open(t, size), showing = { 0: '.opening .btn', .27: null, .52: '.moment .btn', .72: null, 1: '.pill' };
      for (const [share, expected] of Object.entries(showing)) {
        await to(page, Number(share), 900);
        const clickable = await page.evaluate(() => [...document.querySelectorAll('.scene a, .scene button')].filter(e => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }).map(e => (e.matches('.pill') ? '.pill' : `.${e.closest('.scene__part').classList[1]} .btn`)));
        assert.deepEqual([...new Set(clickable)], expected ? [expected] : [], `at ${share}`);
      }
    }
  });

  for (const [name, options] of [['reduced motion', { ...DESKTOP, reducedMotion: 'reduce' }], ['reduced motion on a phone', { ...PHONE, reducedMotion: 'reduce' }], ['a phone held sideways', { width: 844, height: 390 }]]) {
    it(`${name}: two still screens with every word and control (B01.6)`, async t => {
      const page = await open(t, options);
      await page.waitForTimeout(1000);
      assert.equal(await isLive(page), false);
      const extra = await page.evaluate(() => document.querySelector('.scene').offsetHeight / innerHeight);
      assert.ok(extra < 2.7, `${extra} screens`);
      const [first, last] = [await picture(page), await picture(page, '.scene__view--end')];
      await page.evaluate(() => scrollTo(0, 400)); await page.waitForTimeout(400);
      assert.ok(isSame(await picture(page), first) && isSame(await picture(page, '.scene__view--end'), last), 'nothing moves');
      for (const s of ['.opening h1', '.opening__sentence', '.opening .btn', '.opening__tagline', '.lineup h2', '.pill']) assert.ok(await page.locator(s).first().isVisible(), s);
      assert.equal(await page.locator('.moment').isVisible(), false);
      assert.ok((await shownCards(page)).includes(BLUE.name), 'Blue Hour is in Products');
      await page.locator('.pill').first().click(); await page.waitForTimeout(700);
      assert.equal(await page.locator('.filters [aria-pressed=true]').textContent(), 'Snacks');
    });
  }

  it('switches between the scene and the still screens when the window or the setting changes', async t => {
    const page = await open(t, { width: 844, height: 390 });
    await page.setViewportSize(PHONE); await page.waitForTimeout(300);
    assert.equal(await isLive(page), true);
    await page.emulateMedia({ reducedMotion: 'reduce' }); await page.waitForTimeout(300);
    assert.equal(await isLive(page), false);
    assert.deepEqual(page.problems, []);
  });

  it('a reload returns to the same place, and an address with a section opens there', async t => {
    for (const size of [PHONE, DESKTOP]) {
      const page = await open(t, size);
      for (const y of [900, 1500, 4000]) {
        await page.evaluate(top => scrollTo(0, top), y); await page.waitForTimeout(300);
        await page.reload(); await page.waitForTimeout(900);
        assert.ok(Math.abs(await page.evaluate(() => scrollY) - y) <= 2, `${size.width}: ${y} became ${await page.evaluate(() => scrollY)}`);
      }
      const linked = await open(t, { ...size, query: '#reviews' }); await linked.waitForTimeout(800);
      const top = await linked.locator('#reviews h2').evaluate(e => e.getBoundingClientRect().top);
      assert.ok(top > 68 && top < 200, `${top}`);
    }
  });

  it('the first screen has its heading, sentence and button in view, with no product (07.1)', async t => {
    for (const size of [PHONE, DESKTOP]) {
      const page = await open(t, size);
      for (const s of ['.opening h1', '.opening__sentence', '.opening .btn']) { const r = await page.locator(s).boundingBox(); assert.ok(r.y > 0 && r.y + r.height <= size.height, s); }
    }
  });
});

/* Reads the real pixels behind the words, at the moment that shows them */
describe('words and pictures keep apart (B01.8, N05.4)', () => {
  const behind = (page, part, view = '.scene__view') => page.evaluate(([p, v]) => {
    const canvas = document.querySelector(v), from = canvas.getBoundingClientRect(), scale = canvas.width / from.width, g = canvas.getContext('2d'), range = document.createRange();
    const light = ([r, g2, b]) => [r, g2, b].map(c => c / 255).map(c => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [.2126, .7152, .0722][i], 0);
    const results = [];
    for (const e of document.querySelectorAll(`${p} :is(h1 span, h2, p, li)`)) {
      if (!e.offsetWidth || e.matches('.visually-hidden, li:has(a)') || !e.textContent.trim()) continue;
      range.selectNodeContents(e);
      const ink = light(getComputedStyle(e).color.match(/\d+/g).map(Number));
      for (const r of range.getClientRects()) {
        const d = g.getImageData(Math.floor((r.x - from.x) * scale), Math.floor((r.y - from.y) * scale), Math.max(1, Math.ceil(r.width * scale)), Math.max(1, Math.ceil(r.height * scale))).data;
        let worst = 99;
        for (let i = 0; i < d.length; i += 4) { const back = light([d[i], d[i + 1], d[i + 2]]); worst = Math.min(worst, (Math.max(ink, back) + .05) / (Math.min(ink, back) + .05)); }
        results.push({ text: e.textContent.trim().slice(0, 30), worst: Math.round(worst * 100) / 100 });
      }
    }
    return results;
  }, [part, view]);

  for (const [width, height] of WINDOWS) {
    it(`at ${width} x ${height}, moving and still`, async t => {
      const page = await open(t, { width, height }), still = await open(t, { width, height, reducedMotion: 'reduce' }), lowest = [];
      await page.waitForTimeout(1500); await still.waitForTimeout(800);
      assert.ok(await isLive(page));
      for (const [share, part] of [[0, '.opening'], [.52, '.moment'], [1, '.lineup']]) { await to(page, share, 900); lowest.push(...await behind(page, part)); }
      lowest.push(...await behind(still, '.opening'), ...await behind(still, '.lineup', '.scene__view--end'));
      assert.ok(lowest.length >= 14);
      for (const { text, worst } of lowest) assert.ok(worst >= 4.5, `"${text}" has ${worst}:1`);
      t.diagnostic(`lowest contrast ${Math.min(...lowest.map(l => l.worst))}:1`);
    });
  }

  it('the opening keeps clear of the moon with 200% text and wider spacing', async t => {
    for (const [width, height] of WINDOWS) {
      const page = await open(t, { width, height, bypassCSP: true, prepare: async (p, context) => { await (await context.newCDPSession(p)).send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 32 } }); } });
      await page.waitForTimeout(500);
      for (const { text, worst } of await behind(page, '.opening')) assert.ok(worst >= 4.5, `200% at ${width}: "${text}" has ${worst}:1`);
      const spaced = await open(t, { width, height, bypassCSP: true });
      await spaced.addStyleTag({ content: '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}' }); await spaced.waitForTimeout(500);
      for (const { text, worst } of await behind(spaced, '.opening')) assert.ok(worst >= 4.5, `spacing at ${width}: "${text}" has ${worst}:1`);
      await page.context().close(); await spaced.context().close();
    }
  });

  it('the words at the can and the line-up stay readable with larger text and wider spacing', async t => {
    await Promise.all([[344, 882], [360, 740], [375, 667], [390, 844], [412, 932], [430, 932], [480, 932], [600, 960], [768, 1024], [1440, 900]].map(async ([width, height]) => {
      for (const percent of [125, 150, 175, 200, 'wide']) {
        const page = await open(t, { width, height, bypassCSP: true, prepare: percent === 'wide' ? undefined : largeText(percent) });
        if (percent === 'wide') await page.addStyleTag({ content: '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}' });
        await page.waitForTimeout(1200);
        if (await isLive(page)) {
          for (const [share, part] of [[.52, '.moment'], [1, '.lineup']]) {
            await to(page, share, 700);
            for (const { text, worst } of await behind(page, part)) assert.ok(worst >= 4.5, `${width} px, ${percent}: "${text}" has ${worst}:1`);
          }
        }
        await page.context().close();
      }
    }));
  });

  it('the logo on the large can is exactly #0055FF on the screen (B05.3)', async t => {
    for (const [size, deviceScaleFactor] of [[PHONE, 2], [DESKTOP, 1], [DESKTOP, 2]]) {
      const page = await open(t, { ...size, deviceScaleFactor });
      await page.waitForTimeout(1500); await to(page, .52, 900);
      const { exact, blues } = await page.locator('.scene__view').first().evaluate(canvas => {
        const words = document.querySelector('.moment__words').getBoundingClientRect(), scale = canvas.width / canvas.clientWidth, d = canvas.getContext('2d').getImageData(0, 0, canvas.width, Math.round(canvas.height * .4)).data, count = {};
        for (let i = 0; i < d.length; i += 4) if (d[i + 2] > 240 && d[i] < 12 && d[i + 1] < 100) { const k = [d[i], d[i + 1], d[i + 2]].join(); count[k] = (count[k] ?? 0) + 1; }
        return { exact: count['0,85,255'] ?? 0, blues: Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 3), words, scale };
      });
      assert.ok(exact > 200 && blues[0][0] === '0,85,255', JSON.stringify({ exact, blues }));
    }
  });
});

describe('the Blue Hour moment (FR-B02)', () => {
  it('shows the shared product data, with caffeine at every size (B02.1, B02.2)', async t => {
    for (const [width, height] of WINDOWS) {
      const page = await open(t, { width, height });
      await to(page, .52, 700);
      const shown = await page.locator('.moment').innerText();
      for (const text of [BLUE.category, 'Blue Hour', BLUE.flavor, BLUE.description, '160 mg caffeine per can', formatMoney(BLUE.priceCents), copy.products.add, ...(width >= 768 ? [BLUE.packSize, BLUE.calories] : [])]) assert.ok(shown.includes(text), `${width}: ${text}`);
      assert.equal(await page.locator('.moment h2').textContent(), BLUE.name, 'the full name for screen readers');
    }
  });

  it('adds to the same cart line as the card, with the same message and limit (B02.3)', async t => {
    const page = await open(t, DESKTOP), button = page.locator('.moment__add');
    await to(page, .52);
    await button.click();
    assert.equal(await page.locator('.toast.is-on').textContent(), `${BLUE.name} added to cart.`);
    assert.match(await button.getAttribute('class'), /is-done/);
    assert.equal(await page.evaluate(() => document.activeElement.className.includes('moment__add')), true, 'focus stays');
    await page.locator(`.product-card[data-product="${BLUE.id}"] .add-button`).click();
    assert.equal(await cartName(page), 'Cart, 2 items');
    for (let i = 0; i < 10; i += 1) await button.evaluate(b => b.click());
    assert.equal(await cartName(page), 'Cart, 10 items');
    assert.match(await page.locator('.toast.is-on').textContent(), /^Limit reached/);
    await page.locator('.cart-button').click();
    assert.equal(await page.locator('.cart-line').count(), 1);
  });

  it('works with a filter that hides the Blue Hour card, and before the products are ready', async t => {
    const page = await open(t, { ...DESKTOP, settle: false, prepare: p => p.route('**/catalog.json', async r => { await new Promise(done => { setTimeout(done, 900); }); await r.continue(); }) });
    await page.waitForLoadState('load');
    await page.locator('.filters').getByRole('button', { name: 'Snacks' }).click();
    await page.locator('.moment__add').evaluate(b => b.click());
    await page.waitForFunction(() => document.querySelector('.cart-button__count').textContent === '1', null, { polling: 100 });
  });

  it('says "Sold out" when it is (B02.4, 12.4)', async t => {
    const page = await open(t, { ...DESKTOP, query: '?state=blue-hour-sold-out' });
    await to(page, .52);
    assert.equal(await page.locator('.moment__add').isVisible(), false);
    assert.equal(await page.locator('.moment__sold-out').innerText(), 'Sold out');
    assert.equal(await page.locator(`.product-card[data-product="${BLUE.id}"]`).getByText('Sold out').count(), 1);
  });

  it('goes away when the products cannot load, and comes back after "Try again" (B02.4)', async t => {
    const page = await open(t, { ...DESKTOP, prepare: p => p.route('**/catalog.json', r => r.abort()) });
    await to(page, .52);
    assert.equal(await page.locator('.moment').isVisible(), false);
    await to(page, 1);
    assert.ok(await page.locator('.pill').first().isVisible());
    await page.unroute('**/catalog.json');
    await page.getByRole('button', { name: 'Try again' }).click(); await page.waitForTimeout(300);
    await to(page, .52);
    assert.ok(await page.locator('.moment__add').isVisible());
  });
});

describe('categories and cards (FR-B03, FR-B04)', () => {
  it('a category button opens Products with that category, at the first card (B03.1, 08.1, B04.4)', async t => {
    for (const size of [PHONE, DESKTOP]) {
      const page = await open(t, size), boxes = await page.locator('.pill').evaluateAll(e => e.map(x => { const r = x.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y)]; }));
      if (size === PHONE) assert.equal(new Set(boxes.map(b => b[0])).size, 1, 'stacked'); else assert.equal(new Set(boxes.map(b => b[1])).size, 1, 'in one row');
      for (const name of ['Snacks', 'Protein Bars', 'Energy Drinks']) {
        await page.locator('.product-list').evaluate(e => { e.scrollLeft = 500; });
        await to(page, 1);
        await page.locator('.pill', { hasText: name }).click();
        await page.waitForFunction(() => Math.abs(document.querySelector('.products').getBoundingClientRect().top) < 2, null, { polling: 100 });
        assert.equal(await page.locator('.filters [aria-pressed=true]').textContent(), name);
        assert.equal(await page.locator('.product-list').evaluate(e => e.scrollLeft), 0);
        assert.equal(await page.evaluate(() => document.activeElement.id), 'products-title');
      }
    }
  });

  it('four cards side by side at 1440; one row to swipe at 375, with the next card in sight (B04.3)', async t => {
    const wide = await open(t, DESKTOP), tops = await wide.locator('.product-card:visible').evaluateAll(e => e.map(x => x.getBoundingClientRect().top));
    assert.deepEqual([tops.length, new Set(tops).size], [4, 1]);
    const page = await open(t, PHONE), cards = await page.locator('.product-card:not([hidden])').evaluateAll(e => e.map(x => { const r = x.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top }; }));
    assert.equal(new Set(cards.map(c => c.top)).size, 1);
    assert.ok(cards[0].right < 375 && cards[1].left < 355 && cards[1].right > 375, JSON.stringify(cards));
    await page.locator('.product-list').evaluate(e => { e.scrollLeft = 700; });
    await page.locator('.filters').getByRole('button', { name: 'Snacks' }).click();
    assert.equal(await page.locator('.product-list').evaluate(e => e.scrollLeft), 0);
  });

  it('the keyboard reaches every card in the row, with the focused button fully in view (B04.4)', async t => {
    const page = await open(t, { ...PHONE, query: '?state=sold-out' });
    await page.locator('.filters button').last().focus(); await page.keyboard.press('Tab');
    assert.ok(await page.locator('.product-list').evaluate(e => e === document.activeElement), 'the row itself takes focus');
    for (let i = 0; i < 30; i += 1) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(60); }
    await page.waitForTimeout(400);
    const last = await page.locator('.product-card', { hasText: 'Cold Front' }).evaluate(e => { const r = e.getBoundingClientRect(); return [r.left, r.right]; });
    assert.ok(last[0] >= 0 && last[1] <= 375, `the sold-out card is at ${last}`);
    await page.locator('.filters').getByRole('button', { name: 'Best Sellers' }).click();
    await page.locator('.product-list').focus();
    for (let i = 0; i < 4; i += 1) {
      await page.keyboard.press('Tab'); await page.waitForTimeout(600);
      const r = await page.evaluate(() => { const b = document.activeElement.getBoundingClientRect(); return { name: document.activeElement.className, left: b.left, right: b.right, top: b.top, bottom: b.bottom }; });
      assert.ok(r.name.includes('add-button') && r.left >= 6 && r.right <= 369 && r.top > 70 && r.bottom <= 667, JSON.stringify(r));
    }
  });

  it('choosing a filter moves none of the others', async t => {
    const page = await open(t, DESKTOP), places = () => page.locator('.filters button').evaluateAll(e => e.map(x => x.getBoundingClientRect().left)), before = await places();
    await page.locator('.filters').getByRole('button', { name: 'Energy Drinks' }).click();
    assert.deepEqual(await places(), before);
  });
});

describe('the floating Header (FR-06)', () => {
  for (const [width, height] of [[320, 568], [375, 667], [390, 844], [768, 1024], [1440, 900]]) {
    it(`never covers what has keyboard focus, forwards and backwards through the whole page, at ${width} x ${height} (06.2, WCAG 2.4.11)`, async t => {
      const page = await open(t, { width, height }), covered = [], count = await page.locator(':is(main, .site-footer) :is(a, button, input, [tabindex="0"]):visible').count();
      for (const key of ['Tab', 'Shift+Tab']) {
        if (key === 'Tab') await page.locator('.cart-button').focus(); else await page.locator('.site-footer a').last().focus();
        let seen = 0;
        for (let i = 0; i < count + 6; i += 1) {
          await page.keyboard.press(key); await page.waitForTimeout(140);
          const f = await page.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(); return { name: e.getAttribute('aria-label') ?? (e.textContent.trim().slice(0, 30) || e.id), inPage: Boolean(e.closest('main, .site-footer')) && !e.matches('main'), top: Math.round(r.top), bottom: Math.round(r.bottom), bar: Math.round(document.querySelector('.site-header__bar').getBoundingClientRect().bottom), height: innerHeight }; });
          if (!f.inPage) break;
          seen += 1;
          const fits = f.bottom - f.top <= f.height - f.bar;   /* the row of cards is taller than a phone: there, a part must show */
          if ((fits ? f.top < f.bar : f.bottom <= f.bar) || f.top >= f.height) covered.push(`${key}: ${JSON.stringify(f)}`);
        }
        assert.ok(seen >= 15, `${key} reached ${seen} controls`);
      }
      assert.deepEqual(covered, []);
    });
  }

  it('is as tall with the menu open, and after it, whatever is in the cart', async t => {
    for (const width of [320, 344, 351, 360, 375, 390, 400, 412, 430]) {
      for (const units of [0, 1, 10, 110]) {
        const page = await open(t, { width, height: 800 }), bar = () => page.locator('.site-header__bar').evaluate(e => e.offsetHeight), menu = async () => { await page.click('.menu-button'); await page.waitForTimeout(100); };
        await page.evaluate(n => { const cards = [...document.querySelectorAll('.add-button')]; for (let i = 0; i < n; i += 1) cards[Math.floor(i / 10)].click(); }, units); await page.waitForTimeout(100);
        const heights = [await bar()]; await menu(); heights.push(await bar()); await menu(); heights.push(await bar());
        assert.deepEqual(heights, [56, 56, 56], `${width} px, ${units} in the cart`);
        await page.context().close();
      }
    }
  });

  it('goes back to its height after the menu with large text, and the scene stays where it was', async t => {
    for (const [width, percent] of [[320, 150], [375, 150], [390, 200], [412, 200]]) {
      const page = await open(t, { width, height: 844, prepare: largeText(percent) });
      const state = () => page.evaluate(() => [document.querySelector('.site-header__bar').offsetHeight, Math.round(scrollY), document.documentElement.scrollHeight, document.querySelector('.scene').className].join(' '));
      await page.waitForTimeout(300); await page.evaluate(() => scrollTo(0, 1400)); await page.waitForTimeout(600);
      const before = await state();
      await page.click('.menu-button'); await page.waitForTimeout(400); await page.click('.menu-button'); await page.waitForTimeout(600);
      assert.equal(await state(), before, `${width} px at ${percent}%`);
    }
  });
});

describe('large text in the scene (N05.6)', () => {
  it('every word and control of a moment is on the screen, or the still screens replace the scene', async t => {
    await Promise.all([[320, 568], [375, 667], [390, 844], [768, 1024], [820, 1180], [1024, 768], [1440, 900]].map(async ([width, height]) => {
      for (const percent of [100, 125, 150, 175, 200]) {
        const page = await open(t, { width, height, prepare: largeText(percent) }); await page.waitForTimeout(500);
        if (percent === 100) assert.ok(await isLive(page), `${width}: the scene shows at normal settings`);
        if (await isLive(page)) {
          for (const [share, part] of [[0, '.opening'], [.52, '.moment'], [1, '.lineup']]) {
            await to(page, share, 500);
            const outside = await page.evaluate(p => { const bar = document.querySelector('.site-header__bar').getBoundingClientRect().bottom; return [...document.querySelectorAll(`${p} :is(h1, h2, p, li, a, button)`)].filter(e => e.offsetWidth && !e.matches('.visually-hidden')).filter(e => { const r = e.getBoundingClientRect(); return r.top < bar || r.bottom > innerHeight; }).map(e => e.textContent.trim().slice(0, 20)); }, part);
            assert.deepEqual(outside, [], `${width} x ${height} at ${percent}%, ${part}`);
          }
        }
        await page.context().close();
      }
    }));
  });
});

describe('messages in Products with large text (N05.6)', () => {
  it('no word is wider than its box', async t => {
    for (const state of ['products-error', 'products-empty']) {
      for (const [width, percent] of [[320, 100], [320, 150], [320, 200], [344, 200], [360, 200], [390, 200]]) {
        const page = await open(t, { width, height: 700, query: `?state=${state}`, prepare: largeText(percent) }); await page.waitForTimeout(200);
        const over = await page.evaluate(() => { const box = document.querySelector('.notice').getBoundingClientRect(), range = document.createRange(); return [...document.querySelectorAll('.notice :is(h3, p, button)')].filter(e => { range.selectNodeContents(e); return [...range.getClientRects()].some(r => r.left < box.left + 8 || r.right > box.right - 8); }).map(e => e.textContent); });
        assert.deepEqual(over, [], `${state}, ${width} px at ${percent}%`);
        await page.context().close();
      }
    }
  });
});

describe('accessibility scan of the scene in motion (N05.1)', () => {
  for (const size of [PHONE, DESKTOP]) {
    it(`${size.width} px: at each moment, and with Blue Hour sold out or no pictures`, async t => {
      const page = await open(t, size);
      for (const share of [0, .52, 1]) { await to(page, share, 900); assert.deepEqual(await scan(page), [], `at ${share}`); }
      for (const state of ['blue-hour-sold-out', 'pictures-fail']) {
        const other = await open(t, { ...size, query: `?state=${state}` });
        await to(other, .52, 900);
        assert.deepEqual(await scan(other), [], state);
      }
    });
  }
});

describe('two designs, one shop (FR-B06)', () => {
  it('a cart filled in one design is there in the other, in the same tab (B06.3)', async t => {
    const page = await site.open(t);
    await page.getByRole('button', { name: 'Add to Cart, Slow Ember Chickpeas' }).click();
    await page.goto(site.url + B); await page.waitForTimeout(300);
    assert.equal(await cartName(page), 'Cart, 1 item');
    await page.locator('.moment__add').evaluate(b => b.click());
    await page.goto(`${site.url}/`); await page.waitForTimeout(300);
    assert.equal(await cartName(page), 'Cart, 2 items');
    await page.locator('.cart-button').click();
    assert.deepEqual(await page.locator('.cart-line h3').allTextContents(), ['Slow Ember Chickpeas', BLUE.name]);
  });

  it('show the same words and prices for every product', async t => {
    const texts = page => page.locator('.product-card').evaluateAll(cards => cards.map(c => c.textContent.trim()));
    assert.deepEqual(await texts(await open(t)), await texts(await site.open(t)));
  });
});

describe('without JavaScript (FR-26, B01.7)', () => {
  const light = (...color) => color.map(c => c / 255).map(c => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [.2126, .7152, .0722][i], 0);
  const SPACING = '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}';
  for (const [width, height] of [[320, 568], [360, 740], [375, 667], [390, 844], [412, 915], [430, 932], [600, 960], [844, 390], [667, 375], [768, 1024], [1024, 768], [1440, 900]]) {
    it(`larger text and wider spacing: no word is under the Header, on the moon or cut, and links land clear, at ${width} x ${height}`, async t => {
      for (const setting of [100, 125, 150, 200, 'wide']) {
        const wide = setting === 'wide', page = await open(t, { width, height, bypassCSP: true, javaScriptEnabled: false, prepare: wide ? p => p.route('**/css/*no-script.css', async route => { const response = await route.fetch(); await route.fulfill({ response, body: `${await response.text()}${SPACING}` }); }) : largeText(setting) });
        const bar = await page.locator('.site-header__bar').boundingBox(), boxes = await page.evaluate(() => { const range = document.createRange(); return [...document.querySelectorAll('.opening h1 span, .opening__sentence, .opening .btn, .opening__tagline')].flatMap(e => { range.selectNodeContents(e); return [...range.getClientRects()].map(r => ({ text: e.textContent.slice(0, 20), x: r.x, y: r.y, width: r.width, height: r.height, button: e.matches('.btn'), least: parseFloat(getComputedStyle(e).fontSize) >= 24 ? 3 : 4.5 })); }); });
        assert.ok(boxes[0].y >= bar.y + bar.height, `${setting}: the heading at ${boxes[0].y} is under the Header`);
        for (const b of boxes) assert.ok(b.x >= 0 && b.x + b.width <= width + 8, `${setting}: ${JSON.stringify(b)}`);
        /* the page with its words see-through, as a picture: is every spot behind a word dark enough for white? The moon and the brightest water are not. */
        const { data, info } = await sharp(await page.screenshot({ fullPage: true, style: '.opening h1 span, .opening__foot > * { color: transparent !important }' })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
        for (const b of boxes.filter(box => !box.button)) {
          let worst = 21;
          for (let y = Math.ceil(b.y); y < b.y + b.height; y += 1) for (let x = Math.ceil(b.x); x < Math.min(width, b.x + b.width); x += 1) { const i = (y * info.width + x) * 3; worst = Math.min(worst, 1.05 / (light(data[i], data[i + 1], data[i + 2]) + .05)); }
          assert.ok(worst >= b.least, `${setting}: "${b.text}" has ${worst.toFixed(2)}:1`);
        }
        for (const id of ['products', 'benefits', 'about', 'reviews']) {
          await page.locator(`.site-nav a[href="#${id}"]`).click(); await page.waitForTimeout(60);
          const [heading, header] = [await page.locator(`#${id} h2`).boundingBox(), await page.locator('.site-header__bar').boundingBox()];
          assert.ok(heading.y >= header.y + header.height && heading.y < height, `${setting}: ${id} lands at ${heading.y}, under ${header.y + header.height}`);
        }
        await page.context().close();
      }
    });
  }

  for (const [width, height] of [[320, 568], [375, 667], [768, 1024], [1440, 900]]) {
    it(`all words and four best sellers show at ${width} px, and nothing overlaps`, async t => {
      const page = await open(t, { javaScriptEnabled: false, width, height });
      assert.equal(await page.locator('.product-card:visible').count(), 4);
      const text = await page.evaluate(() => document.body.innerText);
      for (const words of ['Stock your', copy.hero.sentence, copy.categories.heading, copy.categories.noScript, copy.products.noScript, copy.newsletter.noScript, copy.about.heading, 'Loud crunch']) assert.ok(text.includes(words), words);
      for (const s of ['.lineup__links', '.moment', '.filters', '.add-button', '.cart-button', '.menu-button', '.newsletter form']) assert.equal(await page.locator(s).first().isVisible(), false, s);
      const boxes = await page.evaluate(() => ['.site-header__bar', '.opening h1', '.opening__sentence', '.opening .btn', '.opening__tagline', '.lineup h2', '.lineup p', '#products-title'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return { s, top: r.top, bottom: r.bottom }; }));
      boxes.slice(1).forEach((b, i) => assert.ok(b.top >= boxes[i].bottom - 1, `${b.s} at ${b.top} starts before ${boxes[i].s} ends at ${boxes[i].bottom}`));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
      for (const link of ['Shop', 'Benefits', 'About', 'Reviews']) {
        await page.locator('.site-nav').getByRole('link', { name: link }).click();
        const [heading, bar] = [await page.locator(`#${{ Shop: 'products' }[link] ?? link.toLowerCase()} h2`).boundingBox(), await page.locator('.site-header__bar').boundingBox()];
        assert.ok(heading.y >= bar.y + bar.height, `${link}: the heading is under the Header`);
      }
    });
  }
});
