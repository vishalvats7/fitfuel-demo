import { $, $$ } from '../../../client/dom.js';
import { partAt, shareOf } from './film-times.js';
const SECTIONS = { products: '.products', benefits: '.benefits', reviews: '.reviews', about: '.about', footer: '.site-footer' }, NAMES = Object.keys(SECTIONS);
const ITEMS = '.shelf, .product-card, .notice, .benefits li, .review, .about picture';
const itemName = (e, i) => e.dataset.product || e.id || (e.matches('.notice') ? 'notice' : `${i + 1}`);
const line = () => innerHeight / 3;
function placeOf(element) {
  if (!element?.offsetHeight) return null;
  let top = 0;
  for (let e = element; e; e = e.offsetParent) top += e.offsetTop;
  return { top: top - scrollY, height: element.offsetHeight };
}
function lengthOf(element, { top, height }) {
  const heading = placeOf(element.matches('.products, .shelf') ? $('h2, h3', element) : null);
  return heading ? heading.top + heading.height - top : height;
}
const isShare = n => Number.isFinite(n) && n >= -1 && n <= 2;
export function checkPlace(value) {
  if (typeof value !== 'object' || value === null) return null;
  const { section, item, part, share, spot } = value;
  if (NAMES.includes(section)) return typeof item === 'string' && /^[a-z0-9-]{0,60}$/.test(item) && isShare(share) ? { section, item, share } : null;
  if (Number.isInteger(part) && part >= 0 && part <= 5) return { part };
  return [section, item, part, spot].every(v => v === undefined) && isShare(share) ? { share } : null;
}
export function createPlace({ film }) {
  const root = document.documentElement, isFilm = () => root.classList.contains('is-film');
  const parts = [$('.hero'), ...$$('.stop'), $('.choose')];
  const spots = () => Object.entries(SECTIONS).flatMap(([section, selector]) => {
    const whole = $(selector), items = whole ? $$(ITEMS, whole) : [];
    return [{ section, item: '', element: whole }, ...items.map((element, i) => ({ section, item: itemName(element, i), element }))].map(s => ({ ...s, box: placeOf(s.element) })).filter(s => s.box);
  });
  function read() {
    if (isFilm() ? scrollY <= film.end : $('.film').getBoundingClientRect().bottom > line()) {
      return isFilm() ? { share: film.share } : { part: Math.max(0, parts.findLastIndex(e => e.getBoundingClientRect().top <= line())) };
    }
    let best = null;
    for (const spot of spots()) if (spot.box.top <= line() && (!best || spot.box.top > best.box.top)) best = spot;
    return best ? { section: best.section, item: best.item, share: (line() - best.box.top) / lengthOf(best.element, best.box) } : { share: 1 };
  }
  function go({ section, item, part, share }) {
    let y;
    if (section !== undefined) {
      const all = spots(), spot = all.find(s => s.section === section && s.item === item);
      if (!spot) {
        all.find(s => NAMES.indexOf(s.section) >= NAMES.indexOf(section))?.element.scrollIntoView({ behavior: 'instant' });
        return;
      }
      y = spot.box.top + scrollY + share * lengthOf(spot.element, spot.box) - line();
    } else if (isFilm()) {
      y = film.yOf(part === undefined ? share : shareOf(part));
      if (y === film.yOf(0)) y = Math.min(y, scrollY);
    } else {
      const wanted = part ?? partAt(share);
      y = wanted ? parts[wanted].getBoundingClientRect().top + scrollY : 0;
    }
    if (Math.abs(y - scrollY) >= 1) scrollTo({ top: Math.round(y), behavior: 'instant' });
  }
  return { read, go };
}
