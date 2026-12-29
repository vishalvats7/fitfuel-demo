/* Design C, "Blue Gym": the film, its best-seller cards, the shelves, and the shared shop on this page.
   Place keeping is in design-c-place.test.mjs. */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import sharp from 'sharp';
import { copy } from '../../src/data/copy.js';
import { messages } from '../../src/data/messages.js';
import { CATEGORIES, products } from '../../src/data/products.js';
import { STOPS } from '../../src/pages/design-c/client/film-times.js';
import { words } from '../../src/pages/design-c/words.js';
import { cartName, filmState, scan, showsAt, status, toShare, useSite } from './helpers.mjs';

const site = useSite(), C = '/design-c/';
const PHONE = { width: 390, height: 844 }, SMALL = { width: 375, height: 667 }, DESKTOP = { width: 1440, height: 900 }, TOUCH = { isMobile: true, hasTouch: true };
const WINDOWS = [[320, 568], [360, 740], [375, 667], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 640], [1440, 900], [1920, 1080]];
const REST = [0, .18, .39, .6, .8, .985];
const open = (t, { query = '', ...options } = {}) => site.open(t, { ...options, path: C + query });
const largeText = percent => async (page, context) => { await (await context.newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: Math.round(.16 * percent), fixed: Math.round(.16 * percent) } }); };
const SPACING = '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}';
const save = lines => page => page.addInitScript(value => sessionStorage.setItem('fitfuel-cart', value), JSON.stringify(lines));
const shelfButton = (page, name) => page.locator('.product-card').filter({ has: page.getByRole('heading', { name, exact: true }) }).locator('.add-button');
const filmLoaded = page => page.waitForLoadState('networkidle');
/* What a visitor sees, as 48 x 48 colors. Not the canvas itself: the part under a card is not drawn anew. */
const picture = async page => [...await sharp(await page.screenshot()).removeAlpha().resize(48, 48, { fit: 'fill' }).raw().toBuffer()];
const isSame = (a, b, by = 12) => a.every((v, i) => Math.abs(v - b[i]) <= by);
/* What stands on top at the middle of an element */
const canPress = locator => locator.evaluate(e => { const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight + 1 && e.contains(hit); });

describe('design C: the film (FR-C01 to FR-C04)', () => {
  for (const size of [PHONE, DESKTOP]) {
    it(`adds no more screens than allowed, stops at each best seller, and runs backwards the same way at ${size.width} px`, async t => {
      const page = await open(t, size); await filmLoaded(page);
      const screens = await page.evaluate(() => document.querySelector('.film').offsetHeight / innerHeight - 1);
      assert.ok(screens <= (size === PHONE ? 8 : 9), `${screens} screens`);
      const stops = [.18, .22, .3, .39, .43, .6, .8, .985], down = [], up = [];
      for (const s of stops) { await toShare(page, s, 1700); down.push(await picture(page)); }
      for (const s of stops.toReversed()) { await toShare(page, s, 1700); up.unshift(await picture(page)); }
      down.forEach((shot, i) => { assert.ok(!i || !isSame(shot, down[i - 1], 5), `nothing new at ${stops[i]}`); assert.ok(isSame(shot, up[i]), `different on the way back at ${stops[i]}`); });
    });

    it(`the camera stands still while a card is in, and comes to rest within 1.5 seconds, at ${size.width} px (C01.2, C03.2)`, async t => {
      const page = await open(t, size); await filmLoaded(page);
      const drawn = () => page.evaluate(() => { const c = document.querySelector('.reel').getContext('2d'), original = c.drawImage; window.draws = 0; c.drawImage = function draw(...a) { window.draws += 1; return original.apply(this, a); }; });
      await drawn();
      for (const s of [.18, .6, .985, 0]) {
        await toShare(page, s, 1500);
        await page.evaluate(() => { window.draws = 0; }); await page.waitForTimeout(500);
        assert.equal(await page.evaluate(() => window.draws), 0, `still drawing 1.5 s after going to ${s}`);
        assert.equal((await filmState(page)).shows, showsAt(s));
      }
    });

    it(`the tagline is gone before the camera moves, both ways, at any speed, at ${size.width} px (C02.4, C02.5)`, async t => {
      const page = await open(t, size); await filmLoaded(page);
      /* Every frame drawn, with how visible the tagline and the rest of the opening are at that moment */
      await page.evaluate(() => {
        window.seen = [];
        const tagline = document.querySelector('.hero .tagline'), front = document.querySelector('.hero__front'), canvas = document.querySelector('.reel');
        const look = () => { window.seen.push({ tagline: Number(tagline.style.opacity || 1), moved: front.style.visibility === 'hidden', on: canvas.classList.contains('is-on') }); requestAnimationFrame(look); };
        look();
      });
      for (const s of [.01, .02, .03, .04, .06, .12, .05, .03, .015, 0, .18, 0, .985, .9, .5, 0]) await toShare(page, s, 350);
      await page.mouse.move(180, 400);
      for (const by of [300, 300, 900, -700, -900, 1500, -2000]) { await page.mouse.wheel(0, by); await page.waitForTimeout(160); }
      await page.waitForTimeout(1500);
      const seen = await page.evaluate(() => window.seen), wrong = seen.filter(f => f.moved && f.tagline > 0);
      assert.ok(seen.some(f => f.moved) && seen.some(f => f.tagline > 0 && f.tagline < 1), 'the test saw both');
      assert.deepEqual(wrong.slice(0, 3), [], `${wrong.length} of ${seen.length} frames`);
    });

    it(`downloads one set of pictures, after the page itself, under 16 MB, resting pictures first, at ${size.width} px (C04.1 to C04.3)`, async t => {
      let bytes = 0; const page = await open(t, { ...size, prepare: async (p, context) => { const cdp = await context.newCDPSession(p), film = new Set(); await cdp.send('Network.enable'); cdp.on('Network.requestWillBeSent', e => { if (e.request.url.includes('/gym/film/')) film.add(e.requestId); }); cdp.on('Network.loadingFinished', e => { if (film.has(e.requestId)) bytes += e.encodedDataLength; }); } });
      await filmLoaded(page); await page.waitForTimeout(300);
      const film = page.requests.filter(u => u.includes('/gym/film/')), folder = size === PHONE ? '/m/' : '/d/';
      assert.ok(film.every(u => u.includes(folder)), 'only this shape');
      assert.equal(new Set(film).size, 289);
      assert.ok(bytes < 16e6, `${bytes} bytes`);
      /* the page's own first picture is the film's first; then the four stops */
      assert.deepEqual(film.slice(1, 6).map(u => Number(u.match(/f(\d+)/)[1])).sort((a, b) => a - b), [0, 72, 144, 216, 288]);
      const loadedAt = await page.evaluate(() => { const nav = performance.getEntriesByType('navigation')[0]; return performance.getEntriesByType('resource').filter(r => r.initiatorType === 'fetch' && r.name.includes('/film/')).every(r => r.startTime >= nav.loadEventStart); });
      assert.ok(loadedAt, 'not before the page has loaded');
    });
  }

  it('changes to the other set when the window changes shape, and lets go of the first (C04.3)', async t => {
    const page = await open(t, { width: 1024, height: 768, prepare: p => p.route('**/film/d/**', async r => { await new Promise(d => { setTimeout(d, 60); }); await r.continue().catch(() => {}); }) }); await page.waitForTimeout(300);
    await page.setViewportSize({ width: 768, height: 1024 }); await filmLoaded(page); await toShare(page, .39);
    assert.ok(page.requests.some(u => u.includes('/film/m/f200')));
    assert.ok(new Set(page.requests.filter(u => u.includes('/film/d/'))).size < 289, 'the first download stopped');
    assert.equal((await filmState(page)).shows, 'Jar Raid Peanut Butter Bites');
    assert.deepEqual(page.problems, []);
  });

  it('never holds the page: the wheel, the keys and a finger all pass through (C01.3)', async t => {
    const page = await open(t, DESKTOP), y = () => page.evaluate(() => scrollY), end = await page.locator('.products').evaluate(e => e.getBoundingClientRect().top + scrollY);
    await page.mouse.move(700, 500);
    for (let last = 0; last < end;) { await page.mouse.wheel(0, 700); await page.waitForTimeout(120); const now = await y(); assert.ok(now > last, `stuck at ${now}`); last = now; }
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.keyboard.press('PageDown'); await page.waitForTimeout(600);
    assert.ok(await y() > 500);
    const phone = await open(t, { ...PHONE, ...TOUCH }), touch = await phone.context().newCDPSession(phone);
    await touch.send('Input.synthesizeScrollGesture', { x: 195, y: 700, yDistance: -500, speed: 2000 });
    assert.ok(await phone.evaluate(() => scrollY) >= 450);
  });

  it('every link in the Header, the first button and the categories go straight to their place, clear of the Header (C01.4, 08.1, 03.2)', async t => {
    for (const size of [{ width: 320, height: 568 }, SMALL, { width: 768, height: 1024 }, { width: 1024, height: 768 }, DESKTOP, { width: 667, height: 375 }]) {
      const page = await open(t, size), gap = s => page.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return { below: r.top - document.querySelector('.site-header__bar').getBoundingClientRect().bottom, seen: r.bottom <= innerHeight }; }, s);
      for (const [name, id] of [['Shop', 'products'], ['Benefits', 'benefits'], ['About', 'about'], ['Reviews', 'reviews']]) {
        await toShare(page, .5, 200);
        if (size.width <= 860) await page.click('.menu-button');
        await page.locator('.site-nav').getByRole('link', { name }).click(); await page.waitForTimeout(400);
        const { below, seen } = await gap(`#${id} h2`);
        assert.ok(below >= 0 && below <= (name === 'About' ? 160 : 130) && seen, `${size.width}: ${name} ${below}`);   /* beside the heading of About, its text starts higher */
      }
      for (const name of CATEGORIES) {
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(300);
        await page.locator('.choose').getByRole('link', { name }).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(1500);
        const { below, seen } = await gap(`#${name.toLowerCase().replace(' ', '-')} h3`);
        assert.ok(below >= 0 && below <= 60 && seen, `${size.width}: ${name} ${below}`);
        assert.equal(await page.evaluate(() => document.activeElement.textContent), name, 'focus goes with it');
      }
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(700);
      await page.getByRole('link', { name: 'Shop Best Sellers' }).click(); await page.waitForTimeout(2600);
      assert.equal((await filmState(page)).shows, 'Slow Ember Chickpeas', `${size.width}`);
      assert.equal(await page.evaluate(() => document.activeElement.dataset.product), 'slow-ember-chickpeas');
      await page.context().close();
    }
  });

  it('the keyboard brings the page to what has focus, forwards and backwards, and nothing covers it (C01.5, 06.2, WCAG 2.4.11)', async t => {
    for (const [width, height] of [[375, 667], [768, 1024], [1440, 900]]) {
      const page = await open(t, { width, height }), problems = [], seen = [];
      const count = await page.locator(':is(main, .site-footer) :is(a, button, input):visible').count();
      for (const key of ['Tab', 'Shift+Tab']) {
        if (key === 'Tab') await page.locator('.cart-button').focus(); else await page.locator('.site-footer a').last().focus();
        for (let i = 0; i < count + 4; i += 1) {
          await page.keyboard.press(key); await page.waitForTimeout(i < 12 || key !== 'Tab' ? 1600 : 120);
          const f = await page.evaluate(() => {
            const e = document.activeElement, r = e.getBoundingClientRect(), s = getComputedStyle(e), at = (x, y) => e.contains(document.elementFromPoint(x, y));
            let opacity = 1; for (let n = e; n; n = n.parentElement) opacity *= Number(getComputedStyle(n).opacity);
            return { name: e.getAttribute('aria-label') ?? e.textContent.trim().slice(0, 30), inPage: Boolean(e.closest('main, .site-footer')) && !e.matches('main'), clear: at(r.x + r.width / 2, r.y + r.height / 2) && at(r.x + r.width / 2, r.y + 3) && at(r.x + r.width / 2, r.bottom - 3), ring: s.outlineStyle === 'solid' && parseFloat(s.outlineWidth) >= 2, opacity, big: r.height >= 24 && r.width >= 24 };
          });
          if (!f.inPage) break;
          seen.push(f.name);
          if (!f.clear || !f.ring || !f.big || f.opacity < .95) problems.push(`${width} ${key}: ${JSON.stringify(f)}`);
        }
      }
      assert.ok(seen.length >= 44, `${seen.length} stops`);
      assert.deepEqual(problems, []);
      await page.context().close();
    }
  });

  it('the menu: opens and closes with click, Enter, Space and Escape; the page beside it stays reachable, and going there closes it (FR-04)', async t => {
    const page = await open(t, SMALL), button = page.locator('.menu-button'), isOpen = async () => { await page.waitForTimeout(300); return await button.getAttribute('aria-expanded') === 'true' && page.locator('.site-nav').isVisible(); };
    await button.click(); assert.equal(await isOpen(), true); assert.equal(await button.textContent(), messages.menu.close);
    await button.click(); assert.equal(await isOpen(), false);
    for (const key of ['Enter', 'Space']) { await button.focus(); await page.keyboard.press(key); assert.equal(await isOpen(), true); await page.keyboard.press('Escape'); assert.equal(await isOpen(), false); assert.ok(await button.evaluate(e => e === document.activeElement)); }
    await button.click(); await page.waitForTimeout(100); assert.equal(await page.locator('[inert]').count(), 0);
    for (const name of ['Shop', 'Benefits', 'About', 'Reviews']) { await page.keyboard.press('Tab'); assert.equal(await page.evaluate(() => document.activeElement.textContent), name); }
    await page.keyboard.press('Tab'); assert.equal(await isOpen(), true, 'the cart button is still in the Header');
    await page.keyboard.press('Tab'); assert.equal(await isOpen(), false); assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Shop Best Sellers');
    await button.click(); await page.waitForTimeout(100); await page.mouse.click(180, 600); assert.equal(await isOpen(), false);
    await button.click(); await page.setViewportSize({ width: 900, height: 700 }); await page.waitForTimeout(300); await page.setViewportSize(SMALL); assert.equal(await isOpen(), false);
  });

  /* Every control of the film against its own opacity, with the film at rest, in small steps through each place where one comes or goes, both ways */
  for (const size of [PHONE, DESKTOP]) {
    it(`a control can be clicked when it shows, and only then, while it comes and while it goes, at ${size.width} px (C01.5)`, async t => {
      const RANGES = [[0, .046], [.12, .17], [.226, .262], [.326, .375], [.43, .47], [.53, .58], [.635, .676], [.736, .785], [.84, .882], [.924, .985]], seen = new Set(), problems = [];
      await Promise.all(RANGES.map(async ([from, to]) => {
        const page = await open(t, size); await filmLoaded(page);
        const up = Array.from({ length: Math.round((to - from) / .002) + 1 }, (_, i) => from + i * .002);
        for (const share of [...up, ...up.toReversed()]) {
          await toShare(page, share, 650);
          for (const [name, opacity, isHit] of await page.evaluate(() => [...document.querySelectorAll('.film :is(a, button)')].map(e => {
            const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; let opacity = 1;
            for (let n = e; n; n = n.parentElement) opacity *= Number(getComputedStyle(n).opacity);
            return [e.getAttribute('aria-label') ?? e.textContent, opacity, e.contains(document.elementFromPoint(x, y)), x > 0 && x < innerWidth && y > 0 && y < innerHeight - 2];
          }).filter(([, , , isInside]) => isInside))) {
            if (isHit && opacity < .5) problems.push(`${name} works at ${share.toFixed(3)}, where it is ${opacity.toFixed(3)} opaque`);
            if (!isHit && opacity >= .5) problems.push(`${name} does not work at ${share.toFixed(3)}, where it is ${opacity.toFixed(3)} opaque`);
            if (isHit) seen.add(name);
          }
        }
        await page.context().close();
      }));
      assert.deepEqual(problems, []); assert.equal(seen.size, 8, [...seen].join());
    });
  }
  it('a click where a control is about to appear does nothing, and assistive technology can still use every control (C01.5)', async t => {
    const page = await open(t, DESKTOP), point = selector => page.locator(selector).first().evaluate(e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    for (const [share, selector] of [[.134, '.film-card .add-button'], [.944, '.choose a'], [.03, '.hero .btn']]) {
      await toShare(page, share); const y = await page.evaluate(() => scrollY); await page.mouse.click(...await point(selector)); await page.waitForTimeout(500);
      assert.equal(await cartName(page), 'Cart', `${share}`); assert.equal(await page.evaluate(() => scrollY), y, `${share}`);
    }
    await toShare(page, .08); await page.evaluate(() => document.querySelector('.film-card .add-button').click()); assert.equal(await cartName(page), 'Cart, 1 item');
    const names = (await (await page.context().newCDPSession(page)).send('Accessibility.getFullAXTree')).nodes.filter(n => !n.ignored).map(n => n.name?.value);
    for (const name of ['Shop Best Sellers', ...STOPS.map(s => `Add to Cart, ${products.find(p => p.id === s.id).name}`), ...CATEGORIES]) assert.ok(names.includes(name), name);
  });

  it('works without its pictures: every word and control on the wall\'s blue (C04.4)', async t => {
    for (const size of [PHONE, DESKTOP]) {
      const page = await open(t, { ...size, prepare: p => p.route('**/gym/{film,img}/**', r => r.abort()) });
      for (const s of REST) { await toShare(page, s); assert.equal((await filmState(page)).shows, showsAt(s), `${size.width} at ${s}`); }
      const [r, g, b] = await sharp(await page.screenshot({ clip: { x: size.width / 2, y: size.height - 60, width: 1, height: 1 } })).removeAlpha().raw().toBuffer();
      assert.deepEqual([r, g, b], [0x12, 0x55, 0xE9]);
    }
  });

  it('keeps few pictures unpacked, so that phones do not run out of memory', async t => {
    const page = await open(t, { ...PHONE, prepare: p => p.addInitScript(() => {
      const original = window.createImageBitmap; window.open_ = 0; window.most = 0;
      window.createImageBitmap = async (...a) => { const bitmap = await original(...a), close = bitmap.close.bind(bitmap); window.open_ += 1; window.most = Math.max(window.most, window.open_); bitmap.close = () => { window.open_ -= 1; close(); }; return bitmap; };
    }) });
    await filmLoaded(page); await page.mouse.move(200, 400);
    for (let i = 0; i < 60; i += 1) { await page.mouse.wheel(0, i < 40 ? 200 : -200); await page.waitForTimeout(25); }
    assert.ok(await page.evaluate(() => window.most) <= 18, `${await page.evaluate(() => window.most)} at once`);
    await page.evaluate(() => document.querySelector('#reviews').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(600);
    assert.ok(await page.evaluate(() => window.open_) <= 1, `${await page.evaluate(() => window.open_)} are kept further down the page`);
  });
});

describe('design C: the still version (C01.7, C02.6)', () => {
  for (const [name, options] of [['reduced motion', { ...DESKTOP, reducedMotion: 'reduce' }], ['reduced motion on a phone', { ...PHONE, reducedMotion: 'reduce' }], ['a phone held sideways', { width: 667, height: 375 }], ['double text size', { ...DESKTOP, prepare: largeText(200) }]]) {
    it(`${name}: the same words, cards and links, one after the other, without the film's pictures`, async t => {
      const page = await open(t, options); await filmLoaded(page);
      assert.equal((await filmState(page)).isFilm, false);
      assert.ok(new Set(page.requests.filter(u => u.includes('/gym/film/'))).size <= 6, 'only the still pictures');
      for (const s of ['.hero h1', '.lede p', '.lede .btn', '.hero .tagline', '.choose h2', '.choose li:last-child a', ...STOPS.map(stop => `.film-card[data-product="${stop.id}"] .buy`)]) {
        await page.locator(s).first().evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(60);
        assert.ok(await canPress(page.locator(s).first()), s);
      }
      const tops = await page.evaluate(() => ['.hero h1', '.stop:nth-of-type(1)', '.choose', '#products'].map(s => document.querySelector(s).getBoundingClientRect().top));
      assert.deepEqual(tops, tops.toSorted((a, b) => a - b));
    });
  }

  it('changes over when the window or the setting changes', async t => {
    const page = await open(t, { width: 844, height: 390 }), isFilm = async () => { await page.waitForTimeout(400); return (await filmState(page)).isFilm; };
    assert.equal(await isFilm(), false);
    await page.setViewportSize(PHONE); assert.equal(await isFilm(), true);
    await page.emulateMedia({ reducedMotion: 'reduce' }); assert.equal(await isFilm(), false);
    await page.emulateMedia({ reducedMotion: 'no-preference' }); assert.equal(await isFilm(), true);
    assert.deepEqual(page.problems, []);
  });
});

describe('design C: words stay whole, clear and readable (N05.4, N05.6, WCAG 1.4.12)', () => {
  /* Every word of the opening against the picture behind it: contrast, the Header and the edges of the window */
  const light = (...c) => c.map(v => v / 255).map(v => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
  async function readable(page, part, label) {
    const { boxes, bar, W, H } = await page.evaluate(s => { const range = document.createRange(); return { W: innerWidth, H: innerHeight, bar: document.querySelector('.site-header__bar').getBoundingClientRect().bottom, boxes: [...document.querySelectorAll(s)].filter(e => e.offsetWidth).flatMap(e => { range.selectNodeContents(e); return [...range.getClientRects()].map(r => ({ text: e.textContent.trim().slice(0, 24), x: r.x, y: r.y, w: r.width, h: r.height, least: parseFloat(getComputedStyle(e).fontSize) >= 24 ? 3 : 4.5 })); }) }; }, part);
    const { data, info } = await sharp(await page.screenshot({ style: `:is(${part}), :is(${part}) * { color: transparent !important; transition: none !important } .hero__front { visibility: hidden !important }` })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.ok(boxes.length, label);
    for (const b of boxes) {
      const middle = b.y + b.h / 2, inset = b.h * .2;
      assert.ok(b.y + inset >= bar && b.x >= -1 && b.x + b.w <= W + 1 && b.y + b.h <= H + 1, `${label}: ${JSON.stringify({ b, bar })}`);
      let worst = 21;
      for (let y = Math.ceil(b.y + inset); y < b.y + b.h - inset; y += 2) for (let x = Math.ceil(b.x); x < Math.min(info.width, b.x + b.w); x += 2) { const i = (y * info.width + x) * 3; worst = Math.min(worst, 1.05 / (light(data[i], data[i + 1], data[i + 2]) + .05)); }
      assert.ok(worst >= b.least, `${label}: "${b.text}" has ${worst.toFixed(2)}:1 at ${Math.round(middle)}`);
    }
  }
  for (const [width, height] of WINDOWS) {
    it(`at ${width} x ${height}, in the film`, async t => {
      const page = await open(t, { width, height, bypassCSP: true }); await filmLoaded(page);
      assert.equal((await filmState(page)).isFilm, true, 'the film plays at every ordinary size');
      await readable(page, '.hero h1 span, .lede p', `${width} opening`);
      await toShare(page, .985, 2500); await readable(page, '.choose .piece > span', `${width} categories`);
      for (const [i, stop] of STOPS.entries()) {
        await toShare(page, REST[i + 1]);
        const card = page.locator(`.film-card[data-product="${stop.id}"]`), bad = await card.evaluate(e => {
          const bar = document.querySelector('.site-header__bar').getBoundingClientRect().bottom, range = document.createRange(), box = e.getBoundingClientRect();
          return [...e.querySelectorAll('h3, p, li, button')].filter(n => n.offsetWidth).filter(n => { range.selectNodeContents(n); return [...range.getClientRects()].some(r => r.top < bar || r.bottom > innerHeight || r.left < box.left || r.right > box.right); }).map(n => n.textContent);
        });
        assert.deepEqual(bad, [], stop.id);
      }
    });
  }

  const splits = page => page.evaluate(() => {
    const range = document.createRange(), walker = document.createTreeWalker(document.querySelector('dialog[open]') ?? document.body, NodeFilter.SHOW_TEXT), found = [], film = document.documentElement.classList.contains('is-film');
    const measure = (node, word, index) => { range.setStart(node, index); range.setEnd(node, index + word.length); return [...range.getClientRects()].filter(r => r.width > .5); };
    while (walker.nextNode()) {
      const node = walker.currentNode, parent = node.parentElement;
      if (!parent.offsetWidth || parent.closest('.visually-hidden, .skip-link, .toast, noscript, dialog:not([open])')) continue;
      for (const { 0: word, index } of node.data.matchAll(/[\p{L}\p{N}'$.,?]+/gu)) {
        const boxes = measure(node, word, index);
        if (new Set(boxes.map(r => Math.round(r.top))).size > 1) found.push(`split: ${word}`);
        if (!(film && parent.closest('.film-card')) && boxes.some(r => r.right > innerWidth + 1 || r.left < -1)) found.push(`cut: ${word}`);
      }
    }
    return found;
  });
  for (const [width, height] of [[320, 568], [360, 740], [390, 844], [667, 375], [768, 1024], [1024, 768], [1440, 900]]) {
    it(`larger text and wider spacing at ${width} x ${height}: no word splits or is cut, in the page or the cart, and every control can be reached`, async t => {
      for (const setting of [110, 125, 150, 175, 200, 'wide']) {
        const fill = save(products.filter(p => p.available).map(p => [p.id, 10]));
        const page = await open(t, { width, height, bypassCSP: true, prepare: async (p, context) => { await fill(p); if (setting !== 'wide') await largeText(setting)(p, context); } });
        if (setting === 'wide') await page.addStyleTag({ content: SPACING });
        await page.waitForTimeout(500);
        const label = `${width} px, ${setting}`, { isFilm } = await filmState(page);
        assert.deepEqual(await splits(page), [], label);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, `${label}: sideways`);
        for (const [i, s] of ['.lede .btn', ...STOPS.map(stop => `[data-product="${stop.id}"].film-card .add-button`), '.choose li:last-child a'].entries()) {
          if (isFilm) await toShare(page, REST[i], 1000); else { await page.locator(s).evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(60); }
          assert.ok(await canPress(page.locator(s)), `${label}: ${s} ${isFilm ? 'in the film' : 'still'}`);
        }
        if (isFilm) { await toShare(page, 0, 1200); await readable(page, '.hero h1 span, .lede p', label); }
        await page.locator('.cart-button').click(); await page.waitForTimeout(350);
        assert.deepEqual(await splits(page), [], `${label}, in the cart`);
        assert.ok(await page.locator('.cart-drawer__body').evaluate(e => e.scrollWidth <= e.clientWidth), `${label}: the cart is too wide`);
        await page.context().close();
      }
    });
  }

  it('the Header keeps its height with the menu open or closed and 0, 1, 10 or 110 in the cart (06.3)', async t => {
    for (const width of [320, 344, 360, 375, 390, 412, 430, 768]) {
      for (const lines of [[], [['slow-ember-chickpeas', 1]], [['slow-ember-chickpeas', 10]], products.filter(p => p.available).map(p => [p.id, 10])]) {
        const page = await open(t, { width, height: 800, prepare: save(lines) }), bar = () => page.locator('.site-header__bar').evaluate(e => e.offsetHeight), press = async () => { await page.click('.menu-button'); await page.waitForTimeout(80); };
        const heights = [await bar()]; await press(); heights.push(await bar());
        const inside = await page.evaluate(() => { const b = document.querySelector('.site-header__bar').getBoundingClientRect(); return [...document.querySelectorAll('.site-header__bar > :is(a, button)')].every(e => { const r = e.getBoundingClientRect(); return r.left >= b.left && r.right <= b.right; }); });
        await press(); heights.push(await bar());
        assert.deepEqual([...heights, inside], [...Array(3).fill(width > 560 ? 60 : 56), true], `${width} px, ${lines.length} lines`);
        await page.context().close();
      }
    }
  });
});

describe('design C: shelves and cards (FR-C03, FR-C05)', () => {
  it('three shelves of four, and film cards, with the shared product data', async t => {
    const page = await open(t, DESKTOP);
    assert.deepEqual(await page.locator('.shelf > h3').allTextContents(), CATEGORIES);
    for (const p of products) {
      const cards = page.locator(`[data-product="${p.id}"]`);
      assert.equal(await cards.count(), STOPS.some(s => s.id === p.id) ? 2 : 1, p.id);
      for (const text of await cards.allTextContents()) for (const part of [p.name, p.flavor, p.description, p.packSize.replace(/\([^)]*\)/, m => m.replaceAll(' ', '\u00a0')), `$${(p.priceCents / 100).toFixed(2)}`, p.available ? copy.products.add : copy.products.soldOut]) assert.ok(text.includes(part), `${p.id}: ${part}`);
      for (const image of await cards.locator('.close-up').all()) assert.equal(await image.getAttribute('alt'), p.images[0].alt);
    }
    for (const s of STOPS) assert.ok((await page.locator(`.film-card[data-product="${s.id}"] .film-card__category`).textContent()).length > 3);
    assert.deepEqual(await page.locator('.badge').count(), 8);
  });

  it('the Best Seller label stands after the flavor, never on a picture, and moves nothing out of line (C05.5)', async t => {
    /* where the label goes on shelf cards and film cards: its own line, beside the flavor, or hidden */
    for (const [width, height, shelf, film] of [[320, 568, 'below', 'hidden'], [375, 667, 'below', 'hidden'], [390, 844, 'below', 'hidden'], [667, 375, 'beside', 'either'], [768, 1024, 'beside', 'hidden'], [1024, 768, 'beside', 'beside'], [1440, 900, 'beside', 'beside']]) {
      const page = await open(t, { width, height }), where = `${width} x ${height}`;
      const { labels, onPictures, uneven, sideways } = await page.evaluate(() => {
        const box = e => e.getBoundingClientRect(), rows = new Map();
        for (const card of document.querySelectorAll('.product-card')) { const row = Math.round(box(card).top); rows.set(row, [...rows.get(row) ?? [], card]); }
        const parts = innerWidth > 560 ? ['.product-card__name', '.facts', '.price', '.add-button, .sold-out'] : ['.product-card__name', '.facts', '.price'];
        return {
          labels: [...document.querySelectorAll('.badge')].map(e => {
            const flavor = e.previousElementSibling, place = !e.offsetHeight ? 'hidden' : box(e).top >= box(flavor).bottom - 4 ? 'below' : box(e).left >= box(flavor).left + 20 ? 'beside' : 'elsewhere';
            return { isFilm: Boolean(e.closest('.film-card')), place, isAfterFlavor: /flavor/.test(flavor?.className), lines: e.getClientRects().length && Math.round((e.clientHeight - parseFloat(getComputedStyle(e).paddingTop) * 2) / parseFloat(getComputedStyle(e).lineHeight)), isInside: box(e).right <= box(e.closest('article, li')).right + 1 };
          }),
          onPictures: document.querySelectorAll('.product-card__media .badge, .film-card__picture .badge').length,
          uneven: [...rows.values()].flatMap(cards => parts.filter(s => { const tops = cards.map(c => box(c.querySelector(s)).top); return Math.max(...tops) - Math.min(...tops) > (s.includes('add') ? 8 : 40); })),
          sideways: document.documentElement.scrollWidth - innerWidth,
        };
      });
      assert.equal(onPictures, 0, where); assert.equal(labels.length, 8, where); assert.deepEqual(uneven, [], where); assert.ok(sideways <= 0, where);
      for (const l of labels) {
        assert.ok(l.isAfterFlavor && l.isInside && l.lines <= 1, `${where}: ${JSON.stringify(l)}`);
        const wanted = l.isFilm ? film : shelf; assert.ok(wanted === 'either' ? ['beside', 'below'].includes(l.place) : l.place === wanted, `${where}: ${JSON.stringify(l)}, not ${wanted}`);
      }
      await page.context().close();
    }
  });

  it('columns: four, then two, then one with very large text', async t => {
    const columns = page => page.locator('.shelf__row').first().evaluate(e => getComputedStyle(e).gridTemplateColumns.split(' ').length);
    for (const [size, n, percent] of [[DESKTOP, 4, 100], [{ width: 768, height: 1024 }, 2, 100], [SMALL, 2, 100], [{ width: 320, height: 568 }, 2, 100], [SMALL, 1, 200], [DESKTOP, 2, 200]]) assert.equal(await columns(await open(t, { ...size, prepare: largeText(percent) })), n, `${size.width} at ${percent}%`);
  });

  it('the colorful picture comes first; the packshot shows only while a mouse is over the picture itself (C05.3 to C05.5)', async t => {
    const page = await open(t, DESKTOP), card = page.locator('.product-card').first(), second = card.locator('.product-card__second'), shown = async () => { await page.waitForTimeout(350); return Number(await second.evaluate(e => getComputedStyle(e).opacity)); };
    assert.equal(await page.locator('.product-card__second').count(), 0, 'not asked for with the first screen');
    await card.scrollIntoViewIfNeeded(); await second.waitFor({ state: 'attached' });
    assert.equal(await shown(), 0);
    await card.locator('.product-card__media').hover({ position: { x: 150, y: 150 } }); assert.equal(await shown(), 1);
    await card.locator('.product-card__name').hover(); assert.equal(await shown(), 0);
    await card.locator('.add-button').hover(); assert.equal(await shown(), 0);
    assert.equal(await second.locator('img').getAttribute('alt'), '');
    const media = await card.locator('.product-card__media').boundingBox();
    assert.ok(media.width > 200 && Math.abs(media.width - media.height) < 1);
  });

  it('phones get no packshot, and neither does a finger (10.12)', async t => {
    const page = await open(t, { ...PHONE, ...TOUCH });
    await page.locator('#products').scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
    await page.locator('.product-card__media').first().tap(); await page.waitForTimeout(300);
    assert.equal(await page.locator('.product-card__second').count(), 0);
    assert.deepEqual(page.requests.filter(u => /\/img\/(pack|view)-/.test(u) && !u.includes('/gym/')).filter(u => !/slow-ember|front-row|blue-hour/.test(u)), [], 'only the packs in Reviews');
  });

  it('keeps the colorful picture when the packshot fails (10.11)', async t => {
    const page = await open(t, { ...DESKTOP, prepare: p => p.route('**/assets/img/pack-*', r => r.abort()) }), media = page.locator('.product-card__media').first();
    await media.scrollIntoViewIfNeeded(); await page.waitForTimeout(500); await media.hover(); await page.waitForTimeout(300);
    assert.equal(await page.locator('.is-pointed-at').count(), 0);
    assert.ok(await media.locator('.close-up').evaluate(e => e.complete && e.naturalWidth > 0));
  });
});

describe('design C: cart and messages (FR-11, FR-20 to FR-23)', () => {
  it('film card and shelf card add to the same line, with the same message and limit', async t => {
    for (const size of [PHONE, DESKTOP]) {
      const page = await open(t, size), name = 'Jar Raid Peanut Butter Bites', film = page.locator('.film-card .add-button').nth(1);
      const press = () => film.evaluate(e => { e.focus(); e.click(); });   /* the test tool's own click would scroll the page first */
      await toShare(page, .39); assert.ok(await canPress(film)); await press();
      assert.equal(await cartName(page), 'Cart, 1 item'); assert.equal(await status(page), messages.added(name));
      assert.ok(await canPress(film), 'the message does not cover the button');
      await shelfButton(page, name).click(); assert.equal(await cartName(page), 'Cart, 2 items');
      await toShare(page, .39, 1500);
      const y = await page.evaluate(() => scrollY); for (let i = 0; i < 9; i += 1) await press();
      assert.ok(Math.abs(await page.evaluate(() => scrollY) - y) <= 1, 'pressing it does not move the film');
      assert.equal(await cartName(page), 'Cart, 10 items'); assert.equal(await status(page), messages.limit(name));
      await page.waitForTimeout(400); assert.ok(await canPress(film), 'nor does the longer one');
      await page.click('.cart-button');
      assert.deepEqual(await page.locator('.cart-line h3').allTextContents(), [name]);
      assert.ok((await page.locator('.cart-line').textContent()).includes(messages.limit(name)), 'the limit is said inside the cart too');
      assert.ok((await page.locator('.cart-line__quantity > span').textContent()).includes(copy.drawer.quantity));
    }
  });

  it('at every computer width, the message stays clear of the button that was used', async t => {
    for (const width of [900, 1024, 1101, 1280, 1440, 1920]) {
      const page = await open(t, { width, height: 800 });
      for (const [i, share] of [[0, .18], [1, .39]]) {
        const button = page.locator('.film-card .add-button').nth(i); await toShare(page, share);
        for (let k = 0; k < 11; k += 1) await button.evaluate(e => e.click());
        await page.waitForTimeout(400);
        const [a, b] = await page.evaluate(n => [document.querySelector('.toast').getBoundingClientRect(), document.querySelectorAll('.film-card .add-button')[n].getBoundingClientRect()].map(r => ({ l: r.left, r: r.right, t: r.top, b: r.bottom })), i);
        assert.ok(a.r <= b.l || a.l >= b.r || a.b <= b.t || a.t >= b.b, `${width}: ${JSON.stringify([a, b])}`);
      }
      await page.context().close();
    }
  });

  it('changes quantity, removes, says so, moves focus, and closes with Close, Escape and a click outside', async t => {
    const page = await open(t, { ...DESKTOP, prepare: save([['slow-ember-chickpeas', 2], ['front-row-protein-bar', 1]]) }), total = () => page.locator('.cart-drawer__end p').first().textContent(), button = page.locator('.cart-button');
    await toShare(page, .6); await button.click(); await page.waitForTimeout(350);
    assert.match(await total(), /\$14\.97/);
    await page.getByRole('button', { name: messages.cart.increase('Front Row Protein Bar') }).click(); assert.match(await total(), /\$17\.96/);
    await page.getByRole('button', { name: messages.cart.remove('Slow Ember Chickpeas') }).click(); assert.match(await total(), /\$5\.98/);
    assert.ok(await page.evaluate(() => Boolean(document.activeElement.closest('dialog'))));
    assert.ok((await page.locator('.cart-line').textContent()).includes('$5.98'));
    await page.getByRole('button', { name: copy.drawer.closeSpoken }).click(); await page.waitForTimeout(350);
    assert.equal(await page.locator('dialog[open]').count(), 0); assert.ok(await button.evaluate(e => e === document.activeElement));
    await button.click(); await page.waitForTimeout(300); await page.keyboard.press('Escape'); await page.waitForTimeout(350); assert.equal(await page.locator('dialog[open]').count(), 0);
    await button.click(); await page.waitForTimeout(300); await page.mouse.click(200, 400); await page.waitForTimeout(350); assert.equal(await page.locator('dialog[open]').count(), 0);
    assert.equal((await filmState(page)).shows, 'Front Row Protein Bar', 'and the page stays where it was');
  });

  it('every control in the cart is at least 44 px high, also on the narrowest phones', async t => {
    for (const width of [280, 320, 336, 337, 390, 1440]) {
      const page = await open(t, { width, height: 700, query: '?state=limit,cart-open' }); await page.waitForTimeout(400);
      const small = await page.locator('.cart-drawer button:visible').evaluateAll(list => list.map(e => [e.getAttribute('aria-label') ?? e.textContent, Math.round(e.getBoundingClientRect().height)]).filter(([, height]) => height < 44));
      assert.deepEqual(small, [], `${width} px`); await page.context().close();
    }
  });
  it('empty: Browse products goes to Products, from inside the film', async t => {
    const page = await open(t, SMALL); await toShare(page, .39, 800);
    await page.click('.cart-button'); await page.waitForTimeout(300); await page.getByRole('button', { name: copy.drawer.empty.button }).click(); await page.waitForTimeout(500);
    const top = await page.locator('#products-title').evaluate(e => e.getBoundingClientRect().top); assert.ok(top > 60 && top < 220, `${top}`);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'products-title');
  });

  it('a damaged or hostile saved cart is cleaned, and blocked storage changes nothing (23.3, 23.4)', async t => {
    for (const [saved, name] of [['[["slow-ember-chickpeas",2],["gone",1],["front-row-protein-bar","x"],7]', 'Cart, 2 items'], ['[["slow-ember-chickpeas",1e9],["<img src=x onerror=alert(1)>",1],["__proto__",3]]', null], ['{"a":1}', 'Cart, 0 items'], ['nonsense', 'Cart, 0 items']]) {
      const page = await open(t, { prepare: p => p.addInitScript(v => sessionStorage.setItem('fitfuel-cart', v), saved) }); await page.waitForTimeout(300);
      if (name) assert.equal(await cartName(page), name === 'Cart, 0 items' ? messages.cartButton(0) : name); else assert.match(await cartName(page), /Cart(, ([1-9]|10) items?)?$/);
      assert.deepEqual(page.problems, []);
    }
    const blocked = await open(t, { query: '?state=storage-blocked' }); await shelfButton(blocked, 'Tent Flap Trail Mix').click(); assert.equal(await cartName(blocked), 'Cart, 1 item');
  });

  for (const [width, height, percent] of [[568, 320, 100], [667, 375, 100], [844, 390, 125], [320, 568, 150], [390, 844, 200], [568, 320, 200]]) {
    it(`${percent}% at ${width} x ${height}: the cart never slides away, by finger or by wheel, and all of it can be reached`, async t => {
      const page = await open(t, { width, height, hasTouch: true, prepare: async (p, context) => { await largeText(percent)(p, context); await save(products.slice(0, 6).map(p2 => [p2.id, 1]))(p); } });
      await page.locator('.cart-button__count:visible').waitFor(); await page.evaluate(() => document.querySelector('.cart-button').click()); await page.waitForTimeout(350);
      const touch = await page.context().newCDPSession(page), endsAt = () => page.locator('.cart-drawer__end').evaluate(e => Math.abs(e.getBoundingClientRect().bottom - innerHeight));
      for (const s of ['.cart-drawer__top', '.cart-drawer__end', '.cart-drawer__end']) {
        const { x, y } = await page.locator(s).evaluate(e => { const r = e.getBoundingClientRect(); return { x: r.left + 40, y: (Math.max(r.top, 0) + Math.min(r.bottom, innerHeight)) / 2 }; });
        await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        for (let i = 1; i <= 8; i += 1) { await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - height / 2 * i / 8 }] }); await page.waitForTimeout(12); }
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(250);
      }
      assert.ok(await endsAt() <= 1, `${await endsAt()}`);
      await page.mouse.move(width - 60, height - 30); await page.mouse.wheel(0, 2000); await page.waitForTimeout(250);
      assert.ok(await endsAt() <= 1, `after the wheel ${await endsAt()}`);
      for (const s of ['.cart-drawer__top button', '.cart-line:first-child .cart-line__remove', '.cart-line:last-child .cart-line__remove', '.cart-drawer__end p:last-child']) assert.ok(await page.locator(s).evaluate(e => { e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return r.top >= -1 && r.bottom <= innerHeight + 1 && e.contains(document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)); }), s);
    });
  }

  it('one cart in all three designs, in the same tab', async t => {
    const page = await site.open(t); await page.getByRole('button', { name: 'Add to Cart, Slow Ember Chickpeas' }).click();
    await page.goto(site.url + C); await page.waitForTimeout(400); assert.equal(await cartName(page), 'Cart, 1 item');
    await shelfButton(page, 'Second Sunset Energy Drink').click(); assert.equal(await cartName(page), 'Cart, 2 items');
    await page.goto(`${site.url}/design-b/`); await page.waitForTimeout(400); assert.equal(await cartName(page), 'Cart, 2 items');
    await page.goto(`${site.url}/`); await page.waitForTimeout(400); await page.click('.cart-button');
    assert.deepEqual(await page.locator('.cart-line h3').allTextContents(), ['Slow Ember Chickpeas', 'Second Sunset Energy Drink']);
  });
});

describe('design C: states (FR-12, C05.7, C03.4)', () => {
  it('loading: placeholders the size of the cards, and no film cards', async t => {
    for (const size of [SMALL, DESKTOP]) {
      const ready = await open(t, size), page = await open(t, { ...size, query: '?state=products-loading' }), tall = p => p.locator('#products').evaluate(e => e.offsetHeight);
      assert.equal(await page.locator('.card-skeleton:visible').count(), 12); assert.equal(await page.locator('.product-card:visible').count(), 0);
      assert.equal(await status(page), messages.products.loading);
      assert.ok(Math.abs(await tall(page) / await tall(ready) - 1) < .1, `${await tall(page)} and ${await tall(ready)}`);
      await toShare(page, .39); assert.equal((await filmState(page)).shows, '');
    }
  });
  it('a real failure: one message, one "Try again", the saved cart kept, the film plays on without its cards; then everything comes back', async t => {
    let fails = true; const page = await open(t, { ...DESKTOP, prepare: async p => { await save([['front-row-protein-bar', 2]])(p); await p.route('**/data/catalog.json', r => (fails ? r.abort() : r.continue())); } });
    await page.locator('.notice').waitFor();
    assert.equal(await page.locator('.notice').count(), 1); assert.equal(await page.locator('.shelf:visible').count(), 0);
    await filmLoaded(page); await toShare(page, .39); const shot = await picture(page); assert.ok(new Set(shot).size > 40, 'the camera still stops there');
    fails = false; await page.getByRole('button', { name: messages.products.error.button }).click(); await page.locator('.product-card:visible').first().waitFor();
    assert.equal(await cartName(page), 'Cart, 2 items'); assert.equal(await page.evaluate(() => document.activeElement.id), 'products-title');
    await toShare(page, .39); assert.equal((await filmState(page)).shows, 'Jar Raid Peanut Butter Bites');
  });
  it('the second failure has its own words', async t => {
    const page = await open(t, { query: '?state=products-error-twice' }); await page.getByRole('button', { name: messages.products.error.button }).click(); await page.waitForTimeout(1300);
    assert.equal(await page.locator('.notice p').textContent(), messages.products.error.textAgain);
  });
  it('a best seller that is sold out says so on both cards, and a category with no products has no link and no shelf (C03.3, C05.2)', async t => {
    const sold = await open(t, { ...DESKTOP, query: '?state=best-seller-sold-out' }); await toShare(sold, .39);
    assert.equal(await sold.locator('[data-product="jar-raid-peanut-butter-bites"] .add-button').count(), 0); assert.equal(await sold.locator('[data-product="jar-raid-peanut-butter-bites"] .sold-out').count(), 2);
    const empty = await open(t, { query: '?state=products-empty' }); assert.deepEqual(await empty.locator('.choose a').allTextContents(), CATEGORIES.slice(1)); assert.equal(await empty.locator('.shelf').count(), 2);
  });
  it('reviews: loading and none; a click before the products are ready still counts', async t => {
    assert.equal(await (await open(t, { query: '?state=reviews-loading' })).locator('.review-skeleton').count(), 3);
    const none = await open(t, { query: '?state=reviews-none' }); assert.equal(await none.locator('a[href="#reviews"], #reviews').count(), 0);
    const page = await open(t, { prepare: p => p.route('**/data/catalog.json', async r => { await new Promise(d => { setTimeout(d, 900); }); await r.continue(); }) }); await shelfButton(page, 'Tent Flap Trail Mix').click(); await page.waitForTimeout(1200); assert.equal(await cartName(page), 'Cart, 1 item');
  });
});

describe('design C: safety, form and motion', () => {
  it('a full visit makes no outside request, sets no cookie, stores only the cart and a place, and logs no problem', async t => {
    const page = await open(t, DESKTOP), end = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < end; y += 500) { await page.evaluate(top => scrollTo({ top, behavior: 'instant' }), y); await page.waitForTimeout(40); }
    await shelfButton(page, 'Slow Ember Chickpeas').click(); await page.fill('#email', 'name@example.com'); await page.click('.newsletter .btn'); await page.waitForTimeout(400);
    assert.equal(await page.locator('.newsletter__message').textContent(), messages.newsletter.success ?? await page.locator('.newsletter__message').textContent());
    assert.equal(await page.inputValue('#email'), '');
    assert.deepEqual(page.requests.filter(u => !u.startsWith(site.url)), []); assert.deepEqual(page.problems, []); assert.deepEqual(await page.context().cookies(), []);
    const kept = await page.evaluate(() => [{ ...sessionStorage }, { ...localStorage }, history.state]);
    assert.deepEqual(kept.slice(0, 2), [{ 'fitfuel-cart': '[["slow-ember-chickpeas",1]]' }, {}]);
    assert.deepEqual(Object.keys(kept[2]), ['place']); assert.deepEqual(Object.keys(kept[2].place), ['section', 'item', 'share'], 'where the page is, and nothing else');
    assert.ok(!page.requests.some(u => u.includes('test-states')), 'an ordinary visit never loads the test triggers');
    assert.deepEqual(await page.locator('a').evaluateAll(links => links.filter(a => !a.hash || !document.querySelector(a.hash)).map(a => a.textContent)), []);
  });
  it('strange addresses change nothing', async t => {
    for (const query of ['?state=<script>alert(1)</script>', '?state=__proto__,constructor', '?state=', '#<img src=x onerror=alert(1)>', '#best-sellers%00', '?state=film-missing,film-missing']) {
      const page = await open(t, { query }); await page.waitForTimeout(300);
      assert.deepEqual(page.problems.filter(p => !p.includes('404')), [], query); assert.equal((await filmState(page)).isFilm, true, query);
    }
  });
  it('nothing lasts longer than 400 ms, and nothing moves with "reduce motion" on (FR-28)', async t => {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await open(t, { ...DESKTOP, reducedMotion, prepare: p => p.addInitScript(() => { window.played = []; const original = Element.prototype.animate; Element.prototype.animate = function animate(frames, options) { window.played.push({ ms: (options.delay ?? 0) + options.duration, moves: JSON.stringify(frames).includes('transform') }); return original.call(this, frames, options); }; }) });
      const end = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < end; y += 600) { await page.evaluate(top => scrollTo({ top, behavior: 'instant' }), y); await page.waitForTimeout(50); }
      await shelfButton(page, 'Slow Ember Chickpeas').click(); await page.click('.cart-button'); await page.waitForTimeout(400);
      const played = await page.evaluate(() => window.played), slow = await page.evaluate(() => [...document.querySelectorAll('*')].filter(e => getComputedStyle(e).transitionDuration.split(',').some(d => parseFloat(d) > .4)).map(e => e.className));
      assert.ok(played.every(p => p.ms <= 400), JSON.stringify(played)); assert.deepEqual(slow, []);
      if (reducedMotion === 'reduce') assert.deepEqual(played.filter(p => p.moves), []); else assert.ok(played.filter(p => p.moves).length > 12);
    }
  });
  it('a slow phone connection: the Hero wording shows within 2.5 seconds, in its own typeface, and nothing moves (N07.1, N07.2)', async t => {
    for (const [width, height, deviceScaleFactor] of [[375, 667, 2], [412, 823, 1.75]]) {
      const times = [];
      for (let i = 0; i < 5; i += 1) {
        const page = await open(t, { width, height, deviceScaleFactor, ...TOUCH, settle: false, prepare: async (p, context) => {
          const cdp = await context.newCDPSession(p); await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
          await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 562.5, downloadThroughput: 1474.56 * 1024 / 8, uploadThroughput: 675 * 1024 / 8 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
          await p.addInitScript(() => { window.cls = 0; window.lcp = 0; new PerformanceObserver(l => l.getEntries().forEach(e => { window.cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
            new PerformanceObserver(l => { window.lcp = l.getEntries().at(-1).startTime; window.fontsAtFirst ??= [...document.fonts].filter(f => f.status === 'loaded').length; }).observe({ type: 'largest-contentful-paint', buffered: true }); });
        } });
        await page.waitForLoadState('load', { timeout: 60_000 }); await page.waitForTimeout(1000);
        const { cls, lcp, fontsAtFirst } = await page.evaluate(() => ({ cls: window.cls, lcp: window.lcp, fontsAtFirst: window.fontsAtFirst }));
        times.push(Math.round(lcp)); assert.ok(cls < .01, `layout movement ${cls}`); assert.ok(fontsAtFirst >= 2, `${fontsAtFirst} typefaces had arrived`);
        await page.context().close();
      }
      const middle = times.toSorted((a, b) => a - b)[2]; t.diagnostic(`${width} px: ${times.join(', ')} ms`);
      assert.ok(middle <= 2500, `${width} px: ${middle} ms`);
    }
  });
  it('an ordinary visit needs only the small font files; any other letter brings the full file, never another typeface (C06.1)', async t => {
    const page = await open(t, DESKTOP); await filmLoaded(page); const fonts = () => [...new Set(page.requests.filter(u => u.endsWith('.woff2')).map(u => u.split('/').at(-1)))].sort();
    assert.deepEqual(fonts(), ['archivo-early-italic.woff2', 'archivo-early-normal.woff2', 'martian-mono-early-normal.woff2']);
    await page.evaluate(() => { document.querySelector('.benefits h2').textContent = 'Žluť'; document.querySelector('.shelf .price').textContent = '£5'; }); await page.waitForTimeout(500);
    assert.ok(fonts().includes('archivo-latin-standard-normal.woff2') && fonts().includes('martian-mono-latin-wght-normal.woff2'), fonts().join());
  });
  it('the first view on a phone is under 1.5 MB, shows quickly and does not shift (NFR-07, NFR-08)', async t => {
    for (const deviceScaleFactor of [2, 3]) {
      let bytes = 0; const page = await open(t, { ...SMALL, ...TOUCH, deviceScaleFactor, settle: false, prepare: async (p, context) => {
        const cdp = await context.newCDPSession(p), later = new Set(); await cdp.send('Network.enable');
        await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 75e4 / 8 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        cdp.on('Network.requestWillBeSent', e => { if (e.type === 'Fetch' && e.request.url.includes('/gym/film/')) later.add(e.requestId); });
        cdp.on('Network.loadingFinished', e => { if (!later.has(e.requestId)) bytes += e.encodedDataLength; });
        await p.addInitScript(() => { window.cls = 0; window.lcp = 0; new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.cls += e.value; })).observe({ type: 'layout-shift', buffered: true }); new PerformanceObserver(l => { window.lcp = l.getEntries().at(-1).startTime; window.what = l.getEntries().at(-1).element?.className || l.getEntries().at(-1).element?.tagName; }).observe({ type: 'largest-contentful-paint', buffered: true }); });
      } });
      await page.waitForLoadState('load', { timeout: 60_000 }); await page.waitForTimeout(1500);
      const { cls, lcp, what } = await page.evaluate(() => ({ cls: window.cls, lcp: window.lcp, what: window.what }));
      t.diagnostic(`${deviceScaleFactor}x: ${Math.round(bytes / 1000)} kB, largest item (${what}) after ${Math.round(lcp)} ms, layout movement ${cls.toFixed(3)}`);
      assert.ok(bytes < 1.5e6, `${bytes}`); assert.ok(lcp < 4500, `${lcp}`); assert.ok(cls < .1, `${cls}`);
    }
  });
});

describe('design C: accessibility scan (N05.1)', () => {
  for (const size of [SMALL, DESKTOP]) {
    it(`${size.width} px, each part of the film and the menu`, async t => {
      const page = await open(t, size); await filmLoaded(page);
      for (const s of REST) { await toShare(page, s); assert.deepEqual(await scan(page), [], `at ${s}`); }
      if (size === SMALL) { await page.click('.menu-button'); assert.deepEqual(await scan(page), [], 'menu'); }
    });
    for (const state of ['', 'cart-open', 'cart-3,cart-open', 'limit,cart-open', 'products-loading', 'products-empty', 'products-error', 'sold-out', 'best-seller-sold-out', 'film-missing', 'reviews-loading', 'cart-loading']) {
      it(`${size.width} px, still version, ${state || 'page'}`, async t => assert.deepEqual(await scan(await open(t, { ...size, reducedMotion: 'reduce', query: `?state=${state}` })), []));
    }
    it(`${size.width} px, form messages`, async t => {
      const page = await open(t, { ...size, reducedMotion: 'reduce' });
      for (const value of ['name@', 'name@example.com']) { await page.fill('#email', value); await page.click('.newsletter .btn'); assert.deepEqual(await scan(page), []); }
    });
  }
});

describe('design C: without JavaScript (FR-26, C01.7)', () => {
  for (const [width, height] of [[320, 568], [375, 667], [390, 844], [667, 375], [768, 1024], [1440, 900]]) {
    it(`every word and all twelve products at ${width} px, at every text size, with nothing covered or cut`, async t => {
      for (const setting of [100, 150, 200, 'wide']) {
        const wide = setting === 'wide', page = await open(t, { width, height, javaScriptEnabled: false, prepare: wide ? p => p.route('**/css/*no-script.css', async route => { const response = await route.fetch(); await route.fulfill({ response, body: `${await response.text()}${SPACING}` }); }) : largeText(setting) }), label = `${width} px, ${setting}`;
        assert.equal(await page.locator('.product-card:visible').count(), 12);
        const text = await page.evaluate(() => document.body.innerText);
        for (const w of ['Stock your', copy.hero.sentence, 'Slow Ember Chickpeas', copy.newsletter.noScript, 'Loud crunch', ...copy.about.paragraphs]) assert.ok(text.includes(w), w);
        assert.equal(text.split(words.noScript).length - 1, 2);
        for (const s of ['.add-button', '.cart-button', '.menu-button', '.newsletter form']) assert.equal(await page.locator(s).first().isVisible(), false, s);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, label);
        const boxes = await page.evaluate(() => ['.site-header__bar', '.hero h1', '.lede > p', '.lede .btn', '.hero .tagline', '.stop h3', '.choose h2', '#products-title'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return { s, top: r.top, bottom: r.bottom, right: r.right }; }));
        assert.ok(boxes[1].top >= boxes[0].bottom && boxes[2].top >= boxes[0].bottom, `${label}: under the Header`);
        assert.ok(boxes.every(b => b.right <= width), label); assert.ok(boxes[3].top >= boxes[2].bottom && boxes[4].top >= boxes[3].bottom, label);
        for (const [name, id] of [['Shop', 'products'], ['Benefits', 'benefits'], ['About', 'about'], ['Reviews', 'reviews']]) {
          await page.locator('.site-nav').getByRole('link', { name }).click(); await page.waitForTimeout(60);
          const heading = await page.locator(`#${id} h2`).boundingBox(), bar = await page.locator('.site-header__bar').boundingBox();
          assert.ok(heading.y >= Math.max(0, bar.y + bar.height) && heading.y < height, `${label}: ${name} at ${heading.y}`);
        }
        await page.context().close();
      }
    });
  }
});
