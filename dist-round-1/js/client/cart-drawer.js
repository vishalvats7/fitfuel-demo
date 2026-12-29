/* S11 Cart Drawer: a modal panel. The cart's rules are in cart.js; this file only shows them. */
import { messages } from '../data/messages.js';
import { $, $$, announce, fromTemplate, lockPage } from './dom.js';
import { MAX_PER_PRODUCT } from './cart.js';
import { formatMoney } from './money.js';
import { calm, EASE, play } from './motion.js';

const words = messages.cart;

/* getCart returns the cart, or null while a saved one is still being restored. onChange runs after every change the visitor makes. */
export function createCartDrawer({ getCart, onChange, onOpen, onBrowse }) {
  const drawer = $('.cart-drawer'), heading = $('#cart-title'), closeButton = $('.cart-drawer__top button'), body = $('.cart-drawer__body'), end = $('.cart-drawer__end'), status = $('#cart-status'), opener = $('.cart-button');
  const say = text => announce(status, text), subtotal = () => formatMoney(getCart().subtotalCents);

  function fillLine(row, { product, quantity, totalCents }) {
    const [less, more] = $$('.stepper button', row), limit = $('.cart-line__limit', row), total = formatMoney(totalCents);
    $('output', row).textContent = quantity;
    $('.cart-line__total b', row).textContent = total;
    $('.cart-line__total .visually-hidden', row).textContent = words.lineTotal(product.name, total);
    less.setAttribute('aria-disabled', quantity <= 1);
    more.setAttribute('aria-disabled', quantity >= MAX_PER_PRODUCT);
    limit.hidden = quantity < MAX_PER_PRODUCT;
    limit.textContent = limit.hidden ? '' : messages.limit(product.name);
  }

  function makeLine(line) {
    const row = fromTemplate('cart-line'), { product } = line, image = $('img', row), thumb = $('.thumb', row), [less, more] = $$('.stepper button', row);
    row.dataset.id = product.id;
    thumb.dataset.product = product.id;
    Object.assign(image, product.thumb);
    $('h3', row).textContent = product.name;
    $('.cart-line__each', row).textContent = words.each(formatMoney(product.priceCents));
    $('.stepper', row).setAttribute('aria-label', words.quantity(product.name));
    less.setAttribute('aria-label', words.decrease(product.name));
    more.setAttribute('aria-label', words.increase(product.name));
    $('.cart-line__remove', row).setAttribute('aria-label', words.remove(product.name));
    fillLine(row, line);
    return row;
  }

  function render() {
    const cart = getCart();
    end.hidden = !cart?.count;
    if (!cart) { body.replaceChildren(fromTemplate('cart-loading')); return; }
    if (!cart.count) {
      const empty = fromTemplate('cart-empty');
      $('button', empty).addEventListener('click', () => close(onBrowse));
      body.replaceChildren(empty);
      return;
    }
    const list = document.createElement('ul');
    list.setAttribute('role', 'list');
    list.append(...cart.lines.map(makeLine));
    body.replaceChildren(list);
    $('b', end).textContent = subtotal();
  }

  function changeQuantity(row, step) {
    const cart = getCart(), { id } = row.dataset, quantity = cart.line(id).quantity + step;
    if (!cart.setQuantity(id, quantity)) return;
    onChange();
    const line = cart.line(id);
    fillLine(row, line);
    $('b', end).textContent = subtotal();
    play($('output', row), [{ transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 160 });
    say([words.changed(line.product.name, quantity, subtotal()), quantity === MAX_PER_PRODUCT && messages.limit(line.product.name)].filter(Boolean).join(' '));
  }

  function removeLine(row) {
    const cart = getCart(), { product } = cart.line(row.dataset.id), next = row.nextElementSibling ?? row.previousElementSibling;
    cart.remove(product.id);
    onChange();
    if (!cart.count) {
      render();
      play(body.firstElementChild, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
      heading.focus();
      say(words.removedLast(product.name));
      return;
    }
    const tops = new Map([...row.parentNode.children].map(line => [line, line.getBoundingClientRect().top]));
    row.remove();
    $('b', end).textContent = subtotal();
    for (const line of calm.matches ? [] : body.querySelectorAll('.cart-line')) {
      const moved = tops.get(line) - line.getBoundingClientRect().top;
      if (moved) play(line, [{ transform: `translateY(${moved}px)` }, { transform: 'none' }], { duration: 240 });
    }
    $('h3', next).focus();
    say(words.removed(product.name, subtotal()));
  }

  body.addEventListener('click', event => {
    const button = event.target.closest('button'), row = button?.closest('.cart-line');
    if (!row) return;
    if (button.matches('.cart-line__remove')) removeLine(row); else changeQuantity(row, Number(button.dataset.step));
  });

  /* ---- Opening and closing ---- */
  function slide(from, to, duration) {
    const fade = [{ opacity: from ? 0 : 1 }, { opacity: to ? 0 : 1 }], options = { duration: calm.matches ? 160 : duration, easing: EASE, fill: 'both' };
    drawer.animate(fade, { ...options, pseudoElement: '::backdrop' });
    return drawer.animate(calm.matches ? fade : [{ transform: `translateX(${from}%)` }, { transform: `translateX(${to}%)` }], options);
  }

  function open() {
    if (drawer.open) return;
    onOpen();
    render();
    lockPage(true);
    drawer.showModal();
    closeButton.focus();
    slide(100, 0, 320);
    if (!getCart()) say(words.loading);
  }

  let closing = false;
  async function close(then) {
    if (!drawer.open || closing) return;
    closing = true;
    await slide(0, 100, 200).finished.catch(() => { /* cancelled: close at once */ });
    closing = false;
    drawer.close();
    drawer.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    lockPage(false);
    opener.focus({ preventScroll: true });
    then?.();
  }

  /* Tab goes round inside the drawer, and Escape always closes it with the same motion */
  function onKey(event) {
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (event.key !== 'Tab') return;
    const stops = $$('button', drawer).filter(button => button.offsetWidth), at = stops.indexOf(document.activeElement);
    if (event.shiftKey ? at === 0 || document.activeElement === heading : at === stops.length - 1) {
      event.preventDefault();
      stops.at(event.shiftKey ? -1 : 0).focus();
    }
  }

  opener.addEventListener('click', open);
  closeButton.addEventListener('click', () => close());
  drawer.addEventListener('cancel', event => { event.preventDefault(); close(); });
  drawer.addEventListener('click', event => { if (event.target === drawer && event.clientX < drawer.getBoundingClientRect().left) close(); });
  drawer.addEventListener('keydown', onKey);

  return { open, refresh: () => { if (drawer.open) render(); } };
}
