/* Test triggers for FR-27. Add ?state=NAME to the address; join several with commas, as in ?state=limit,cart-open.
   They are listed in README.md, are not linked from the page, and an ordinary visit never loads this file. */
import { $, $$, announce, fromTemplate } from '../../../client/dom.js';
import { cartStorage } from '../../../client/cart-storage.js';
import { loadCatalog } from '../../../client/catalog.js';

const never = () => new Promise(() => {});
const pause = ms => new Promise(done => { setTimeout(done, ms); });

/* Fails a number of times, then works. Later tries take a moment, so that the loading state can be seen. */
function failing(times) {
  let tries = 0;
  return async () => {
    tries += 1;
    if (tries > 1) await pause(900);
    if (tries <= times) throw new Error('test: products did not load');
    return loadCatalog();
  };
}

const breakPictures = () => $$('img').forEach(image => { image.loading = 'eager'; image.removeAttribute('srcset'); image.src = '/assets/img/missing.webp'; });

const states = {
  'products-loading': { options: { load: never }, after: ({ products }) => products.showLoading() },
  'products-empty': { after: ({ products }) => products.pretendEmpty('Snacks') },
  'products-error': { options: { load: failing(1) } },
  'products-error-twice': { options: { load: failing(2) } },
  'sold-out': { after: ({ products }) => products.goTo('Energy Drinks', { smooth: false }) },
  limit: { options: { readSaved: () => [['slow-ember-chickpeas', 10]] } },
  'cart-3': { options: { readSaved: () => [['slow-ember-chickpeas', 2], ['front-row-protein-bar', 1]] } },
  'cart-5': { options: { readSaved: () => [['slow-ember-chickpeas', 2], ['jar-raid-peanut-butter-bites', 2], ['front-row-protein-bar', 1]] } },
  'cart-damaged': { options: { readSaved: () => { sessionStorage.setItem('fitfuel-cart', '[["slow-ember-chickpeas",2],["gone-product",1],["front-row-protein-bar","x"],7]'); return cartStorage.read(); } } },
  'cart-loading': { options: { load: never }, after: ({ drawer }) => drawer.open() },
  'cart-open': { after: ({ drawer }) => drawer.open() },
  'storage-blocked': { options: { readSaved: () => { Object.defineProperty(window, 'sessionStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }); return cartStorage.read(); } } },
  'reviews-loading': {
    after() {
      const list = $('.reviews__list');
      list.replaceChildren(...Array.from({ length: 3 }, () => fromTemplate('review-skeleton')));
      list.setAttribute('aria-busy', 'true');
      announce($('#reviews-status'), $('#review-skeleton').dataset.announce);
    },
  },
  'reviews-none': { after() { $('#reviews').remove(); $$('a[href="#reviews"]').forEach(link => (link.closest('li') ?? link).remove()); } },
  'pictures-fail': { after: breakPictures },
};

export function testState(names) {
  const chosen = names.split(',').map(name => states[name]).filter(Boolean);
  return {
    options: Object.assign({}, ...chosen.map(s => s.options)),
    after: shop => chosen.forEach(s => s.after?.(shop)),
  };
}
