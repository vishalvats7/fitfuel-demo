import { $, announce } from './dom.js';
export function createToast() {
  const toast = $('.toast'), status = $('#page-status');
  let timer;
  return {
    show(text, { productId, isLimit = false }) {
      $('p', toast).textContent = text;
      toast.dataset.product = productId;
      toast.classList.toggle('is-limit', isLimit);
      toast.classList.add('is-on');
      announce(status, text);
      clearTimeout(timer);
      timer = setTimeout(() => toast.classList.remove('is-on'), 4000);
    },
    hide: () => toast.classList.remove('is-on'),
  };
}
