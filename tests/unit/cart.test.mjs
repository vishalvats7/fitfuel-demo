import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createCart, MAX_PER_PRODUCT, parseSaved } from '../../src/client/cart.js';
import { cartStorage } from '../../src/client/cart-storage.js';
import { formatMoney } from '../../src/client/money.js';
import { products } from '../../src/data/products.js';

const POUCH = 'slow-ember-chickpeas', BAR = 'front-row-protein-bar', SOLD_OUT = 'cold-front-energy-drink';
const times = (n, action) => Array.from({ length: n }, action);

describe('cart', () => {
  it('counts every unit: two of one product and one of another is 3 (05.1)', () => {
    const cart = createCart(products);
    cart.add(POUCH); cart.add(POUCH); cart.add(BAR);
    assert.equal(cart.count, 3);
  });

  it('keeps one line when the same product is added again (11.4)', () => {
    const cart = createCart(products);
    cart.add(POUCH); cart.add(POUCH);
    assert.equal(cart.lines.length, 1);
    assert.equal(cart.line(POUCH).quantity, 2);
  });

  it('stops at 10 units of one product (11.5)', () => {
    const cart = createCart(products);
    assert.deepEqual(new Set(times(MAX_PER_PRODUCT, () => cart.add(POUCH))), new Set(['added']));
    assert.equal(cart.add(POUCH), 'limit');
    assert.equal(cart.count, 10);
    assert.equal(cart.add(BAR), 'added', 'the limit is per product');
  });

  it('refuses sold-out and unknown products (12.4)', () => {
    const cart = createCart(products);
    for (const id of [SOLD_OUT, 'nothing', 'constructor', '__proto__', undefined]) assert.equal(cart.add(id), 'unavailable');
    assert.equal(cart.count, 0);
  });

  it('accepts quantities from 1 to 10 only (21.1)', () => {
    const cart = createCart(products);
    cart.add(POUCH);
    for (const bad of [0, -1, 11, 1.5, NaN, Infinity, '3', null]) assert.equal(cart.setQuantity(POUCH, bad), false, String(bad));
    assert.equal(cart.count, 1);
    for (const good of [1, 10, 5]) assert.equal(cart.setQuantity(POUCH, good), true);
    assert.equal(cart.count, 5);
    assert.equal(cart.setQuantity(BAR, 2), false, 'a product that is not in the cart');
  });

  it('is correct to the cent for every product at every quantity (21.2)', () => {
    const cart = createCart(products), buyable = products.filter(p => p.available);
    buyable.forEach(p => cart.add(p.id));
    for (let n = 1; n <= MAX_PER_PRODUCT; n += 1) {
      buyable.forEach(p => cart.setQuantity(p.id, n));
      const expected = buyable.reduce((sum, p) => sum + p.priceCents, 0) * n;
      assert.equal(cart.subtotalCents, expected);
      assert.equal(formatMoney(cart.subtotalCents), `$${Math.floor(expected / 100)}.${String(expected % 100).padStart(2, '0')}`);
    }
  });

  it('shows $5.99 and $11.98 for two pouches, as in 02-copy', () => {
    const cart = createCart(products, [[POUCH, 2]]);
    assert.equal(formatMoney(cart.line(POUCH).product.priceCents), '$5.99');
    assert.equal(formatMoney(cart.line(POUCH).totalCents), '$11.98');
  });

  it('removes a line', () => {
    const cart = createCart(products, [[POUCH, 2], [BAR, 1]]);
    cart.remove(POUCH);
    assert.deepEqual(cart.toSaved(), [[BAR, 1]]);
  });
});

describe('saved cart', () => {
  it('comes back the same, in the same order', () => {
    const cart = createCart(products, [[BAR, 3], [POUCH, 1]]);
    assert.deepEqual(createCart(products, parseSaved(JSON.stringify(cart.toSaved()))).toSaved(), [[BAR, 3], [POUCH, 1]]);
  });

  it('holds references and quantities only (N14.2)', () => {
    assert.equal(JSON.stringify(createCart(products, [[POUCH, 2]]).toSaved()), `[["${POUCH}",2]]`);
  });

  it('drops only the unusable parts (23.4)', () => {
    const text = JSON.stringify([[POUCH, 2], ['gone-product', 1], [SOLD_OUT, 1], [BAR, 99], ['__proto__', 1], ['tent-flap-trail-mix', '4'], null, 7, {}, [[], 1], ['jar-raid-peanut-butter-bites', -2]]);
    assert.deepEqual(createCart(products, parseSaved(text)).toSaved(), [[POUCH, 2], [BAR, 10]]);
  });

  it('treats damaged text as an empty cart', () => {
    for (const text of [null, '', 'not json', '{', '{"a":1}', '12', 'null', '"<script>alert(1)</script>"']) assert.deepEqual(parseSaved(text), [], String(text));
  });

  it('works without browser storage (23.3)', () => {
    const real = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
    Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, get() { throw new DOMException('blocked', 'SecurityError'); } });
    try {
      assert.deepEqual(cartStorage.read(), []);
      assert.doesNotThrow(() => cartStorage.write([[POUCH, 1]]));
    } finally {
      if (real) Object.defineProperty(globalThis, 'sessionStorage', real); else delete globalThis.sessionStorage;
    }
  });
});
