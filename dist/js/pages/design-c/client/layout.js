/* Chooses between the film and the still version by measuring whether the words fit (PRD C01.7), and keeps the visitor's place when
   anything changes. Two classes on <html>, which first.js has already guessed:
   is-composed  the Hero's words stand above the packs, inside one screen
   is-film      the opening is pinned to the screen and the film plays */
import { $, $$ } from '../../../client/dom.js';
import { calm } from '../../../client/motion.js';
import { shareOf } from './film-times.js';
import { checkPlace, createPlace } from './place.js';

export function startLayout(film) {
  const root = document.documentElement, { classList } = root, pin = $('.film__pin'), hero = $('.hero'), title = $('h1'), lede = $('.lede'), categories = $('.choose');
  const bar = $('.site-header__bar'), menuButton = $('.menu-button'), cards = $$('.film-card'), tall = matchMedia('(max-aspect-ratio: 9/10)');
  const barEnd = () => parseFloat(getComputedStyle($('.site-header')).top) + bar.offsetHeight;   /* while scrolling. At the very top, a note above can hold it lower */

  function heroFits() {
    const box = classList.contains('is-film') ? pin : hero, W = box.clientWidth, H = box.clientHeight, isTall = tall.matches;
    /* The top of the highest pack under the words: the yellow box on tall windows, the orange carton on wide ones. The picture covers the window. */
    const packs = isTall ? H / 2 + .0273 * Math.max(H, W * 16 / 9) : H / 2 - .0386 * Math.max(H, W * 9 / 16);
    const ends = $$('span', title).map(e => title.offsetLeft + e.offsetLeft + e.offsetWidth);
    return title.offsetTop >= barEnd() && parseFloat(getComputedStyle(title).fontSize) >= 40 && Math.max(...ends) <= W - 12
      && lede.offsetTop + lede.offsetHeight <= packs - 8 && lede.offsetLeft + lede.scrollWidth <= W
      && (isTall ? title.offsetTop + title.offsetHeight <= lede.offsetTop + 8 : lede.offsetLeft >= Math.max(ends[0], ends[1]) + 16);
  }
  function filmFits() {
    const H = pin.clientHeight, end = barEnd();
    return heroFits() && categories.offsetTop >= end && categories.offsetTop + categories.offsetHeight <= H - 16 && categories.scrollWidth <= innerWidth
      && cards.every(card => !card.offsetHeight || (card.scrollWidth <= card.clientWidth + 1 && (tall.matches
        ? card.offsetHeight <= H - end - 96   /* room for the pack above the card */
        : card.scrollHeight <= card.clientHeight + 1 && parseFloat(getComputedStyle(card).paddingTop) >= end)));
  }

  const place = createPlace({ film });
  /* One screen tall and one letter wide: a change in either means a new window or text size. A phone's sliding address bar changes neither. */
  const ruler = document.createElement('i');
  ruler.className = 'ruler';
  document.body.append(ruler);
  const windowSize = () => `${innerWidth} ${ruler.offsetHeight} ${ruler.offsetWidth}`;
  let size = '', here = null, measured = '', timer = 0, saving = 0, putAt = -1, notedAt = 0, notedLength = 0, isRestoring = false;
  /* A scroll that this file made is not a new place. Otherwise the place would drift a little with every change of the window. */
  const goTo = kept => { place.go(kept); here = kept; putAt = notedAt = scrollY; notedLength = root.scrollHeight; };
  /* Nor is it one when the page has become shorter, for example because the products did not load, and the browser had to move the visitor up to its new end */
  const isPushed = () => root.scrollHeight < notedLength && notedAt > root.scrollHeight - innerHeight + 1;

  /* What can change size without the window changing: the words, when the fonts arrive or their spacing changes, and the Header */
  const watched = [bar, title, ...$$('span', title), lede, ...$$('p, .btn', lede), ...cards.flatMap(card => [...card.children]), ...$$('h2, .piece, ul', categories)];
  const places = () => watched.map(e => `${e.offsetWidth} ${e.offsetHeight}`).join();

  function update() {
    clearTimeout(timer);
    /* The page can have moved a moment ago, by a link or the address, without its scroll event having come yet */
    const isMissed = !isRestoring && size === windowSize() && Math.abs(scrollY - notedAt) > 1 && !isPushed();
    const kept = isMissed || !here ? place.read() : here, before = root.className;
    classList.add('is-composed', 'is-film');
    if (calm.matches || !filmFits()) {
      classList.remove('is-film');
      if (!heroFits()) classList.remove('is-composed');
    }
    film.set(classList.contains('is-film'));
    if ((here && scrollY > 0) || before !== root.className) goTo(kept);   /* without `here`, the visitor scrolled before the script came: they are where they want to be */
    film.cut();
    size = windowSize(); here = kept; notedAt = scrollY; notedLength = root.scrollHeight; measured = places();
  }

  /* Noted while scrolling: once the window has changed it is too late, because the page is already laid out anew */
  const save = () => { try { history.replaceState({ place: here }, ''); } catch { /* not allowed: a reload then depends on the browser alone */ } };
  addEventListener('scroll', () => {
    if (isRestoring || size !== windowSize() || Math.abs(scrollY - putAt) < 1) return;
    if (isPushed()) { update(); return; }
    putAt = -1; notedAt = scrollY; notedLength = root.scrollHeight;
    here = place.read();
    clearTimeout(saving);
    saving = setTimeout(save, 200);
  }, { passive: true });
  addEventListener('pagehide', save);

  /* "Shop Best Sellers": the first stop, wherever the page is */
  function toFirstStop(behavior = calm.matches ? 'instant' : 'smooth') {
    if (classList.contains('is-film')) scrollTo({ top: film.yOf(shareOf(1)), behavior }); else $('.stop').scrollIntoView({ behavior });
    cards[0].focus({ preventScroll: true });
  }

  /* The browser puts a returning visitor back at the same distance from the top. This makes sure that it is also the same place. */
  const isReturning = performance.getEntriesByType('navigation')[0]?.type !== 'navigate', saved = isReturning ? checkPlace(history.state?.place) : null;
  here = saved;
  isRestoring = Boolean(saved);
  film.set(classList.contains('is-film'));   /* measured before update() reads the place: the visitor may already have scrolled */
  update();
  classList.add('is-ready');   /* until now Categories, which stands over the Hero, was kept out of sight */
  if (saved) {
    /* Until the page has loaded, the browser and late fonts can still move it; from the visitor's first own movement on, leave it alone */
    const done = () => { isRestoring = false; }, own = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    own.forEach(type => addEventListener(type, done, { once: true, passive: true }));
    const settle = () => setTimeout(() => { if (isRestoring) { goTo(saved); film.cut(); } done(); });
    if (document.readyState === 'complete') settle(); else addEventListener('load', settle, { once: true });
  }
  if (!saved && location.hash === '#best-sellers') toFirstStop('instant');

  const soon = () => { clearTimeout(timer); timer = setTimeout(update, 100); };
  addEventListener('resize', () => { if (size !== windowSize()) soon(); });
  /* The open menu can make the Header taller for a while. That must not change the page behind it. */
  const look = () => { if (size !== windowSize()) soon(); else if (menuButton.ariaExpanded !== 'true' && places() !== measured) update(); };
  const observer = new ResizeObserver(look);
  [ruler, ...watched].forEach(element => observer.observe(element));
  new MutationObserver(look).observe(menuButton, { attributeFilter: ['aria-expanded'] });
  calm.addEventListener('change', update);

  return { toFirstStop };
}
