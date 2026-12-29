/* Checks the finished files in dist/. Run `npm run build` first. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, it } from 'node:test';
import { html } from '../../src/parts/html.js';
import { reviewsSection } from '../../src/parts/reviews.js';
import { siteHeader } from '../../src/parts/header.js';
import { copy } from '../../src/data/copy.js';
import { products } from '../../src/data/products.js';
import { frameAt, LAST, STOPS } from '../../src/pages/design-c/client/film-times.js';
import { loadingOrder } from '../../src/pages/design-c/client/film-pictures.js';
import { checkPlace } from '../../src/pages/design-c/client/place.js';

const DIST = new URL('../../dist/', import.meta.url);
const files = readdirSync(DIST, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && /\.(html|css|js|json)$/.test(f.name)).map(f => ({ name: f.name, text: readFileSync(`${f.parentPath}/${f.name}`, 'utf8') }));
const PAGES = { 'design A': readFileSync(new URL('index.html', DIST), 'utf8'), 'design B': readFileSync(new URL('design-b/index.html', DIST), 'utf8'), 'design C': readFileSync(new URL('design-c/index.html', DIST), 'utf8') };

describe('finished files', () => {
  it('never contain the internal marker or notes about invented content', () => {
    for (const { name, text } of files) assert.doesNotMatch(text, /\binvented\b/i, name);
  });
  it('have no sample or demo wording on the page (N02.4)', () => {
    for (const [name, page] of Object.entries(PAGES)) assert.doesNotMatch(page, /\b(sample|demo|mock-?up|practice|placeholder|lorem|prototype)\b/i, name);
  });
  it('name no design tool and never link one design to the other (B06.1)', () => {
    for (const { name, text } of files) assert.doesNotMatch(text, /scrolltide|ai[- ]studio|utm_/i, name);
    assert.doesNotMatch(PAGES['design A'], /design-[bc]|gym\//);
    assert.doesNotMatch(PAGES['design B'], /href="\/"|design [ac]\b|design-c|gym\//i);
    assert.doesNotMatch(PAGES['design C'], /href="\/"|design [ab]\b|design-b/i);
  });
  it('have no outside addresses', () => {
    for (const { name, text } of files) assert.doesNotMatch(text.replaceAll('http://www.w3.org', ''), /(https?:)?\/\/[a-z0-9-]+\.[a-z]/i, name);
  });
  it('have no inline styles, inline scripts or event attributes', () => {
    for (const { name, text } of files.filter(f => f.name.endsWith('.html'))) assert.doesNotMatch(text, /\sstyle=|<style|<script(?![^>]*\ssrc=)|\son[a-z]+=/i, name);
  });
  it('are hidden from search engines and carry no product or review data for them (NFR-09, NFR-11)', () => {
    for (const { name, text } of files.filter(f => f.name.endsWith('.html'))) {
      assert.match(text, /<meta name="robots" content="noindex">/, name);
      assert.doesNotMatch(text, /ld\+json|itemscope|itemprop|property="og:|typeof=/i, name);
    }
  });
  it('have a title, description and language within the limits (NFR-10)', () => {
    assert.ok(copy.home.title.length <= 60 && copy.home.description.length <= 155);
    for (const [name, page] of Object.entries(PAGES)) {
      assert.match(page, /<html lang="en-US">/, name);
      assert.ok(page.includes(`<title>${copy.home.title}</title>`), name);
    }
  });
  it('use the tagline in the Hero and Footer only (N02.1)', () => {
    for (const [name, page] of Object.entries(PAGES)) assert.equal(page.replace(/<[^>]+>/g, ' ').split('Fuel Better.').length - 1, 2, name);
    assert.doesNotMatch(files.find(f => f.name === '404.html').text, /Fuel Better/);
  });
});

describe('design C', () => {
  it('has both sets of film pictures, complete and each under 16 MB (C04.2)', () => {
    for (const shape of ['d', 'm']) {
      const folder = new URL(`assets/gym/film/${shape}/`, DIST), names = readdirSync(folder).sort();
      assert.deepEqual(names, Array.from({ length: LAST + 1 }, (_, i) => `f${String(i).padStart(3, '0')}.webp`));
      assert.ok(names.reduce((sum, name) => sum + statSync(new URL(name, folder)).size, 0) < 16e6);
    }
  });
  it('stops the film at exactly the best sellers, in their order (C03.1)', () => {
    assert.deepEqual(STOPS.map(s => s.id), products.filter(p => p.bestSeller).map(p => p.id));
  });
  it('the camera stands still at each stop and never overshoots', () => {
    for (const { from, to, frame } of STOPS) for (let s = from; s <= to; s += .005) assert.equal(Math.round(frameAt(s)), frame);
    for (let s = 0; s <= 1; s += .001) assert.ok(frameAt(s) >= 0 && frameAt(s) <= LAST);
    assert.deepEqual([0, .036, .95, 1].map(s => Math.round(frameAt(s))), [0, 0, 0, 0]);
  });
  it('asks for every film picture once, the resting ones first', () => {
    const order = loadingOrder();
    assert.deepEqual(order.slice(0, 5), [0, 72, 144, 216, 288]); assert.equal(new Set(order).size, LAST + 1); assert.equal(order.length, LAST + 1);
  });
  it('gives the licences of its typefaces', () => {
    for (const name of ['Archivo', 'MartianMono']) assert.match(readFileSync(new URL(`assets/gym/fonts/${name}-OFL.txt`, DIST), 'utf8'), /SIL OPEN FONT LICENSE/i);
  });
  it('uses only a complete, sensible place when it reads one back, and drops everything else (C01.6)', () => {
    assert.deepEqual(checkPlace({ share: .5, extra: 'x' }), { share: .5 }); assert.deepEqual(checkPlace({ part: 3, extra: 'x' }), { part: 3 });
    assert.deepEqual(checkPlace({ section: 'products', item: 'slow-ember-chickpeas', share: .2, extra: 'x' }), { section: 'products', item: 'slow-ember-chickpeas', share: .2 });
    assert.deepEqual(checkPlace({ section: 'footer', item: '', share: .2 }), { section: 'footer', item: '', share: .2 });
    const good = { section: 'products', item: 'snacks', share: 0 };
    for (const bad of [null, 7, 'x', [], {}, { part: 6 }, { part: 1.5 }, { share: NaN }, { share: '0' }, { spot: 3, share: .2 }, { spot: 'body', share: 0 }, { section: 'products' }, { item: 'snacks', share: 0 }, { section: 'products', share: 0 },
      ...['body', '__proto__', 'constructor', '#products', 0, null, ['products'], {}].map(section => ({ ...good, section })),
      ...['#snacks', 'a b', '"]', '<img>', 'Snacks', '..', 'x'.repeat(61), 3, null, ['snacks'], {}].map(item => ({ ...good, item })),
      ...[Infinity, 1e9, -2, null, '0'].map(share => ({ ...good, share }))]) assert.equal(checkPlace(bad), null, JSON.stringify(bad));
  });
});

describe('templates', () => {
  it('turn data into text, never into markup', () => {
    assert.equal(String(html`<p title="${'"><b>'}">${'<script>alert(1)</script>'}</p>`), '<p title="&quot;&gt;&lt;b&gt;">&lt;script&gt;alert(1)&lt;/script&gt;</p>');
  });
  it('leave out Reviews and its link when there are none (16.2)', () => {
    assert.equal(reviewsSection([], []), false);
    assert.doesNotMatch(String(siteHeader({ hasReviews: false })), /#reviews/);
    assert.match(String(siteHeader({ hasReviews: true })), /#reviews/);
  });
});
