/* The message under the cart. It is for the eye only: screen readers get the same sentence from the page's status area,
   because a message area that is hidden when its text changes is not read out reliably. */
import { $, announce } from './dom.js';

export function createToast() {
  const toast = $('.toast'), status = $('#page-status');
  let timer;
  return {
    show(text, { productId, isLimit = false }) {
      $('p', toast).textContent = text;
      toast.dataset.product = productId;   /* gives the icon the product's tint */
      toast.classList.toggle('is-limit', isLimit);
      toast.classList.add('is-on');
      announce(status, text);
      clearTimeout(timer);
      timer = setTimeout(() => toast.classList.remove('is-on'), 4000);
    },
    hide: () => toast.classList.remove('is-on'),
  };
}
