/* S4 Categories: one band per category, one screen tall, with two packs rising from the bottom edge. */
import imageSizes from '../../../data/image-sizes.json' with { type: 'json' };
import { copy } from '../../../data/copy.js';
import { CATEGORIES } from '../../../data/products.js';
import { html } from '../../../parts/html.js';
import { arrowIcon } from '../../../parts/icons.js';
import { picture } from '../../../parts/picture.js';

/* `wide` and `phone` are the shares of a pack's length that show. Each ends between two lines of print, so the band's edge
   never cuts a name or a logo. Change one only together with the picture it belongs to. */
const bands = [
  { category: 'Snacks', ground: '#FFA36C', packs: [{ id: 'slow-ember-chickpeas', wide: 0.747, phone: 0.915 }, { id: 'night-market-edamame', wide: 0.545, phone: 0.8645 }] },
  { category: 'Protein Bars', ground: '#F3B9C0', packs: [{ id: 'front-row-protein-bar', wide: 0.49, phone: 0.82 }, { id: 'bakery-window-protein-bar', wide: 0.55, phone: 0.912 }] },
  { category: 'Energy Drinks', ground: '#9CDAC6', packs: [{ id: 'blue-hour-energy-drink', wide: 0.505, phone: 0.8045 }, { id: 'second-sunset-energy-drink', wide: 0.535, phone: 0.8045 }] },
];

const size = id => imageSizes[`band-${id}`];
const isWrappedBar = id => size(id).width > size(id).height;   /* drawn lying down, shown standing up */
/* a pack's width for each 1 px of its visible height, so that it can never be stretched */
const ratio = (id, shown) => Math.min(size(id).width, size(id).height) / Math.max(size(id).width, size(id).height) / shown;
/* the widest pair sets the visible height, so that it is the same in all three bands */
const widestPair = view => Math.max(...bands.map(b => b.packs.reduce((sum, p) => sum + ratio(p.id, p[view]), 0)));
const pair = { wide: widestPair('wide'), phone: widestPair('phone') };
const n4 = n => Number(n.toFixed(4));

const slug = category => category.toLowerCase().replaceAll(' ', '-');

/* Generated styles: the numbers above, handed to styles/categories.css. */
export const categoryStyles = () => [
  `.band{--pair:${n4(pair.wide)};--pair-phone:${n4(pair.phone)}}`,
  ...bands.map(b => `.band--${slug(b.category)}{--ground:${b.ground}}`),
  ...bands.flatMap(b => b.packs.map(p => `.band__pack--${p.id}{--shown:${p.wide};--ratio:${n4(ratio(p.id, p.wide))};--shown-phone:${p.phone};--ratio-phone:${n4(ratio(p.id, p.phone))}}`)),
].join('\n');

/* The picture's own width in the window: its share of the row, or its full length for a bar that stands up. */
function sizesFor({ id, wide, phone }) {
  const share = (shown, view, row) => Math.ceil((isWrappedBar(id) ? 1 / shown : ratio(id, shown)) / pair[view] * row);
  return `(max-width: 767px) and (orientation: portrait) ${share(phone, 'phone', 92)}vw, (min-width: 768px) and (min-aspect-ratio: 1/1) ${share(wide, 'wide', 46)}vw, ${share(wide, 'wide', 93)}vw`;
}

const pack = p => html`<span class="band__pack band__pack--${p.id}${isWrappedBar(p.id) && ' band__pack--upright'}">${picture(`band-${p.id}`, { sizes: sizesFor(p) })}</span>`;

/* the last word and the arrow stay together on one line */
function name(category) {
  const words = category.split(' '), last = words.pop();
  return html`<strong class="band__name">${words.map(w => `${w} `)}<span>${last}${arrowIcon('band__arrow')}</span></strong>`;
}

/* A category without products has no band (08.4). */
export const categoriesSection = products => html`<section class="categories" aria-labelledby="categories-title">
<h2 class="section-heading" id="categories-title" data-enter="rise">${copy.categories.heading}</h2>
<noscript><p class="no-script-note">${copy.categories.noScript}</p></noscript>
<ul class="bands" role="list">
${bands.filter(b => products.some(p => p.category === b.category)).map(b => html`<li data-enter="packs"><a class="band band--${slug(b.category)}" href="#products" data-filter-link="${b.category}">${name(b.category)}<span class="band__art" aria-hidden="true"><span class="band__row">${b.packs.map(pack)}</span></span></a></li>
`)}</ul>
</section>`;

if (bands.some(b => !CATEGORIES.includes(b.category))) throw new Error('A band names a category that is not in products.js');
