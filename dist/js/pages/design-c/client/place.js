/* Keeps the visitor's place (PRD C01.6). A place is what is being looked at, not a distance from the top, because the distance means
   something else after the window, the text size or the version of the opening changes.

   In the opening it is { share } of the film, or { part } of the still version. Further down it is { section, item, share }: the name of
   the part at the reading line, and how far through it. A name, not a position in a list, because the page can come back with other
   parts: a message instead of the shelves, no reviews, one shelf less. If the item is gone, its section shows from its start. */
import { $, $$ } from '../../../client/dom.js';
import { partAt, shareOf } from './film-times.js';

/* In the order of the page */
const SECTIONS = { products: '.products', benefits: '.benefits', reviews: '.reviews', about: '.about', footer: '.site-footer' }, NAMES = Object.keys(SECTIONS);
const ITEMS = '.shelf, .product-card, .notice, .benefits li, .review, .about picture';
/* A product and a shelf have a name of their own, and the message has its class. A benefit, a review or the picture has its number. */
const itemName = (e, i) => e.dataset.product || e.id || (e.matches('.notice') ? 'notice' : `${i + 1}`);

const line = () => innerHeight / 3;
/* Where a part stands in the page, or null if it does not show. Its box on the screen would be wrong while it still moves into view. */
function placeOf(element) {
  if (!element?.offsetHeight) return null;
  let top = 0;
  for (let e = element; e; e = e.offsetParent) top += e.offsetTop;
  return { top: top - scrollY, height: element.offsetHeight };
}
/* What a share is a share of. For Products and a shelf that is only down to the end of the heading: what follows can be six times as
   long when the page comes back. For anything else it is the whole height. */
function lengthOf(element, { top, height }) {
  const heading = placeOf(element.matches('.products, .shelf') ? $('h2, h3', element) : null);
  return heading ? heading.top + heading.height - top : height;
}
const isShare = n => Number.isFinite(n) && n >= -1 && n <= 2;

/* The browser's history can be edited by anyone who uses the browser: only a complete, sensible place is used. The names are only
   compared with the names on the page. They never become part of a selector or of the page. */
export function checkPlace(value) {
  if (typeof value !== 'object' || value === null) return null;
  const { section, item, part, share, spot } = value;   /* spot: a position in a list, from an earlier version. It is ignored. */
  if (NAMES.includes(section)) return typeof item === 'string' && /^[a-z0-9-]{0,60}$/.test(item) && isShare(share) ? { section, item, share } : null;
  if (Number.isInteger(part) && part >= 0 && part <= 5) return { part };
  return [section, item, part, spot].every(v => v === undefined) && isShare(share) ? { share } : null;
}

export function createPlace({ film }) {
  const root = document.documentElement, isFilm = () => root.classList.contains('is-film');
  const parts = [$('.hero'), ...$$('.stop'), $('.choose')];

  /* The sections and their items that show now */
  const spots = () => Object.entries(SECTIONS).flatMap(([section, selector]) => {
    const whole = $(selector), items = whole ? $$(ITEMS, whole) : [];
    return [{ section, item: '', element: whole }, ...items.map((element, i) => ({ section, item: itemName(element, i), element }))].map(s => ({ ...s, box: placeOf(s.element) })).filter(s => s.box);
  });

  function read() {
    if (isFilm() ? scrollY <= film.end : $('.film').getBoundingClientRect().bottom > line()) {
      return isFilm() ? { share: film.share } : { part: Math.max(0, parts.findLastIndex(e => e.getBoundingClientRect().top <= line())) };
    }
    let best = null;   /* the last part to start above the line; of cards side by side, the first */
    for (const spot of spots()) if (spot.box.top <= line() && (!best || spot.box.top > best.box.top)) best = spot;
    return best ? { section: best.section, item: best.item, share: (line() - best.box.top) / lengthOf(best.element, best.box) } : { share: 1 };
  }

  function go({ section, item, part, share }) {
    let y;
    if (section !== undefined) {
      const all = spots(), spot = all.find(s => s.section === section && s.item === item);
      if (!spot) {   /* the start of its section, as a link in the Header shows it. If that is gone too, the next section. */
        all.find(s => NAMES.indexOf(s.section) >= NAMES.indexOf(section))?.element.scrollIntoView({ behavior: 'instant' });
        return;
      }
      y = spot.box.top + scrollY + share * lengthOf(spot.element, spot.box) - line();
    } else if (isFilm()) {
      y = film.yOf(part === undefined ? share : shareOf(part));
      if (y === film.yOf(0)) y = Math.min(y, scrollY);   /* the opening also shows from above its start, where a note can stand */
    } else {
      const wanted = part ?? partAt(share);
      y = wanted ? parts[wanted].getBoundingClientRect().top + scrollY : 0;
    }
    if (Math.abs(y - scrollY) >= 1) scrollTo({ top: Math.round(y), behavior: 'instant' });
  }
  return { read, go };
}
