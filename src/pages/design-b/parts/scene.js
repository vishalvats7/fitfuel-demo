/* The scroll scene: the Hero, the Blue Hour moment and the line-up with its category buttons.
   As written here it is two still screens, which is what shows without a script, with reduced motion, and in windows too small
   for the scene. client/scene.js turns it into one screen that stays in place while the page scrolls. */
import { formatMoney } from '../../../client/money.js';
import { copy } from '../../../data/copy.js';
import { BEST_SELLERS, CATEGORIES } from '../../../data/products.js';
import { html } from '../../../parts/html.js';
import { arrowIcon, checkIcon } from '../../../parts/icons.js';

const CAN = [400, 600, 880].map(width => `/assets/scene/can-${width}.webp ${width}w`).join(', ');   /* made by scripts/scene-images.mjs */
const FEATURED = 'blue-hour-energy-drink', KIND = / Energy Drink$/;   /* large, the name stands without its last words; they are still read out */

const hero = html`<section class="scene__part opening" aria-labelledby="hero-title">
<h1 id="hero-title"><span>${copy.hero.heading.first}</span> <span>${copy.hero.heading.second.join(' ')}</span></h1>
<div class="opening__foot"><p class="opening__sentence">${copy.hero.sentence}</p><a class="btn" href="#products" data-go-to="${BEST_SELLERS}">${copy.hero.button}</a><p class="opening__tagline">${copy.tagline.join(' ')}</p></div>
</section>`;

const moment = p => html`<section class="scene__part moment" data-product="${p.id}" aria-labelledby="moment-title">
<div class="moment__words"><p class="moment__category">${p.category}</p>
<h2 id="moment-title">${p.name.replace(KIND, '')}<span class="visually-hidden">${p.name.match(KIND)?.[0]}</span></h2>
<p class="moment__flavor">${p.flavor}</p>
<p class="moment__description">${p.description}</p>
<ul class="moment__facts" role="list"><li>${p.packSize}</li><li>${p.calories}</li><li>${p.keyAmount.value} ${p.keyAmount.unit} ${p.keyAmount.of}</li></ul>
<div class="moment__buy"><p class="price">${formatMoney(p.priceCents)}</p>${p.available && html`<button type="button" class="btn moment__add" aria-label="${copy.products.add}, ${p.name}"><span>${copy.products.add}</span>${checkIcon()}</button>`}<p class="moment__sold-out"${p.available && html` hidden`}>${copy.products.soldOut}</p></div></div>
</section>`;

/* A category without products has no button (08.4). */
const lineup = products => html`<section class="scene__part lineup" aria-labelledby="categories-title">
<h2 id="categories-title">${copy.categories.heading}</h2>
<noscript><p>${copy.categories.noScript}</p></noscript>
<ul class="lineup__links" role="list">${CATEGORIES.filter(c => products.some(p => p.category === c)).map(c => html`<li><a class="pill" href="#products" data-go-to="${c}">${c}${arrowIcon()}</a></li>`)}</ul>
</section>`;

export function scene(products) {
  const featured = products.find(p => p.id === FEATURED);
  return html`<div class="scene" data-can="${CAN}"><div class="scene__pin">
<canvas class="scene__view" aria-hidden="true"></canvas><canvas class="scene__view scene__view--end" aria-hidden="true"></canvas>
${hero}
${featured && moment(featured)}
${lineup(products)}
</div></div>`;
}
