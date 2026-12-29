/* The pause to buy Blue Hour. Its button uses the product card's own button, so both follow the same rules and fill the same line. */
import { $ } from '../../../client/dom.js';

export function startMoment() {
  const moment = $('.moment');
  if (!moment) return { ready() {}, failed() {} };
  const id = moment.dataset.product, button = $('.moment__add', moment), cardButton = $(`.product-card[data-product="${id}"] .add-button`);

  if (button && cardButton) {
    button.addEventListener('click', () => cardButton.click());
    new MutationObserver(() => button.classList.toggle('is-done', cardButton.classList.contains('is-done'))).observe(cardButton, { attributeFilter: ['class'] });
  }
  return {
    ready(catalog) {
      const canBuy = Boolean(catalog.find(product => product.id === id)?.available);
      moment.hidden = false;
      if (button) button.hidden = !canBuy;
      $('.moment__sold-out', moment).hidden = canBuy;
    },
    /* no product data: the words and the button go, and the rest of the scene goes on (B02.4) */
    failed() { moment.hidden = true; },
  };
}
