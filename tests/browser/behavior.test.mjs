import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addButton, cartName, DESIGNS, shownCards, status, useSite } from './helpers.mjs';

const site = useSite();
const POUCH = 'Slow Ember Chickpeas', BAR = 'Front Row Protein Bar';
const focused = page => page.evaluate(() => document.activeElement.getAttribute('aria-label') ?? document.activeElement.textContent.trim());
/* the element is on screen and below the Header */
const isClear = (page, selector) => page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(), h = document.querySelector('.site-header__bar').getBoundingClientRect(); return r.top >= h.bottom - 1 && r.bottom <= innerHeight; }, selector);

describe('Hero and Categories', () => {
  for (const [width, height] of [[375, 667], [1440, 900]]) {
    it(`heading, sentence and button show without scrolling at ${width} x ${height} (07.1)`, async t => {
      const page = await site.open(t, { width, height });
      for (const s of ['.hero__line-2 b:last-child', '.hero__sentence', '.hero .btn']) {
        const r = await page.locator(s).boundingBox();
        assert.ok(r.y + r.height <= height, `${s} ends at ${r.y + r.height}`);
      }
    });
    it(`each band and card is a screen tall at ${width} x ${height} (08.8, 10.14, 10.15)`, async t => {
      const page = await site.open(t, { width, height }), room = height - (width < 768 ? 60 : 72);
      const heights = s => page.locator(s).evaluateAll(e => e.map(x => Math.round(x.getBoundingClientRect().height)));
      assert.deepEqual(await heights('.band'), [room, room, room]);
      assert.deepEqual(await heights('.product-card:not([hidden]) article'), [room, room, room, room]);
    });
  }

  it('a band opens Products with its category (08.1)', async t => {
    const page = await site.open(t);
    for (const name of ['Snacks', 'Protein Bars', 'Energy Drinks']) {
      await page.locator('.band', { hasText: name.split(' ')[0] }).focus();
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => Math.abs(document.querySelector('#products').getBoundingClientRect().top - 72) < 2, null, { polling: 100 });
      await page.waitForTimeout(300);   /* the smooth scroll ends, before the next one starts */
      assert.equal(await page.locator('.filters [aria-pressed=true]').textContent(), name);
      assert.deepEqual([...new Set(await page.locator('.product-card:visible .product-card__category').allTextContents())], [name]);
      assert.equal(await focused(page), 'Find your go-to.');
    }
    await page.getByRole('link', { name: 'Shop Best Sellers' }).click();
    assert.equal(await page.locator('.filters [aria-pressed=true]').textContent(), 'Best Sellers', '07.2');
  });

  it('a band rises when pointed at', async t => {
    const page = await site.open(t);
    await page.locator('.band').first().scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
    await page.locator('.band').first().hover(); await page.waitForTimeout(500);
    assert.equal(await page.locator('.band__pack').first().evaluate(e => getComputedStyle(e).translate), '0px -8.5%');
  });
});

describe('Other pages and no JavaScript', () => {
  it('an unknown address shows "Page not found" with a way home (FR-25)', async t => {
    const page = await site.open(t, { path: '/shop/old/page' });
    assert.equal(await page.title(), 'Page not found | FitFuel');
    assert.equal(await page.locator('h1').textContent(), 'Page not found.');
    await page.getByRole('link', { name: 'Go to the homepage' }).click();
    assert.equal(page.url(), `${site.url}/`);
  });

  for (const width of [375, 1440]) {
    it(`with JavaScript off, all text and four best sellers show at ${width} px (FR-26)`, async t => {
      const page = await site.open(t, { javaScriptEnabled: false, width, height: 800 });
      assert.equal(await page.locator('.product-card:visible').count(), 4);
      for (const text of ['Turn on JavaScript to shop by category.', 'Turn on JavaScript to filter products and use the cart.', 'Turn on JavaScript to join the newsletter.', 'Meet FitFuel.', 'Loud crunch']) assert.ok((await page.evaluate(() => document.body.innerText)).includes(text), text);
      for (const s of ['.filters', '.add-button', '.cart-button', '.menu-button', '.newsletter form', '.bands']) assert.equal(await page.locator(s).first().isVisible(), false, s);
      for (const link of ['Shop', 'Benefits', 'About', 'Reviews']) assert.ok(await page.locator('.site-nav').getByRole('link', { name: link }).isVisible(), link);
      await page.locator('.site-nav').getByRole('link', { name: 'About' }).click();
      const [heading, header] = [await page.locator('#about h2').boundingBox(), await page.locator('.site-header').boundingBox()];
      assert.ok(heading.y >= header.y + header.height, 'the heading is not under the Header');
    });
  }
});

/* The same shop in both designs: `at` is the page's address without its last slash */
for (const [design, at] of DESIGNS) {
  const open = (t, options = {}) => site.open(t, { ...options, path: at + (options.path ?? '/') });

  describe(`${design}: Header`, () => {
    for (const width of [375, 1440]) {
      it(`links go to their sections, with the heading in view, at ${width} px (FR-03)`, async t => {
        const page = await open(t, { width, height: width === 375 ? 667 : 900, reducedMotion: 'reduce' });
        for (const [link, heading] of [['Shop', '#products h2'], ['Benefits', '#benefits h2'], ['About', '#about h2'], ['Reviews', '#reviews h2']]) {
          if (width === 375) await page.click('.menu-button');
          await page.locator('.site-nav').getByRole('link', { name: link }).click();
          await page.waitForTimeout(400);
          assert.ok(await isClear(page, heading), link);
        }
        await page.locator('.site-header .logo').click();
        await page.waitForTimeout(100);
        assert.equal(await page.evaluate(() => scrollY), 0);
      });
    }

    it('Footer links work the same way (19.4)', async t => {
      const page = await open(t, { reducedMotion: 'reduce' });
      for (const [link, heading] of [['Shop', '#products h2'], ['Benefits', '#benefits h2'], ['About', '#about h2'], ['Reviews', '#reviews h2']]) {
        await page.locator('.site-footer').getByRole('link', { name: link }).click();
        await page.waitForTimeout(400);
        assert.ok(await isClear(page, heading), link);
      }
    });

    it('phone menu opens and closes with click, Enter, Space and Escape (FR-04)', async t => {
      const page = await open(t, { width: 375, height: 667 }), button = page.locator('.menu-button'), nav = page.locator('.site-nav');
      assert.equal(await nav.isVisible(), false);
      for (const press of [() => button.click(), () => page.keyboard.press('Enter'), () => page.keyboard.press('Space')]) {
        await press(); await page.waitForTimeout(400);
        assert.equal(await nav.isVisible(), true);
        assert.equal(await button.textContent(), 'Close menu');
        await press(); await page.waitForTimeout(400);
        assert.equal(await nav.isVisible(), false);
        assert.equal(await focused(page), 'Menu');
      }
      await button.click(); await page.keyboard.press('Tab'); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
      assert.equal(await nav.isVisible(), false);
      assert.equal(await focused(page), 'Menu', '04.4');
    });

    it('keeps the keyboard out of the page hidden behind the open menu', async t => {
      const page = await open(t, { width: 375, height: 667 });
      await page.click('.menu-button');
      const visited = [];
      for (let i = 0; i < 12; i += 1) { await page.keyboard.press('Tab'); visited.push(await page.evaluate(() => Boolean(document.activeElement.closest('main, .site-footer')))); }
      assert.ok(!visited.includes(true));
    });

    it('stays within 100 px on a 375 x 667 screen while scrolling (06.3)', async t => {
      const page = await open(t, { width: 375, height: 667 });
      await page.mouse.wheel(0, 3000); await page.waitForTimeout(300);
      const box = await page.locator('.site-header').boundingBox();
      assert.ok(box.y >= 0 && box.y + box.height <= 100, JSON.stringify(box));
      assert.match(await page.locator('.site-header').getAttribute('class'), /is-scrolled/);
    });
  });

  describe(`${design}: Products`, () => {
    it('starts with exactly four best sellers, then filters without a reload (FR-09)', async t => {
      const page = await open(t);
      assert.deepEqual(await shownCards(page), [POUCH, 'Jar Raid Peanut Butter Bites', BAR, 'Blue Hour Energy Drink']);
      await page.evaluate(() => { window.sameVisit = true; });
      for (const name of ['Snacks', 'Protein Bars', 'Energy Drinks', 'Best Sellers']) {
        await page.locator('.filters').getByRole('button', { name }).click();
        assert.equal((await shownCards(page)).length, 4);
        assert.equal(await page.locator('.filters [aria-pressed=true]').count(), 1);
        assert.equal(await status(page), `${name}, 4 products`);
      }
      assert.equal(await page.evaluate(() => window.sameVisit), true);
    });

    it('shows the second picture only while a mouse is over the picture (10.8 to 10.10)', async t => {
      const page = await open(t), card = page.locator('.product-card').first(), media = card.locator('.product-card__media'), second = card.locator('.product-card__second');
      await media.scrollIntoViewIfNeeded(); await second.waitFor({ state: 'attached' });
      const place = () => card.evaluate(e => { const r = e.getBoundingClientRect(); return [r.x, r.y + scrollY, r.width, r.height].map(Math.round); }), before = await place();
      await card.locator('h3').hover(); await page.waitForTimeout(300);
      assert.equal(await second.isVisible(), false, 'pointing at the words changes nothing');
      await media.hover(); await page.waitForTimeout(300);
      assert.equal(await second.evaluate(e => getComputedStyle(e).opacity), '1');
      assert.equal(await media.evaluate(e => getComputedStyle(e).cursor), 'auto', '10.4');
      assert.deepEqual(await place(), before);
      await card.locator('.price').hover(); await page.waitForTimeout(400);
      assert.equal(await second.isVisible(), false);
    });

    it('asks for second pictures only after the first load, only for cards on show, and never on touch screens (N08.1, 10.12)', async t => {
      const page = await open(t), seconds = () => page.evaluate(() => performance.getEntriesByType('resource').filter(r => r.name.includes('/view-')).map(r => r.startTime));
      await page.waitForTimeout(500);
      const loaded = await page.evaluate(() => performance.getEntriesByType('navigation')[0].loadEventStart);
      assert.ok((await seconds()).every(start => start >= loaded), 'asked for before the first load had finished');
      assert.equal((await seconds()).length, 4);
      await page.locator('.filters').getByRole('button', { name: 'Snacks' }).click(); await page.waitForTimeout(300);
      assert.equal((await seconds()).length, 6);
      const phone = await open(t, { width: 375, height: 667, isMobile: true, hasTouch: true });
      await phone.waitForTimeout(500);
      assert.equal(phone.requests.filter(u => u.includes('/view-')).length, 0);
    });

    it('keeps the default picture when the second one fails (10.11)', async t => {
      const page = await open(t, { prepare: p => p.route('**/view-*', r => r.abort()) }), media = page.locator('.product-card__media').first();
      await media.hover(); await page.waitForTimeout(300);
      assert.equal(await page.locator('.product-card__second').count(), 0);
      assert.equal(await page.locator('.product-card__packshot').first().evaluate(e => getComputedStyle(e).opacity), '1');
    });

    it('Add to Cart counts, confirms and keeps focus, in under 200 ms (FR-11)', async t => {
      const page = await open(t), button = addButton(page, POUCH);
      await button.focus();
      const ms = await button.evaluate(b => { const start = performance.now(); b.click(); return document.querySelector('.cart-button__count').textContent === '1' ? performance.now() - start : Infinity; });
      assert.ok(ms < 200, `${ms} ms`);
      assert.equal(await page.locator('.toast.is-on').textContent(), `${POUCH} added to cart.`);
      assert.equal(await status(page), `${POUCH} added to cart.`);
      assert.equal(await cartName(page), 'Cart, 1 item');
      assert.equal(await focused(page), `Add to Cart, ${POUCH}`);
      assert.equal(await page.locator('.cart-drawer').isVisible(), false, '11.3');
      await button.click(); await addButton(page, BAR).click();
      assert.equal(await cartName(page), 'Cart, 3 items', '05.1');
    });

    it('stops at 10 with a message (11.5)', async t => {
      const page = await open(t), button = addButton(page, POUCH);
      for (let i = 0; i < 11; i += 1) await button.evaluate(b => b.click());
      assert.equal(await cartName(page), 'Cart, 10 items');
      assert.equal(await page.locator('.toast.is-on').textContent(), `Limit reached. You can add up to 10 of ${POUCH}.`);
      assert.equal(await status(page), `Limit reached. You can add up to 10 of ${POUCH}.`);
    });

    it('a click before the products are ready still counts', async t => {
      const page = await open(t, { settle: false, prepare: p => p.route('**/catalog.json', async r => { await new Promise(d => { setTimeout(d, 700); }); await r.continue(); }) });
      await page.waitForLoadState('load'); await addButton(page, POUCH).click();
      await page.waitForFunction(() => document.querySelector('.cart-button__count').textContent === '1', null, { polling: 100 });
    });

    it('a sold-out card says so and has no button (12.4)', async t => {
      const page = await open(t, { path: '/?state=sold-out' }), card = page.locator('.product-card', { hasText: 'Cold Front' });
      assert.equal(await card.locator('.product-card__sold-out').textContent(), 'Sold out');
      assert.equal(await card.getByRole('button').count(), 0);
    });

    it('wraps a 60-character name at every width (10.6)', async t => {
      const page = await open(t), name = 'Extraordinarily Long Slow-Roasted Smoky Barbecue Chickpeas X';
      assert.equal(name.length, 60);
      await page.locator('.product-card h3').first().evaluate((e, n) => { e.textContent = n; }, name);
      for (const width of [320, 375, 768, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: 800 });
        assert.ok(await page.locator('.product-card h3').first().evaluate(e => e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().bottom <= e.nextElementSibling.getBoundingClientRect().top), String(width));
      }
    });
  });

  describe(`${design}: Cart Drawer`, () => {
    it('changes quantity and totals, removes lines and moves focus (FR-21)', async t => {
      const page = await open(t, { path: '/?state=cart-3,cart-open' }), drawer = page.locator('.cart-drawer'), line = drawer.locator('.cart-line').first();
      assert.equal(await line.locator('.cart-line__each').textContent(), '$5.99 each');
      assert.equal(await line.locator('.cart-line__total [aria-hidden]').textContent(), 'Total $11.98');
      assert.equal(await drawer.locator('.cart-drawer__end b').textContent(), '$14.97');
      await drawer.getByRole('button', { name: `Increase quantity of ${POUCH}` }).click();
      assert.equal(await line.locator('output').textContent(), '3');
      assert.equal(await drawer.locator('.cart-drawer__end b').textContent(), '$20.96');
      assert.equal(await status(page, 'cart-status'), `${POUCH}, quantity 3. Subtotal $20.96.`);
      assert.equal(await page.locator('.cart-button').getAttribute('aria-label'), 'Cart, 4 items');
      const less = drawer.getByRole('button', { name: `Decrease quantity of ${BAR}` });
      assert.equal(await less.getAttribute('aria-disabled'), 'true');
      await less.click({ force: true });
      assert.equal(await drawer.locator('.cart-line').nth(1).locator('output').textContent(), '1');
      await drawer.getByRole('button', { name: `Remove ${POUCH}` }).click();
      assert.equal(await focused(page), BAR);
      assert.equal(await status(page, 'cart-status'), `${POUCH} removed. Subtotal $2.99.`);
      await drawer.getByRole('button', { name: `Remove ${BAR}` }).click();
      assert.equal(await focused(page), 'Your cart');
      assert.equal(await status(page, 'cart-status'), `${BAR} removed. Your cart is empty.`);
      assert.equal(await drawer.locator('.cart-drawer__end').isVisible(), false);
    });

    it('shows the limit at 10 (11.5, 21.1)', async t => {
      const page = await open(t, { path: '/?state=limit,cart-open' }), more = page.getByRole('button', { name: `Increase quantity of ${POUCH}` });
      assert.equal(await more.getAttribute('aria-disabled'), 'true');
      await more.click({ force: true });
      assert.equal(await page.locator('.stepper output').textContent(), '10');
      assert.equal(await page.locator('.cart-line__limit').textContent(), `Limit reached. You can add up to 10 of ${POUCH}.`);
    });

    it('closes with Close, Escape and a click outside, and returns focus (20.1, 20.2)', async t => {
      const page = await open(t), drawer = page.locator('.cart-drawer');
      for (const close of [() => page.getByRole('button', { name: 'Close cart' }).click(), () => page.keyboard.press('Escape'), () => page.mouse.click(200, 500)]) {
        await page.locator('.cart-button').click(); await page.waitForTimeout(400);
        assert.equal(await focused(page), 'Close cart');
        await close(); await page.waitForTimeout(400);
        assert.equal(await drawer.isVisible(), false);
        assert.equal(await focused(page), 'Cart');
      }
    });

    it('keeps focus inside and the page still while open (20.2, 20.3)', async t => {
      const page = await open(t, { path: '/?state=cart-3' });
      await page.locator('.cart-button').click(); await page.waitForTimeout(400);
      const buttons = await page.locator('.cart-drawer button').count();
      for (const key of ['Tab', 'Shift+Tab']) for (let i = 0; i <= buttons + 1; i += 1) { await page.keyboard.press(key); assert.ok(await page.evaluate(() => Boolean(document.activeElement.closest('.cart-drawer')))); }
      await page.mouse.move(200, 400); await page.mouse.wheel(0, 800); await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => scrollY), 0);
    });

    it('empty: Browse products closes it and goes to Products (21.6)', async t => {
      const page = await open(t, { path: '/?state=cart-open' });
      await page.getByRole('button', { name: 'Browse products' }).click(); await page.waitForTimeout(500);
      assert.equal(await page.locator('.cart-drawer').isVisible(), false);
      assert.equal(await focused(page), 'Find your go-to.');
      assert.ok(await isClear(page, '#products h2'));
    });

    it('has no checkout button, card field or address field (FR-22)', async t => {
      const page = await open(t, { path: '/?state=cart-3,cart-open' }), drawer = page.locator('.cart-drawer');
      assert.ok(await drawer.getByText("Checkout isn't available yet.").isVisible());
      assert.equal(await drawer.locator('input, select, a').count(), 0);
      assert.equal(await drawer.getByRole('button', { name: /checkout|pay/i }).count(), 0);
    });

    it('survives a reload in the same tab, and is empty in a new one (23.1)', async t => {
      const page = await open(t);
      await addButton(page, POUCH).click(); await addButton(page, POUCH).click();
      await page.reload(); await page.waitForTimeout(200);
      assert.equal(await cartName(page), 'Cart, 2 items');
      const other = await page.context().newPage(); await other.goto(`${site.url}${at}/`); await other.waitForTimeout(200);
      assert.equal(await cartName(other), 'Cart');
    });

    it('drops only the damaged part of a saved cart (23.4) and works with storage blocked (23.3)', async t => {
      const damaged = await open(t, { path: '/?state=cart-damaged' });
      assert.equal(await cartName(damaged), 'Cart, 2 items');
      const blocked = await open(t, { path: '/?state=storage-blocked' });
      await addButton(blocked, POUCH).click();
      assert.equal(await cartName(blocked), 'Cart, 1 item');
      assert.deepEqual([...damaged.problems, ...blocked.problems], []);
    });
  });

  describe(`${design}: Loading, empty and error states`, () => {
    it('products loading: four placeholders, and the section keeps its height (12.1)', async t => {
      const ready = await open(t), loading = await open(t, { path: '/?state=products-loading' }), height = p => p.locator('#products').evaluate(e => e.offsetHeight);
      assert.equal(await loading.locator('.card-skeleton').count(), 4);
      assert.equal(await status(loading), 'Loading products');
      assert.ok(Math.abs(await height(ready) - await height(loading)) <= 1);
    });

    it('empty filter: a message, and a way back (12.2)', async t => {
      const page = await open(t, { path: '/?state=products-empty' });
      assert.equal(await status(page), 'Nothing on this shelf. There are no products in Snacks right now.');
      await page.getByRole('button', { name: 'Back to Best Sellers' }).click();
      assert.equal((await shownCards(page)).length, 4);
      assert.equal(await focused(page), 'Best Sellers');
    });

    it('a real failure shows the error, keeps the saved cart, and "Try again" brings both back (12.3)', async t => {
      const page = await open(t);
      await addButton(page, POUCH).click();
      await page.route('**/catalog.json', r => r.abort());
      await page.reload(); await page.waitForTimeout(200);
      assert.ok(await page.getByRole('heading', { name: "The products didn't load." }).isVisible());
      await page.locator('.filters').getByRole('button', { name: 'Snacks' }).click();
      assert.ok(await page.getByRole('button', { name: 'Try again' }).isVisible(), 'a filter must not hide the error');
      assert.equal((await shownCards(page)).length, 0);
      await page.fill('#email', 'name@example.com'); await page.click('.newsletter .btn');
      assert.match(await page.locator('#email-message').textContent(), /You're in/, 'the rest of the page still works');
      await page.getByRole('button', { name: 'Try again' }).click(); await page.waitForTimeout(200);
      assert.ok(await page.locator('.notice').getByText("Still stuck. Refresh the page and we'll start over.").isVisible());
      await page.unroute('**/catalog.json');
      await page.getByRole('button', { name: 'Try again' }).click(); await page.waitForTimeout(200);
      assert.deepEqual([...new Set(await page.locator('.product-card:visible .product-card__category').allTextContents())], ['Snacks']);
      assert.equal(await cartName(page), 'Cart, 1 item');
    });

    it('error triggers: once, and twice', async t => {
      const once = await open(t, { path: '/?state=products-error' });
      await once.getByRole('button', { name: 'Try again' }).click(); await once.waitForTimeout(200);
      assert.equal(await once.locator('.card-skeleton').count(), 4);
      await once.waitForTimeout(1200);
      assert.equal((await shownCards(once)).length, 4);
      const twice = await open(t, { path: '/?state=products-error-twice' });
      await twice.getByRole('button', { name: 'Try again' }).click(); await twice.waitForTimeout(1200);
      assert.ok(await twice.locator('.notice').getByText('Still stuck.').isVisible());
    });

    it('a saved cart that is still loading never looks empty (23.2)', async t => {
      const page = await open(t, { path: '/?state=cart-loading' });
      assert.ok(await page.locator('.cart-drawer').getByText('Loading your cart').first().isVisible());
      assert.equal(await page.getByText('Your cart is empty.').count(), 0);
    });

    it('reviews loading, and none (FR-16)', async t => {
      const loading = await open(t, { path: '/?state=reviews-loading' });
      assert.equal(await loading.locator('.review-skeleton').count(), 3);
      assert.equal(await status(loading, 'reviews-status'), 'Loading reviews');
      const none = await open(t, { path: '/?state=reviews-none' });
      assert.equal(await none.locator('#reviews, a[href="#reviews"]').count(), 0);
    });

    it('when every picture fails, all words and controls remain (03.4, 07.5, 08.5, 12.5)', async t => {
      const page = await open(t, { path: '/?state=pictures-fail' });
      await page.waitForTimeout(300);
      assert.equal(await page.locator('.product-card__packshot.is-broken').count(), 12);
      for (const logo of ['.site-header .logo', '.site-footer .logo']) assert.equal(await page.locator(logo).textContent(), 'FitFuel');
      assert.ok(await page.evaluate(() => [...document.images].every(i => getComputedStyle(i).opacity === '0')), 'no broken-picture symbols');
      await addButton(page, POUCH).click();
      assert.equal(await cartName(page), 'Cart, 1 item');
      await page.locator('.band, .pill').first().click();
      assert.equal(await page.locator('.filters [aria-pressed=true]').textContent(), 'Snacks');
    });
  });

  describe(`${design}: Newsletter`, () => {
    it('checks the address, confirms, and clears the field (FR-17, FR-18)', async t => {
      const page = await open(t), field = page.locator('#email'), message = page.locator('#email-message'), send = page.getByRole('button', { name: 'Join the newsletter' });
      await send.click();
      assert.equal(await message.textContent(), 'Enter your email address.');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'email');
      await field.fill('name@'); await send.click();
      assert.match(await message.textContent(), /name@example\.com$/);
      assert.equal(await field.inputValue(), 'name@');
      assert.equal(await field.getAttribute('aria-invalid'), 'true');
      await field.fill('name@example.com');
      assert.equal(await message.textContent(), '', 'the error goes once the address is right');
      await field.press('Enter');
      assert.equal(await message.textContent(), "You're in. Thanks for joining the FitFuel newsletter.");
      assert.equal(await field.inputValue(), '');
    });

    it('sends and stores nothing (18.3), and never runs or shows what was typed (N15.4)', async t => {
      const page = await open(t), field = page.locator('#email');
      await field.scrollIntoViewIfNeeded(); await page.waitForTimeout(800);   /* let the pictures nearby arrive first */
      const before = page.requests.length;
      for (const text of ['secret.person@example.com', '<script>window.hacked=1</script>', '"><img src=x onerror=window.hacked=1>@example.com']) {
        await field.fill(text); await page.click('.newsletter .btn'); await page.waitForTimeout(100);
        assert.ok(!(await page.locator('body').innerText()).includes(text));
      }
      assert.equal(page.requests.length, before);
      assert.equal(await page.evaluate(() => window.hacked), undefined);
      assert.equal(page.url(), `${site.url}${at}/`);
      assert.deepEqual(await page.evaluate(() => [JSON.stringify({ ...sessionStorage }), JSON.stringify({ ...localStorage }), document.cookie]), ['{}', '{}', '']);
      assert.deepEqual(page.problems, []);
    });

    it('sends nothing even if the page script never arrives', async t => {
      const page = await open(t, { prepare: p => p.route('**/main.js', r => r.abort()) });
      await page.fill('#email', 'secret.person@example.com');
      const before = page.requests.length;
      await page.evaluate(() => { setTimeout(() => document.querySelector('.newsletter form').requestSubmit()); }); await page.waitForTimeout(800);
      assert.deepEqual(page.requests.slice(before).filter(u => !u.includes('/assets/')), []);
      assert.equal(page.url(), `${site.url}${at}/`);
    });
  });
}
