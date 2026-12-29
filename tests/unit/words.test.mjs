/* Compares the words and product data in the code with the copywriter's files in 02-copy, so nothing can drift apart. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { formatMoney } from '../../src/client/money.js';
import { copy } from '../../src/data/copy.js';
import { messages } from '../../src/data/messages.js';
import { CATEGORIES, products } from '../../src/data/products.js';
import { reviews } from '../../src/data/reviews.js';
import { words } from '../../src/pages/design-c/words.js';

const read = file => readFileSync(new URL(`../../../02-copy/${file}`, import.meta.url), 'utf8');
const clean = cell => cell.trim().replaceAll('**', '').replaceAll('`', '').replaceAll('\\|', '|');
const tableRows = text => text.split(/\r?\n/).filter(l => l.startsWith('|') && !/^\|[-| ]+\|$/.test(l)).map(l => l.trim().slice(1, -1).split(/(?<!\\)\|/).map(clean));
const section = (text, from, to) => { const start = text.indexOf(from); assert.notEqual(start, -1, from); return text.slice(start, to ? text.indexOf(to, start) : undefined); };

const first = read('homepage-s2-s5.md'), second = read('homepage-s6-s11.md'), range = read('product-range.md');
const approved = new Set([...tableRows(section(first, '## S2 Header', '### Alternative A')), ...tableRows(section(first, '## S4', '# Working notes')), ...tableRows(section(second, '## S6', '# Working notes'))].flat());
const has = text => assert.ok(approved.has(text), `not in 02-copy: ${text}`);

describe('words match 02-copy', () => {
  it('text written into the page', () => {
    const { tagline, hero, categories, products: p, benefits, about, reviews: r, newsletter, drawer, notFound, nav, home } = copy;
    [copy.skip, copy.brand, copy.logoLink, copy.cart, tagline.join(' '), ...Object.values(nav), home.title, home.description,
      `${hero.heading.first} ${hero.heading.second.join(' ')}`, hero.sentence, hero.button, hero.imageAlt, categories.heading, categories.noScript, ...CATEGORIES,
      ...Object.values(p), benefits.name, benefits.heading, ...benefits.items.flatMap(b => [b.title, b.text]), about.heading, ...about.paragraphs, about.imageAlt,
      r.name, r.heading, r.rating(4), r.ratingSpoken(5), ...Object.values(newsletter), drawer.heading, drawer.close, drawer.closeSpoken, drawer.quantity, drawer.remove, drawer.checkout,
      ...Object.values(drawer.empty), ...Object.values(notFound)].forEach(has);
  });

  it('messages, with the placeholders filled in', () => {
    const { products: p, newsletter, cart } = messages, name = '{Product name}';
    [messages.menu.open, messages.menu.close, messages.cartButton(0), messages.cartButton(1), messages.added(name), messages.limit(name), p.loading, p.empty.heading, p.empty.text('{Filter name}'), p.empty.button,
      ...Object.values(p.error), messages.reviews.loading, ...Object.values(newsletter), cart.each('{Price}'), cart.quantity(name), cart.decrease(name), cart.increase(name), cart.remove(name),
      cart.lineTotal(name, '{line total}'), cart.changed(name, '{number}', '{subtotal}'), cart.removed(name, '{subtotal}'), cart.removedLast(name), cart.loading, `${copy.drawer.total} {line total}`, `${copy.drawer.subtotal} {subtotal}`].forEach(has);
    assert.equal(messages.cartButton(3), 'Cart, 3 items');
    assert.equal(p.filtered('Protein Bars', 4), 'Protein Bars, 4 products');
    assert.equal(p.filtered('Snacks', 1), 'Snacks, 1 product');
  });

  it('the two texts that only design C has', () => {
    const own = read('homepage-design-c.md');
    for (const text of Object.values(words)) assert.ok(own.includes(text), `not in 02-copy: ${text}`);
  });

  it('reviews', () => {
    const row = Object.fromEntries(tableRows(section(second, '## S8', '## S9')).map(([k, ...v]) => [k, v]));
    assert.deepEqual(reviews.map(r => r.name), row.Name);
    assert.deepEqual(reviews.map(r => r.text), row.Review);
    assert.deepEqual(reviews.map(r => copy.reviews.rating(r.rating)), row['Rating, visible beside the stars']);
    assert.deepEqual(reviews.map(r => products.find(p => p.id === r.productId).name), row.Product);
  });
});

describe('product data matches 02-copy', () => {
  const fields = {}, alts = Object.fromEntries(tableRows(section(range, '## 4.', '# Working notes')));
  for (const category of CATEGORIES) {
    const [head, ...rows] = tableRows(section(section(range, '## 2.', '## 3.'), `### ${category}`, category === 'Energy Drinks' ? '"Price buys"' : '### '.concat(CATEGORIES[CATEGORIES.indexOf(category) + 1])));
    head.slice(1).forEach((no, i) => { fields[no] = Object.fromEntries(rows.map(r => [r[0], r[i + 1]])); });
  }
  it('has all 12 products', () => { assert.equal(Object.keys(fields).length, 12); assert.equal(products.length, 12); });
  for (const [no, want] of Object.entries(fields)) {
    it(`${no} ${want.Name}`, () => {
      const p = products.find(x => x.id === want.ID);
      assert.deepEqual(
        { Name: p.name, Flavor: p.flavor, Category: p.category, Description: p.description, 'Pack size': p.packSize, Calories: p.calories, 'Key amount': `${p.keyAmount.value} ${p.keyAmount.unit} ${p.keyAmount.of}`, Price: formatMoney(p.priceCents), 'Best seller': p.bestSeller ? 'Yes' : 'No', Availability: p.available ? 'In stock' : 'Sold out' },
        (({ Name, Flavor, Category, Description, 'Pack size': size, Calories, 'Key amount': key, Price, 'Best seller': best, Availability }) => ({ Name, Flavor, Category, Description, 'Pack size': size, Calories, 'Key amount': key, Price, 'Best seller': best, Availability }))(want));
      assert.equal(p.images[0].alt, alts[no]);
      assert.equal(p.images[1].alt, '');
      assert.equal(p.invented, true);
    });
  }
});
