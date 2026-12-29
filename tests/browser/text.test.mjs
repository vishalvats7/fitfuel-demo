/* Larger text and wider text spacing: every word stays whole and uncovered. */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DESIGNS, useSite } from './helpers.mjs';

const site = useSite();
const PRODUCTS = ['slow-ember-chickpeas', 'jar-raid-peanut-butter-bites', 'front-row-protein-bar', 'blue-hour-energy-drink', 'tent-flap-trail-mix', 'night-market-edamame', 'bakery-window-protein-bar', 'last-log-protein-bars', 'sunday-drive-protein-bars', 'second-sunset-energy-drink', 'screen-door-energy-drink'];

/* Waits until the browser has drawn a few frames, because a just-started browser can take a second to draw the first */
const settled = page => page.evaluate(async () => { for (let i = 0; i < 5; i += 1) await new Promise(requestAnimationFrame); });

const SPACING = '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}';

/* The same shop in both designs: `at` is the page's address without its last slash */
for (const [design, at] of DESIGNS) {
  const open = (t, options = {}) => site.open(t, { ...options, path: at + (options.path ?? '/') });
  /* Opens the page with the browser's own text size setting at `percent` */
  const openAt = async (t, percent, options) => open(t, { reducedMotion: 'reduce', ...options, prepare: async (page, context) => {
    await (await context.newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: Math.round(0.16 * percent), fixed: Math.round(0.16 * percent) } });
    await options.prepare?.(page, context);
  } });

  describe(`${design}: text spacing (WCAG 1.4.12)`, () => {
    /* the largest words, which are made smaller instead of wrapping, and the parts that hold them */
    const [LARGE, HOLDERS] = at ? ['.opening h1 span, .site-footer__tagline span', '.opening, .site-footer'] : ['.hero__line-1, .hero__line-2, .band__name', '.hero, .band'];
    /* Where each word and arrow ends, without the empty space after its last letter */
    const measure = page => page.evaluate(large => {
      const range = document.createRange(), walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), cut = [];
      while (walker.nextNode()) {
        const node = walker.currentNode, parent = node.parentElement;
        if (!node.textContent.trim() || !parent.offsetWidth || parent.closest('.visually-hidden, .skip-link, dialog, .toast')) continue;
        if (document.querySelector('.scene') && innerWidth < 900 && parent.closest('.filters, .product-list')) continue;   /* rows to swipe */
        range.selectNodeContents(node);
        const box = range.getBoundingClientRect();
        if (box.right - parseFloat(getComputedStyle(parent).fontSize) * 0.12 > innerWidth || box.left < 0) cut.push(node.textContent.trim());
      }
      const arrowsCut = [...document.querySelectorAll('.band__arrow, .pill .icon')].filter(arrow => arrow.getBoundingClientRect().right > innerWidth).length;
      scrollTo(300, 0); const sideways = scrollX; scrollTo(0, 0);
      /* a word may shrink, but never break: "gym" is one line tall */
      const broken = [...document.querySelectorAll(large.replace('.hero__line-2', '.hero__line-2 b'))].filter(e => { range.selectNodeContents(e.matches('.band__name') ? e.querySelector('span').firstChild : e); return range.getClientRects().length > 1; }).map(e => e.textContent);
      return { cut, arrowsCut, sideways, broken };
    }, LARGE);
    for (const [width, height] of [[320, 568], [360, 740], [375, 667], [390, 844], [430, 932], [667, 375], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]]) {
      it(`cuts no word or arrow at ${width} x ${height}, and leaves the normal look alone`, async t => {
        const page = await open(t, { width, height, bypassCSP: true }), sizes = () => page.$$eval(LARGE, words => words.map(word => getComputedStyle(word).fontSize));
        const normal = await sizes(), fitted = await page.$$eval(HOLDERS, parts => parts.filter(part => Number(part.style.getPropertyValue('--fit') || 1) !== 1).length);
        const style = await page.addStyleTag({ content: SPACING }); await settled(page);
        assert.deepEqual(await measure(page), { cut: [], arrowsCut: 0, sideways: 0, broken: [] });
        await style.evaluate(tag => tag.remove()); await settled(page);
        assert.deepEqual(await sizes(), normal, 'the letters return to full size when the spacing goes');
        assert.equal(fitted, 0, 'nothing is made smaller at normal settings');
      });
    }
  });

  describe(`${design}: large text (N05.6)`, () => {
    for (const percent of [100, 150, 200]) {
      for (const [width, height] of [[320, 568], [375, 667], [390, 844], [412, 915], [768, 1024], [1440, 900]]) {
        it(`${percent}% at ${width} x ${height}: the cart heading stays in its bar and the menu words fit`, async t => {
          const page = await openAt(t, percent, { width, height, path: '/?state=cart-5,cart-open' }); await page.waitForTimeout(300);
          const { heading, bar, end } = await page.evaluate(() => Object.fromEntries([['heading', '#cart-title'], ['bar', '.cart-drawer__top'], ['end', '.cart-drawer__end']].map(([name, s]) => { const { top, bottom } = document.querySelector(s).getBoundingClientRect(); return [name, { top, bottom }]; })));
          assert.ok(heading.top >= 0 && heading.bottom <= bar.bottom, JSON.stringify({ heading, bar }));
          assert.ok(end.bottom <= height + 0.5, `the end of the cart is at ${end.bottom}`);
          if (width >= 768) return;
          await page.keyboard.press('Escape'); await page.waitForTimeout(300); await page.click('.menu-button');
          const words = await page.$$eval('.site-nav a', links => links.map(a => { const range = document.createRange(); range.selectNodeContents(a); return { word: a.textContent, right: range.getBoundingClientRect().right, lines: range.getClientRects().length }; }));
          for (const w of words) assert.ok(w.right <= width && w.lines === 1, JSON.stringify(w));
        });
      }
    }

    it('200% on a phone held sideways: the cart list keeps its height and the subtotal can be reached', async t => {
      const page = await openAt(t, 200, { width: 568, height: 320, path: '/?state=cart-5,cart-open' }); await page.waitForTimeout(300);
      const { list, end } = await page.evaluate(() => { document.querySelector('.cart-drawer__end').scrollIntoView({ block: 'end' }); return { list: document.querySelector('.cart-drawer__body').clientHeight, end: document.querySelector('.cart-drawer__end').getBoundingClientRect().bottom }; });
      assert.ok(list >= 120 && end <= 321, JSON.stringify({ list, end }));
    });

    for (const [width, height, percent] of [[568, 320, 100], [640, 360, 100], [667, 375, 100], [740, 360, 100], [844, 390, 125], [320, 568, 150], [375, 667, 175], [360, 740, 200], [568, 320, 200]]) {
      it(`${percent}% at ${width} x ${height}: the cart never slides away, by finger or by wheel, and all of it can be reached`, async t => {
        const page = await openAt(t, percent, { width, height, hasTouch: true, prepare: p => p.addInitScript(value => sessionStorage.setItem('fitfuel-cart', value), JSON.stringify(PRODUCTS.slice(0, 6).map(id => [id, 1]))) });
        await page.locator('.cart-button__count:visible').waitFor();
        await page.evaluate(() => document.querySelector('.cart-button').click()); await page.waitForTimeout(300);
        const touch = await page.context().newCDPSession(page);
        const swipe = async (selector, by) => {   /* a finger put down on a part, inside the window, then moved */
          const { x, y } = await page.locator(selector).evaluate(e => { const r = e.getBoundingClientRect(); return { x: r.left + 40, y: (Math.max(r.top, 0) + Math.min(r.bottom, innerHeight)) / 2 }; });
          await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
          for (let step = 1; step <= 8; step += 1) { await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + by * step / 8 }] }); await page.waitForTimeout(12); }
          await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(300);
          return { x, y };
        };
        /* the drawer is exactly as long as its three parts, so there is nothing empty to scroll to */
        const extra = await page.evaluate(() => { const drawer = document.querySelector('.cart-drawer'), parts = ['top', 'body', 'end'].reduce((sum, part) => sum + document.querySelector(`.cart-drawer__${part}`).getBoundingClientRect().height, 0); return drawer.scrollHeight - Math.max(drawer.clientHeight, parts); });
        assert.ok(extra <= 1, `${extra} px of the drawer is empty`);
        const endsAt = () => page.locator('.cart-drawer__end').evaluate(e => e.getBoundingClientRect().bottom - innerHeight);
        let at;
        for (let i = 0; i < 4; i += 1) at = await swipe(i ? '.cart-drawer__end' : '.cart-drawer__top', -height / 2);
        assert.ok(Math.abs(await endsAt()) <= 1, `after swipes the end is ${await endsAt()} px from the bottom of the window`);
        await page.mouse.move(at.x, at.y); await page.mouse.wheel(0, 2000); await page.waitForTimeout(300);
        assert.ok(Math.abs(await endsAt()) <= 1, `after the wheel the end is ${await endsAt()} px from the bottom of the window`);
        const listed = () => page.locator('.cart-drawer__body').evaluate(e => e.scrollTop), before = await listed();
        await swipe('.cart-drawer__body', -60);
        assert.ok(await listed() > before, 'the list scrolls under a finger');
        for (const part of ['.cart-drawer__top button', '.cart-line:first-child .cart-line__remove', '.cart-line:last-child .cart-line__remove', '.cart-drawer__end p:last-child']) {
          const seen = await page.locator(part).evaluate(async e => { e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return r.top >= -1 && r.bottom <= innerHeight + 1 && e.contains(hit); });
          assert.ok(seen, `${part} can be reached`);
        }
      });
    }

    /* Each filter in turn, because the chosen one is bolder and has a check mark; then the cart with every product */
    for (const [width, height, percents] of [[320, 568, [100, 125, 150, 175, 200]], [360, 740, [150, 175, 200]], [375, 667, [188, 200]], [390, 844, [150, 175, 200]], [412, 915, [200]], [768, 1024, [175, 200]], [900, 800, [200]], [1024, 768, [200]], [1440, 900, [200]]]) {
      it(`${width} x ${height} at ${percents.join(', ')}%: no word splits in the page or the cart`, async t => {
        for (const percent of percents) {
          const page = await openAt(t, percent, { width, height, prepare: p => p.addInitScript(value => sessionStorage.setItem('fitfuel-cart', value), JSON.stringify(PRODUCTS.map(id => [id, 10]))) });
          await page.locator('.cart-button__count:visible').waitFor();
          const split = () => page.evaluate(() => {
            const range = document.createRange(), walker = document.createTreeWalker(document.querySelector('dialog[open]') ?? document.body, NodeFilter.SHOW_TEXT), found = [];
            while (walker.nextNode()) {
              const node = walker.currentNode, parent = node.parentElement;
              if (!parent.offsetWidth || parent.closest('.visually-hidden, .skip-link, .toast, dialog:not([open])')) continue;
              for (const { 0: word, index } of node.data.matchAll(/[\p{L}\p{N}'$.]+/gu)) {
                range.setStart(node, index); range.setEnd(node, index + word.length);
                if (new Set([...range.getClientRects()].filter(r => r.width > 0.5).map(r => Math.round(r.top))).size > 1) found.push(word);
              }
            }
            return found;
          });
          for (const filter of ['Snacks', 'Protein Bars', 'Energy Drinks', 'Best Sellers']) {
            await page.evaluate(name => document.querySelector(`.filters button[data-filter="${name}"]`).click(), filter); await page.waitForTimeout(60);
            assert.deepEqual(await split(), [], `${percent}%, ${filter} chosen`);
          }
          await page.evaluate(() => document.querySelector('.cart-button').click()); await page.waitForTimeout(300);
          assert.deepEqual(await split(), [], `${percent}%, in the cart`);
          await page.context().close();
        }
      });
    }

    for (const percent of [100, 150, 200]) {
      it(`${percent}%: the cart number never covers the word "Cart" (N12.1)`, async t => {
        for (const width of [320, 375, 768, 1440]) {
          for (const [lines, each] of [[1, 1], [1, 10], [4, 10], [11, 10]]) {
            const saved = JSON.stringify(PRODUCTS.slice(0, lines).map(id => [id, each]));
            const page = await openAt(t, percent, { width, height: 700, prepare: p => p.addInitScript(value => sessionStorage.setItem('fitfuel-cart', value), saved) });
            await page.locator('.cart-button__count:visible').waitFor();
            const { count, gap, top, inside } = await page.evaluate(() => { const box = s => document.querySelector(s).getBoundingClientRect(), number = box('.cart-button__count'); return { count: document.querySelector('.cart-button__count').textContent, gap: box('.cart-button span').left - number.right, top: number.top, inside: box('.cart-button').right <= innerWidth }; });
            assert.equal(count, String(lines * each));
            assert.ok(gap >= 2 && top >= 0 && inside, `${count} units at ${width} px: ${JSON.stringify({ gap, top, inside })}`);
            await page.context().close();
          }
        }
      });
    }
  });

  describe(`${design}: scripts off (FR-26)`, () => {
    for (const width of [320, 344, 360, 375, 390, 412, 768]) {
      it(`every Header and Footer link is whole at ${width} px, with large text and with wide spacing`, async t => {
        for (const [percent, spaced] of [[100, false], [125, false], [150, false], [200, false], [100, true]]) {
          const page = await openAt(t, percent, { width, height: 700, javaScriptEnabled: false, prepare: async p => { if (spaced) await p.route('**/css/*no-script.css', async route => { const response = await route.fetch(); await route.fulfill({ response, body: `${await response.text()}${SPACING}` }); }); } });
          const label = `${percent}%${spaced ? ' with wide spacing' : ''}`;
          const links = await page.$$eval('.site-header nav a, .site-footer nav a', list => list.map(a => { const range = document.createRange(); range.selectNodeContents(a); const { left, right, top } = range.getBoundingClientRect(); return { word: a.textContent, left, right, top: Math.round(top), lines: range.getClientRects().length }; }));
          assert.equal(links.length, 8);
          for (const link of links) assert.ok(link.left >= 0 && link.right <= width && link.lines === 1, `${label}: ${JSON.stringify(link)}`);
          if (percent === 100 && !spaced) assert.equal(new Set(links.slice(0, 4).map(link => link.top)).size, 1, 'one line at normal settings');
          await page.context().close();
        }
      });
    }
  });

  describe(`${design}: links to sections (03.2)`, () => {
    for (const [width, height] of [[768, 1024], [1024, 768], [1440, 900]]) {
      it(`stop exactly where they should at ${width} x ${height}, while the parts move in`, async t => {
        for (const id of ['products', 'benefits', 'about', 'reviews']) {
          const page = await open(t, { width, height });
          await page.waitForLoadState('networkidle'); await page.click(`.site-nav a[href="#${id}"]`); await page.waitForTimeout(700);
          /* design A: under the Header. Design B, whose Header floats: Products and Reviews fill the window, the other two start below the bar */
          const stop = at ? { products: 0, reviews: 0, about: 84, benefits: 108 }[id] : await page.locator('.site-header').evaluate(e => e.getBoundingClientRect().bottom);
          const off = await page.evaluate(s => document.getElementById(s).getBoundingClientRect().top, id) - stop;
          assert.ok(Math.abs(off) <= 1, `${id} is ${off} px off`);
          await page.context().close();
        }
      });
    }
  });
}
