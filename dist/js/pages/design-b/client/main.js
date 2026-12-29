import { loadCatalog } from '../../../client/catalog.js';
import { $, $$ } from '../../../client/dom.js';
import { startHeader } from '../../../client/header.js';
import { onFirstView, play } from '../../../client/motion.js';
import { startNewsletter } from '../../../client/newsletter.js';
import { startPictures } from '../../../client/pictures.js';
import { startShop } from '../../../client/shop.js';
import { keepInside } from '../../home/client/fit.js';
import { startMoment } from './moment.js';
import { startScene } from './scene.js';

startPictures();
const header = startHeader();
$('.menu-scrim').addEventListener('click', () => { header.closeMenu(); $('.menu-button').focus(); });
keepInside($('.opening'), $$('h1 span', $('.opening')));
keepInside($('.site-footer'), [$('.site-footer__tagline')]);
startNewsletter();

onFirstView($$('[data-enter="rise"]'), {
  rise: heading => play(heading, [{ opacity: 0, transform: 'translateY(32px)' }, { opacity: 1, transform: 'none' }]),
});

/* Test triggers (README, "Test states"). An ordinary visit never loads this file. */
const wanted = new URLSearchParams(location.search).get('state');
const test = wanted ? (await import('./test-states.js')).testState(wanted) : null;

const moment = startMoment(), load = test?.options.load ?? loadCatalog;
const shop = startShop({
  ...test?.options,
  onDrawerOpen: header.closeMenu,
  async load() {
    try {
      const catalog = await load();
      moment.ready(catalog);
      return catalog;
    } catch (error) {
      moment.failed();
      throw error;
    }
  },
});

/* Links in the scene. The first button goes straight to Products, past the scene; the category buttons are next to it already. */
const row = $('.product-list'), toFirstCard = () => { row.scrollLeft = 0; };   /* a new filter starts at its first card (B04.4) */
$$('[data-go-to]').forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  shop.products.goTo(link.dataset.goTo, { smooth: Boolean(link.closest('.lineup')) });
  toFirstCard();
}));
$$('.filters button').forEach(button => button.addEventListener('click', toFirstCard));

/* Where the cards are a row to swipe, the keyboard can move the row too. Otherwise a sold-out card, which has no button, could not be reached. */
const swipes = matchMedia('(max-width: 899px)'), setRow = () => { if (swipes.matches) row.tabIndex = 0; else row.removeAttribute('tabindex'); };
swipes.addEventListener('change', setRow);
setRow();

test?.after?.(shop);
startScene();
