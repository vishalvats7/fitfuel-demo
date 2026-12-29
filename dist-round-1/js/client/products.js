/* S5 Products: filters, the loading, empty and error states, and the second picture. The cards are already in the page. */
import { messages } from '../data/messages.js';
import { $, $$, announce, fromTemplate } from './dom.js';
import { calm, play } from './motion.js';

const BEST_SELLERS = 'Best Sellers';
const words = messages.products;

export function startProducts({ onRetry }) {
  const section = $('#products'), title = $('#products-title'), list = $('.product-list'), status = $('#page-status');
  const cards = $$('.product-card', list), buttons = $$('.filters button', section);
  let filter = BEST_SELLERS, state = 'ready';
  let isEmpty = () => false;   /* replaced only by the test triggers */

  const matches = card => !isEmpty(filter) && (filter === BEST_SELLERS ? 'bestSeller' in card.dataset : card.dataset.category === filter);

  function showInstead(...items) {
    $$('.card-skeleton, .notice', list).forEach(item => item.remove());
    if (items.length) cards.forEach(card => { card.hidden = true; });
    list.append(...items);
  }

  function showNotice(id, text) {
    const notice = fromTemplate(id);
    if (text) $('p', notice).textContent = text;
    showInstead(notice);
    announce(status, `${$('h3', notice).textContent} ${$('p', notice).textContent}`);
    return $('button', notice);
  }

  function showCards({ say = true } = {}) {
    showInstead();
    cards.forEach(card => { card.hidden = !matches(card); });
    const shown = cards.filter(card => !card.hidden);
    if (!shown.length) {
      showNotice('products-empty', words.empty.text(filter)).addEventListener('click', () => { select(BEST_SELLERS); buttons[0].focus({ preventScroll: true }); });
      return;
    }
    if (say) announce(status, words.filtered(filter, shown.length));
    shown.forEach((card, i) => play(card, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { delay: i * 25, duration: 300 }));
    loadSecondPictures(shown);
  }

  function select(name) {
    if (name === filter) return;
    filter = name;
    buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.filter === name));
    if (state === 'ready') showCards();   /* while loading or after an error, there is nothing to filter yet */
  }

  /* Used by every link that leads to Products: the Hero button, the category bands and "Browse products" */
  function goTo(name = filter, { smooth = true } = {}) {
    select(name);
    section.scrollIntoView({ behavior: smooth && !calm.matches ? 'smooth' : 'auto' });
    title.focus({ preventScroll: true });
  }

  buttons.forEach(button => button.addEventListener('click', () => select(button.dataset.filter)));
  $$('[data-filter-link]').forEach(link => link.addEventListener('click', event => { event.preventDefault(); goTo(link.dataset.filterLink); }));

  /* ---- Pictures ---- */
  const secondImages = new Map(), hasMouse = matchMedia('(any-hover: hover)');
  let pageHasLoaded = false;

  /* Second pictures wait until the first load has finished (N08.1), and are fetched only for cards on show and only where there is a mouse. */
  function loadSecondPictures(visible) {
    if (!pageHasLoaded || !hasMouse.matches) return;
    visible.forEach(card => {
      const source = secondImages.get(card.dataset.product);
      if (!source) return;
      secondImages.delete(card.dataset.product);
      const image = new Image(source.width, source.height);
      image.className = 'product-card__second';
      image.alt = source.alt;
      image.sizes = '(min-width: 80rem) 24vw, (min-width: 40rem) 48vw, 96vw';
      image.srcset = source.srcset;
      image.src = source.src;
      image.decode().then(() => $('.product-card__media', card).append(image), () => { /* it failed: the default picture stays (10.11) */ });
    });
  }

  function useCatalog(catalog) {
    catalog.forEach(p => { if (p.secondImage) secondImages.set(p.id, p.secondImage); });
    const start = () => { pageHasLoaded = true; loadSecondPictures(cards.filter(card => !card.hidden)); };
    if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
  }

  cards.forEach(card => {
    const media = $('.product-card__media', card);
    const point = event => media.classList.toggle('is-pointed-at', event.pointerType === 'mouse' && Boolean($('.product-card__second', media)));
    media.addEventListener('pointerenter', point);
    media.addEventListener('pointermove', point);   /* also when the picture arrives while the mouse is already there */
    media.addEventListener('pointerleave', () => media.classList.remove('is-pointed-at'));  });

  return {
    goTo,
    useCatalog,
    showLoading() {
      state = 'loading';
      showInstead(...Array.from({ length: 4 }, () => fromTemplate('card-skeleton')));
      list.setAttribute('aria-busy', 'true');
      announce(status, words.loading);
    },
    showReady() { state = 'ready'; list.removeAttribute('aria-busy'); showCards(); },
    showError({ again }) {
      state = 'error';
      list.removeAttribute('aria-busy');
      showNotice('products-error', again && words.error.textAgain).addEventListener('click', () => { title.focus({ preventScroll: true }); onRetry(); });
    },
    pretendEmpty(name) { isEmpty = f => f === name; if (filter === name) showCards(); else select(name); },
  };
}
