/* S2 Header: the line on scroll, the phone menu, and the real height for everything measured from it. */
import { messages } from '../data/messages.js';
import { $, $$, lockPage } from './dom.js';
import { calm, play } from './motion.js';

export function startHeader() {
  const header = $('.site-header'), button = $('.menu-button'), nav = $('.site-nav'), behind = [$('main'), $('.site-footer')];

  const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const isOpen = () => header.classList.contains('is-menu-open');
  function setMenu(open) {
    if (open === isOpen()) return;
    header.classList.toggle('is-menu-open', open);
    button.setAttribute('aria-expanded', open);
    $('span', button).textContent = open ? messages.menu.close : messages.menu.open;
    behind.forEach(part => { part.inert = open; });   /* the keyboard cannot reach the page hidden under the menu */
    lockPage(open);
    if (!open || calm.matches) return;
    $$('a', nav).forEach((link, i) => play(link, [{ transform: 'translateY(24px)' }, { transform: 'none' }], { delay: i * 30, duration: 280 }));
    play($('.menu-art'), [{ transform: 'translateX(40%) rotate(120deg)' }, { transform: 'none' }], { duration: 380 });
  }

  button.addEventListener('click', () => { setMenu(!isOpen()); button.focus(); });
  addEventListener('keydown', event => { if (event.key === 'Escape' && isOpen()) { setMenu(false); button.focus(); } });
  nav.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
  matchMedia('(max-width: 767px)').addEventListener('change', () => setMenu(false));

  /* Large text can make the Header taller. Bands, cards and link targets are measured from its real height. */
  const bar = $('.site-header__bar'), root = document.documentElement;
  new ResizeObserver(() => {
    root.style.removeProperty('--header-h');
    if (bar.offsetHeight > parseFloat(getComputedStyle(root).getPropertyValue('--header-h')) + 1) root.style.setProperty('--header-h', `${bar.offsetHeight}px`);
  }).observe(bar);

  return { closeMenu: () => setMenu(false) };
}
