/* Products: three shelves of four (PRD FR-C05) */
import { formatMoney } from '../../../client/money.js';
import { copy } from '../../../data/copy.js';
import { messages } from '../../../data/messages.js';
import { CATEGORIES } from '../../../data/products.js';
import { html } from '../../../parts/html.js';
import { imageSource } from '../../../parts/picture.js';
import { words } from '../words.js';
import { addButton, shelfId } from './film.js';
import { closeUp, facts, heading } from './pictures.js';

const { error } = messages.products;

/* The plain packshot is asked for by client/shelves.js, only where there is a mouse */
const card = p => {
  const pack = imageSource(p.images[0].file);
  return html`<li class="product-card" data-product="${p.id}" data-enter="rise">
<div class="product-card__media" data-pack="${pack.srcset}" data-pack-width="${pack.width}" data-pack-height="${pack.height}">${closeUp(p, '(max-width: 63.9rem) 47vw, 24vw')}</div>
<h4 class="product-card__name">${p.name}</h4>
<div class="flavor-line"><p class="product-card__flavor">${p.flavor}</p>${p.bestSeller && html`<p class="badge">${copy.products.badge}</p>`}</div>
<p class="product-card__description">${p.description}</p>
<ul class="facts" role="list">${facts(p)}</ul>
<div class="buy"><p class="price">${formatMoney(p.priceCents)}</p>${addButton(p)}</div>
</li>`;
};

/* The design starts Snacks with these two, so that the orange and the brown picture do not stand side by side. All others keep the order of the data. */
const FIRST = ['slow-ember-chickpeas', 'tent-flap-trail-mix'];
const inOrder = products => [...FIRST.flatMap(id => products.filter(p => p.id === id)), ...products.filter(p => !FIRST.includes(p.id))];

const shelf = (category, products) => products.length > 0 && html`<div class="shelf" id="${shelfId(category)}">
<h3 tabindex="-1">${category}</h3>
<ul class="shelf__row" role="list">${products.map(card)}</ul>
</div>`;

export const shelvesSection = products => html`<section class="products" id="products" aria-labelledby="products-title">
<h2 class="display" id="products-title" tabindex="-1">${heading(copy.products.heading, 'go-to.')}</h2>${copy.demo && html`
<p class="demo-line">${copy.demo.products}</p>`}
<noscript><p class="no-script-note">${words.noScript}</p></noscript>
${CATEGORIES.map(c => shelf(c, inOrder(products.filter(p => p.category === c))))}
<template id="card-skeleton"><li class="card-skeleton" aria-hidden="true"><div class="product-card__media"></div><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></li></template>
<template id="products-error"><div class="notice"><h3>${error.heading}</h3><p>${error.text}</p><button type="button" class="btn">${error.button}</button></div></template>
</section>`;
