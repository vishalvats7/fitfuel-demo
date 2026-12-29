import { $, $$ } from '../../../client/dom.js';
import { startHeader } from '../../../client/header.js';
import { onFirstView, play } from '../../../client/motion.js';
import { startNewsletter } from '../../../client/newsletter.js';
import { startPictures } from '../../../client/pictures.js';
import { createFilm } from './film.js';
import { startLayout } from './layout.js';
import { startShop } from './shop.js';
export function start(test) {
  startPictures();
  const header = startHeader(), layout = startLayout(createFilm({ folder: test?.filmFolder }));
  const shop = startShop({ ...test?.options, onDrawerOpen: header.closeMenu });
  startNewsletter();
  const bar = $('.site-header'), page = [$('main'), $('.site-footer')];
  new MutationObserver(() => page.forEach(part => { part.inert = false; })).observe($('.menu-button'), { attributeFilter: ['aria-expanded'] });
  bar.addEventListener('focusout', event => { if (event.relatedTarget && !bar.contains(event.relatedTarget)) header.closeMenu(); });
  document.addEventListener('click', event => { if (!event.target.closest('.site-header')) header.closeMenu(); });
  matchMedia('(max-width: 860px)').addEventListener('change', header.closeMenu);
  $('.hero .btn').addEventListener('click', event => { event.preventDefault(); layout.toFirstStop(); });
  $$('.choose a').forEach(link => link.addEventListener('click', event => { event.preventDefault(); shop.products.goTo(link.textContent); }));
  onFirstView($$('[data-enter="rise"]'), {
    rise: element => play(element, [{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: element.matches('li') ? [...element.parentNode.children].indexOf(element) * 30 : 0 }),
  });
  test?.after?.(shop);
}
