import { $, $$ } from '../../../client/dom.js';
import { startHeader } from '../../../client/header.js';
import { calm, onFirstView, play } from '../../../client/motion.js';
import { startNewsletter } from '../../../client/newsletter.js';
import { startPictures } from '../../../client/pictures.js';
import { startShop } from '../../../client/shop.js';
import { keepInside } from './fit.js';
import { startHero } from './hero.js';

startPictures();
const header = startHeader();
startHero();
$$('.band').forEach(band => keepInside(band, $$('.band__name', band)));
startNewsletter();

onFirstView($$('[data-enter]'), {
  rise: heading => play(heading, [{ opacity: 0, transform: 'translateY(32px)' }, { opacity: 1, transform: 'none' }]),
  packs: band => { if (!calm.matches) $$('.band__pack', band).forEach((pack, i) => play(pack, [{ transform: 'translateY(46%)' }, { transform: 'none' }], { delay: i * 25, duration: 320 })); },
  packshot: card => play($('.product-card__packshot', card), [{ transform: 'translateY(16px)' }, { transform: 'none' }], { duration: 380 }),
});

/* Test triggers (README, "Test states"). An ordinary visit never loads this file. */
const wanted = new URLSearchParams(location.search).get('state');
const test = wanted ? (await import('./test-states.js')).testState(wanted) : null;
const shop = startShop({ onDrawerOpen: header.closeMenu, ...test?.options });
test?.after?.(shop);
