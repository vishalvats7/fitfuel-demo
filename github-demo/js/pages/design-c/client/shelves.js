import { messages } from '../../../data/messages.js';
import { $, $$, announce, fromTemplate } from '../../../client/dom.js';
import { calm } from '../../../client/motion.js';
const words = messages.products;
export function startShelves({ onRetry }) {
  const section = $('#products'), title = $('#products-title'), status = $('#page-status'), root = document.documentElement;
  let state = 'ready';
  function show(next, notice) {
    state = next;
    root.classList.toggle('has-no-products', next !== 'ready');
    section.toggleAttribute('data-failed', next === 'error');
    section.setAttribute('aria-busy', next === 'loading');
    $$('.card-skeleton, .notice', section).forEach(e => e.remove());
    if (next === 'loading') $$('.shelf__row', section).forEach(row => row.append(...Array.from({ length: 4 }, () => fromTemplate('card-skeleton'))));
    if (notice) section.append(notice);
  }
  function goTo(name, { smooth = true } = {}) {
    const shelf = $$('.shelf', section).find(e => $('h3', e).textContent === name), target = shelf && state !== 'error' ? shelf : section;
    target.scrollIntoView({ behavior: smooth && !calm.matches ? 'smooth' : 'instant' });
    (target === section ? title : $('h3', shelf)).focus({ preventScroll: true });
  }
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
      image.decode().then(() => { panel.append(image); media.append(panel); }, () => { });
    });
  }
  $$('.product-card__media', section).forEach(media => {
    const point = event => media.classList.toggle('is-pointed-at', event.pointerType === 'mouse' && Boolean($('.product-card__second', media)));
    media.addEventListener('pointerenter', point);
    media.addEventListener('pointermove', point);
    media.addEventListener('pointerleave', () => media.classList.remove('is-pointed-at'));
  });
  return {
    goTo,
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
    pretendEmpty(name) { $$('.shelf', section).find(e => $('h3', e).textContent === name).remove(); $$('.choose a').find(a => a.textContent === name).closest('li').remove(); },
  };
}
