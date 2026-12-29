/* Design B: whatever happens to the window, the words or the page, the scene shows the moment that belongs to the scroll position
   (B01.1, B01.2, B01.5). Each case is tried at the opening, the can, the line-up and further down the page, at five window sizes. */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { useSite } from './helpers.mjs';

const site = useSite(), B = '/design-b/';
const SIZES = [[320, 568], [375, 667], [390, 844], [768, 1024], [1440, 900]];
const PLACES = { 'the opening': .02, 'the can': .52, 'the line-up': 1, 'further down the page': 2.2 };

const go = async (page, share, wait = 500) => { await page.evaluate(s => { const scene = document.querySelector('.scene'); scrollTo({ top: s * (scene.offsetHeight - innerHeight - 36), behavior: 'instant' }); }, share); await page.waitForTimeout(wait); };
/* What shows, and what should show at this share of the scene. Between two moments, where words are fading, nothing is expected. */
const look = page => page.evaluate(() => {
  const scene = document.querySelector('.scene'), share = scrollY / (scene.offsetHeight - innerHeight - 36), opacity = s => Number(getComputedStyle(document.querySelector(s)).opacity);
  const canPress = s => [...document.querySelectorAll(s)].filter(e => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }).length;
  return { isLive: scene.classList.contains('is-live'), share: Math.round(share * 100) / 100, shows: ['.opening', '.moment', '.lineup'].filter(s => opacity(s) > .99).join(), pills: canPress('.pill'), add: canPress('.moment__add'),
    expected: share <= .03 ? '.opening' : share >= .92 ? '.lineup' : share >= .47 && share <= .57 ? '.moment' : null };
});
/* Right after the event, and then at each moment in turn */
async function check(page, label) {
  const now = await look(page);
  if (!now.isLive) {   /* still screens: every word shows, and the buttons work */
    assert.equal(now.shows, '.opening,.moment,.lineup', label);
    await page.locator('.lineup__links').evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(100);
    assert.equal((await look(page)).pills, 3, label);
    return;
  }
  if (now.expected) assert.equal(now.shows, now.expected, `${label}, at once: ${JSON.stringify(now)}`);
  await go(page, .52); const can = await look(page);
  assert.deepEqual([can.shows, can.add], ['.moment', 1], `${label}, at the can: ${JSON.stringify(can)}`);
  await go(page, 1); const end = await look(page);
  assert.deepEqual([end.shows, end.pills], ['.lineup', 3], `${label}, at the line-up: ${JSON.stringify(end)}`);
  await go(page, 0); assert.equal((await look(page)).shows, '.opening', `${label}, back at the top`);
}

const buy = page => page.evaluate(() => { document.querySelector('.moment__add').click(); });
const menu = async page => { if (await page.locator('.menu-button').isVisible()) for (let i = 0; i < 2; i += 1) { await page.evaluate(() => document.querySelector('.menu-button').click()); await page.waitForTimeout(350); } };
const turn = async (page, { width, height }) => { await page.setViewportSize({ width: height, height: width }); await page.waitForTimeout(250); await page.setViewportSize({ width, height }); await page.waitForTimeout(250); };
const reload = async page => { await page.reload(); await page.waitForTimeout(700); };
const EVENTS = {
  'a reload': reload,
  'the back button': async page => { await page.goto(`${site.url}/nope`); await page.goBack(); await page.waitForTimeout(700); },
  'a shorter and narrower window': async (page, { width, height }) => { await page.setViewportSize({ width: width - (width > 320 ? 14 : 0), height: Math.max(560, height - 90) }); await page.waitForTimeout(300); },
  'turning the device and back': turn,
  'a new text size': async (page, size, context) => { await (await context.newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: 20, fixed: 20 } }); await page.waitForTimeout(400); },
  'the menu, with something in the cart': async page => { await buy(page); await page.waitForTimeout(100); await menu(page); },
  'buying, the menu, turning and a reload': async (page, size) => { await buy(page); await page.waitForTimeout(100); await menu(page); await turn(page, size); await reload(page); await menu(page); },
};

describe('the scene keeps its place', () => {
  for (const [name, happen] of Object.entries(EVENTS)) {
    it(`after ${name}`, async t => {
      await Promise.all(SIZES.map(async ([width, height]) => {
        for (const [place, share] of Object.entries(PLACES)) {
          const page = await site.open(t, { path: B, width, height });
          await go(page, share, 300);
          await happen(page, { width, height }, page.context());
          await check(page, `${width} px, ${place}`);
          assert.deepEqual(page.problems.filter(p => !p.includes('404')), []);
          await page.context().close();
        }
      }));
    });
  }

  it('after scrolling before the fonts arrive', async t => {
    for (const [width, height] of SIZES) {
      for (const share of [.3, .52, 1]) {
        let isHeld = true; const held = [], page = await site.open(t, { path: B, width, height, settle: false, prepare: p => p.route('**/*.woff2', route => (isHeld ? held.push(route) : route.continue())) });
        await page.locator('.scene.is-live').waitFor(); await go(page, share, 300);
        isHeld = false; await Promise.all(held.map(route => route.continue()));
        await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400);
        await check(page, `${width} px, at ${share}`);
        await page.context().close();
      }
    }
  });

  it('after a reload with a section in the address, and the section still opens on a new visit', async t => {
    await Promise.all([[390, 844], [1440, 900]].map(async ([width, height]) => {
      const page = await site.open(t, { path: B, width, height }), y = () => page.evaluate(() => Math.round(scrollY));
      if (width < 768) await page.click('.menu-button');
      await page.locator('.site-nav').getByRole('link', { name: 'Benefits' }).click(); await page.waitForTimeout(300);
      const benefits = await y(), end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      const picture = await page.locator('.review .thumb').nth(1).evaluate(e => Math.round(e.getBoundingClientRect().top + scrollY));   /* a small picture at the top of the screen, which is empty for a moment */
      for (const target of [40, 900, 2500, benefits - 900, benefits, benefits + 700, picture - 90, picture - 60, picture - 20, end]) {
        await page.evaluate(top => scrollTo(0, top), target); await page.waitForTimeout(300);
        await page.reload(); await page.waitForTimeout(800);
        assert.ok(page.url().endsWith('#benefits'));
        assert.ok(Math.abs(await y() - target) <= 2, `${width} px: ${target} became ${await y()}`);
      }
      const visit = await site.open(t, { path: `${B}#benefits`, width, height }); await visit.waitForTimeout(700);
      const top = await visit.evaluate(() => document.querySelector('#benefits').getBoundingClientRect().top - document.querySelector('.site-header__bar').getBoundingClientRect().bottom);
      assert.ok(top >= 0 && top <= 60, `${width} px: a new visit stops ${top} px below the Header`);
    }));
  });
});
