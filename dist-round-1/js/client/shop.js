/* Joins the products, the cart and the drawer. Any page that has the products section and the cart drawer can start it. */
import { messages } from '../data/messages.js';
import { createCart } from './cart.js';
import { cartStorage } from './cart-storage.js';
import { createCartDrawer } from './cart-drawer.js';
import { loadCatalog } from './catalog.js';
import { $ } from './dom.js';
import { play } from './motion.js';
import { startProducts } from './products.js';
import { createToast } from './toast.js';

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

  const products = startProducts({ onRetry: () => { products.showLoading(); start(); } });
  const drawer = createCartDrawer({
    getCart: () => cart ?? (failures ? createCart([]) : null),
    onChange: changed,
    onOpen: () => { toast.hide(); onDrawerOpen?.(); },
    onBrowse: () => products.goTo(undefined, { smooth: false }),
  });

  function add(button) {
    const { product: id } = button.closest('.product-card').dataset, result = cart.add(id);
    if (result === 'unavailable') return;
    const { name } = cart.line(id).product;
    if (result === 'limit') { toast.show(messages.limit(name), { productId: id, isLimit: true }); return; }
    changed();
    toast.show(messages.added(name), { productId: id });
    play(count, [{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 200 });
    button.classList.add('is-done');
    clearTimeout(button.doneTimer);
    button.doneTimer = setTimeout(() => button.classList.remove('is-done'), 1100);
  }
  $('.product-list').addEventListener('click', event => {
    const button = event.target.closest('.add-button');
    if (!button) return;
    if (cart) add(button); else waiting.push(button);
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
    products.useCatalog(catalog);
    if (failures) products.showReady();
    failures = 0;
    drawer.refresh();
    waiting.splice(0).forEach(add);
  }
  start();

  return { products, drawer };
}
