/* Joins design C's shelves and film cards to the shared cart, drawer and messages. The cart's rules, storage, drawer, words and data
   are the same files that designs A and B use; only the joining differs, because this design has shelves instead of filters. */
import { messages } from '../../../data/messages.js';
import { createCart } from '../../../client/cart.js';
import { cartStorage } from '../../../client/cart-storage.js';
import { createCartDrawer } from '../../../client/cart-drawer.js';
import { loadCatalog } from '../../../client/catalog.js';
import { $ } from '../../../client/dom.js';
import { play } from '../../../client/motion.js';
import { createToast } from '../../../client/toast.js';
import { startShelves } from './shelves.js';

/* `load` and `readSaved` are replaced only by the test triggers. */
export function startShop({ onDrawerOpen, load = loadCatalog, readSaved = cartStorage.read }) {
  const cartButton = $('.cart-button'), count = $('.cart-button__count'), toast = createToast();
  let cart = null, failures = 0, waiting = [];   /* waiting: Add to Cart used in the moment before the products are ready */

  function showCount() {
    count.textContent = cart.count || '';
    count.hidden = !cart.count;
    cartButton.setAttribute('aria-label', messages.cartButton(cart.count));
  }
  function changed() { cartStorage.write(cart.toSaved()); showCount(); }

  const products = startShelves({ onRetry: () => { products.showLoading(); start(); } });
  const drawer = createCartDrawer({
    getCart: () => cart ?? (failures ? createCart([]) : null),
    onChange: changed,
    onOpen: () => { toast.hide(); onDrawerOpen(); },
    onBrowse: () => products.goTo(undefined, { smooth: false }),
  });

  function add(id) {
    const result = cart.add(id);
    if (result === 'unavailable') return;
    const { name } = cart.line(id).product;
    if (result === 'limit') { toast.show(messages.limit(name), { productId: id, isLimit: true }); return; }
    changed();
    toast.show(messages.added(name), { productId: id });
    play(count, [{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 200 });
  }
  $('main').addEventListener('click', event => {
    const id = event.target.closest('.add-button')?.closest('[data-product]').dataset.product;
    if (!id) return;
    if (cart) add(id); else waiting.push(id);
  });

  async function start() {
    let catalog;
    try {
      catalog = await load();
    } catch {
      failures += 1;
      waiting = [];
      products.showError({ again: failures > 1 });
      drawer.refresh();
      return;   /* the saved cart is left alone, so it comes back after "Try again" */
    }
    cart = createCart(catalog, readSaved());
    changed();
    products.prepare();
    if (failures) products.showReady();
    failures = 0;
    drawer.refresh();
    waiting.splice(0).forEach(add);
  }
  start();

  return { products, drawer };
}
