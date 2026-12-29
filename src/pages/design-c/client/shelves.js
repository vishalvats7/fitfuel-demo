/* Products in design C: three shelves with no filter, the loading and error states, and the second picture (PRD FR-C05).
   The cards are already in the page. */
import { messages } from '../../../data/messages.js';
import { $, $$, announce, fromTemplate } from '../../../client/dom.js';
import { calm } from '../../../client/motion.js';

const words = messages.products;

export function startShelves({ onRetry }) {
  const section = $('#products'), title = $('#products-title'), status = $('#page-status'), root = document.documentElement;
  let state = 'ready';

  /* The three states show the same section. While loading, each shelf holds four shapes the size of its cards. */
  function show(next, notice) {
    state = next;
    root.classList.toggle('has-no-products', next !== 'ready');   /* the film's cards go too, and the film goes on (C03.4) */
    section.toggleAttribute('data-failed', next === 'error');
    section.setAttribute('aria-busy', next === 'loading');
    $$('.card-skeleton, .notice', section).forEach(e => e.remove());
    if (next === 'loading') $$('.shelf__row', section).forEach(row => row.append(...Array.from({ length: 4 }, () => fromTemplate('card-skeleton'))));
    if (notice) section.append(notice);
  }

  /* A shelf by its category name, or the whole section. Its heading takes focus, so that screen readers say where the page went. */
  function goTo(name, { smooth = true } = {}) {
    const shelf = $$('.shelf', section).find(e => $('h3', e).textContent === name), target = shelf && state !== 'error' ? shelf : section;
    target.scrollIntoView({ behavior: smooth && !calm.matches ? 'smooth' : 'instant' });
    (target === section ? title : $('h3', shelf)).focus({ preventScroll: true });
  }

  /* ---- The plain packshot, shown only while a mouse is over the picture itself ---- */
  const hasMouse = matchMedia('(any-hover: hover)');
  let hasAsked = false;
  function loadPackshots() {
    if (hasAsked || !hasMouse.matches) return;
    hasAsked = true;
    $$('.product-card__media', section).forEach(media => {
      const { pack, packWidth, packHeight } = media.dataset, image = new Image(packWidth, packHeight), panel = document.createElement('span');
      panel.className = 'product-card__second';
      image.alt = '';
      image.sizes = '(max-width: 63.9rem) 36vw, 18vw';
      image.srcset = pack;
      image.src = pack.split(' ')[0];
      image.decode().then(() => { panel.append(image); media.append(panel); }, () => { /* it failed: the close-up stays (10.11) */ });
    });
  }
  $$('.product-card__media', section).forEach(media => {
    const point = event => media.classList.toggle('is-pointed-at', event.pointerType === 'mouse' && Boolean($('.product-card__second', media)));
    media.addEventListener('pointerenter', point);
    media.addEventListener('pointermove', point);   /* also when the picture arrives while the mouse is already there */
    media.addEventListener('pointerleave', () => media.classList.remove('is-pointed-at'));
  });

  return {
    goTo,
    /* After the first load, once the shelves come near, so that the film's pictures go first (N08.1) */
    prepare() {
      const near = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { near.disconnect(); loadPackshots(); } }, { rootMargin: '100%' });
      const start = () => near.observe(section);
      if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
    },
    showLoading() { show('loading'); announce(status, words.loading); },
    showReady() { show('ready'); announce(status, ''); },
    showError({ again }) {
      const notice = fromTemplate('products-error');
      if (again) $('p', notice).textContent = words.error.textAgain;
      show('error', notice);
      announce(status, `${words.error.heading} ${$('p', notice).textContent}`);
      $('button', notice).addEventListener('click', () => { title.focus({ preventScroll: true }); onRetry(); });
    },
    /* A category with no products has no shelf and no link (C05.2). The build leaves them out; this is only for the test trigger. */
    pretendEmpty(name) { $$('.shelf', section).find(e => $('h3', e).textContent === name).remove(); $$('.choose a').find(a => a.textContent === name).closest('li').remove(); },
  };
}
