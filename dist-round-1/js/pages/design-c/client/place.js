/* Keeps the visitor's place (PRD C01.6). A place is what is being looked at, not a distance from the top, because the distance means
   something else after the window, the text size or the version of the opening changes.

   In the opening it is { share } of the film, or { part } of the still version. Further down it is { spot, share }: which part of the
   page is at the reading line, and how far through it. It holds numbers only. */
import { $, $$ } from '../../../client/dom.js';
import { partAt, shareOf } from './film-times.js';

const SPOTS = '.products, .shelf, .product-card, .notice, .benefits, .benefits li, .reviews, .review, .about, .about picture, .site-footer';
const line = () => innerHeight / 3;
/* Where a part stands in the page. Its box on the screen would be wrong while it still moves into view. */
function placeOf(element) {
  let top = 0;
  for (let e = element; e; e = e.offsetParent) top += e.offsetTop;
  return { top: top - scrollY, height: element.offsetHeight };
}
const isShare = n => Number.isFinite(n) && n >= -1 && n <= 2;

/* The browser's history can be edited by anyone who uses the browser: only a complete, sensible place is used. */
export function checkPlace(value) {
  if (typeof value !== 'object' || value === null) return null;
  const { spot, part, share } = value;
  if (Number.isInteger(spot) && spot >= 0 && isShare(share)) return { spot, share };
  if (Number.isInteger(part) && part >= 0 && part <= 5) return { part };
  return spot === undefined && isShare(share) ? { share } : null;
}

export function createPlace({ film }) {
  const root = document.documentElement, isFilm = () => root.classList.contains('is-film');
  const parts = [$('.hero'), ...$$('.stop'), $('.choose')], spots = () => $$(SPOTS);

  function read() {
    if (isFilm() ? scrollY <= film.end : $('.film').getBoundingClientRect().bottom > line()) {
      return isFilm() ? { share: film.share } : { part: Math.max(0, parts.findLastIndex(e => e.getBoundingClientRect().top <= line())) };
    }
    let best = null;   /* the last part to start above the line; of cards side by side, the first */
    spots().forEach((element, spot) => {
      const { top, height } = placeOf(element);
      if (height && top <= line() && (!best || top > best.top)) best = { spot, top, share: (line() - top) / height };
    });
    return best ? { spot: best.spot, share: best.share } : { share: 1 };
  }

  function go({ spot, part, share }) {
    let y;
    if (spot !== undefined) {
      const element = spots()[spot], box = element && placeOf(element);
      if (!box?.height) return;
      y = box.top + scrollY + share * box.height - line();
    } else if (isFilm()) y = film.yOf(part === undefined ? share : shareOf(part));
    else {
      const wanted = part ?? partAt(share);
      y = wanted ? parts[wanted].getBoundingClientRect().top + scrollY : 0;
    }
    if (Math.abs(y - scrollY) >= 1) scrollTo({ top: Math.round(y), behavior: 'instant' });
  }
  return { read, go };
}
