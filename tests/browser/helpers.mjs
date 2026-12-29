import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { after, before } from 'node:test';
import { chromium } from 'playwright-core';
import { createSite } from '../../server.mjs';

export const DESIGNS = [['Design A', ''], ['Design B', '/design-b']];

/* Uses the Chrome that is already installed on this computer. */
export function useSite() {
  const kit = { url: '', browser: null }; let site;
  before(async () => {
    site = createSite();
    await new Promise(done => { site.listen(0, '127.0.0.1', done); });
    kit.url = `http://127.0.0.1:${site.address().port}`;
    kit.browser = await chromium.launch({ channel: 'chrome' });
  });
  after(async () => { await kit.browser?.close(); site.close(); site.closeAllConnections(); });

  /* Opens the page, and records every request and every console problem. */
  kit.open = async (t, { path = '/', width = 1440, height = 900, settle = true, prepare, ...options } = {}) => {
    const context = await kit.browser.newContext({ viewport: { width, height }, ...options }), page = await context.newPage();
    t.after(() => context.close());
    page.requests = []; page.problems = [];
    page.on('request', r => page.requests.push(r.url()));
    page.on('console', m => { if (['error', 'warning'].includes(m.type())) page.problems.push(m.text()); });
    page.on('pageerror', e => page.problems.push(e.message));
    await prepare?.(page, context);
    await page.goto(kit.url + path, { waitUntil: settle ? 'load' : 'commit' });
    if (settle) await page.waitForTimeout(100);
    return page;
  };
  return kit;
}

export const status = async (page, id = 'page-status') => { await page.waitForTimeout(120); return page.locator(`#${id}`).textContent(); };
export const shownCards = page => page.locator('.product-card:visible h3').allTextContents();
export const addButton = (page, name) => page.getByRole('button', { name: `Add to Cart, ${name}` });
export const cartName = page => page.locator('.cart-button').getAttribute('aria-label');

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

/* The accessibility scan: a list of problems, empty when there are none */
export async function scan(page) {
  await page.waitForTimeout(500);
  await page.evaluate(axe);   /* runs through the debugger, so the page's own security policy stays on */
  const result = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
  return result.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(' | ')}`);
}

/* ---- Design C's film ---- */
export const toShare = async (page, share, wait = 1500) => { await page.evaluate(s => { const film = document.querySelector('.film'); scrollTo({ top: s * (film.offsetHeight - document.querySelector('.film__pin').offsetHeight), behavior: 'instant' }); }, share); await page.waitForTimeout(wait); };
/* Which of its six parts belongs at a share: the opening, a best seller's name, or the categories. Null while one makes way for another. */
const NAMES = ['Slow Ember Chickpeas', 'Jar Raid Peanut Butter Bites', 'Front Row Protein Bar', 'Blue Hour Energy Drink'];
export const showsAt = share => (share < .004 ? 'the opening' : share > .97 ? 'the categories' : NAMES[[[.157, .229], [.362, .434], [.567, .639], [.772, .844]].findIndex(([a, b]) => share >= a && share <= b)] ?? null);
/* What a visitor sees: the part in the middle of the screen, in the film or in the still version */
export const filmState = page => page.evaluate(() => {
  const isFilm = document.documentElement.classList.contains('is-film'), film = document.querySelector('.film'), pin = document.querySelector('.film__pin'), line = innerHeight / 3;
  const opaque = e => { let o = 1; for (let n = e; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return o; };
  const inView = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > 1 && r.left < innerWidth - 1 && r.bottom > 1 && r.top < innerHeight - 1 && opaque(e) > .99; };
  let shows;
  if (isFilm) {
    shows = [['the opening', '.hero .tagline'], ['the categories', '.choose ul']].filter(([, s]) => inView(document.querySelector(s))).map(([name]) => name);
    shows.push(...[...document.querySelectorAll('.film-card')].filter(card => inView(card) && inView(card.querySelector('.buy'))).map(card => card.querySelector('h3').textContent));
    shows = shows.join(' and ');
  } else {
    const parts = [...document.querySelectorAll('.hero, .stop, .choose')].filter(e => { const r = e.getBoundingClientRect(); return r.top <= line + 1 && r.bottom > line; }), part = parts.at(-1);
    shows = !part ? '' : part.matches('.hero') ? 'the opening' : part.matches('.choose') ? 'the categories' : part.querySelector('h3').textContent;
  }
  return { isFilm, shows, share: Math.round(scrollY / (film.offsetHeight - pin.offsetHeight) * 1000) / 1000, y: Math.round(scrollY) };
});
