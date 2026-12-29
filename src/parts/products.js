import { formatMoney } from '../client/money.js';
import { copy } from '../data/copy.js';
import { messages } from '../data/messages.js';
import { BEST_SELLERS, CATEGORIES } from '../data/products.js';
import { html } from './html.js';
import { checkIcon } from './icons.js';
import { picture } from './picture.js';

const words = copy.products;
export const filters = [BEST_SELLERS, ...CATEGORIES];

/* The pack is a share of its picture area, which is a card wide and never counted past 480 px. */
const packSizes = share => `(min-width: 80rem) ${Math.ceil(share * 24)}vw, (min-width: 40rem) ${Math.ceil(share * 48)}vw, min(${Math.ceil(share * 96)}vw, ${Math.ceil(share * 480)}px)`;

const buy = p => html`<div class="product-card__buy"><p class="price">${formatMoney(p.priceCents)}</p>${p.available
  ? html`<button type="button" class="btn add-button" aria-label="${words.add}, ${p.name}"><span>${words.add}</span>${checkIcon()}</button>`
  : html`<p class="product-card__sold-out">${words.soldOut}</p>`}</div>`;

/* data-product gives the card its tint and pack size, from the generated product styles. */
const productCard = p => html`<li class="product-card" data-enter="packshot" data-product="${p.id}" data-category="${p.category}"${p.bestSeller && html` data-best-seller`}${!p.bestSeller && html` hidden`}>
<article class="product-card__frame" aria-labelledby="name-${p.id}">
<div class="product-card__media">${picture(p.images[0].file, { alt: p.images[0].alt, sizes: packSizes(p.packshot.width), className: 'product-card__packshot' })}</div>
${p.bestSeller && html`<p class="product-card__badge">${words.badge}</p>`}
<p class="product-card__category">${p.category}</p>
<h3 class="product-card__name" id="name-${p.id}">${p.name}</h3>
<p class="product-card__flavor">${p.flavor}</p>
<p class="product-card__description">${p.description}</p>
<ul class="product-card__facts" role="list"><li>${p.packSize}</li><li>${p.calories}</li><li class="product-card__key-amount">${p.keyAmount.value} ${p.keyAmount.unit} ${p.keyAmount.of}</li></ul>
${buy(p)}
</article>
</li>`;

const notice = (id, { heading, text = '', button }) => html`<template id="${id}"><li class="notice"><div><h3>${heading}</h3><p>${text}</p><button type="button" class="btn">${button}</button></div></li></template>`;

export const productsSection = products => html`<section class="products" id="products" aria-labelledby="products-title">
<h2 class="section-heading" id="products-title" tabindex="-1" data-enter="rise">${words.heading}</h2>
<div class="filters" role="group" aria-label="${words.filters}">${filters.map(f => html`<button type="button" data-filter="${f}" aria-pressed="${f === BEST_SELLERS}">${checkIcon()}<span>${f}</span></button>`)}</div>
<noscript><p class="no-script-note">${words.noScript}</p></noscript>
<ul class="product-list" role="list">
${products.map(productCard)}
</ul>
<template id="card-skeleton"><li class="card-skeleton" aria-hidden="true"><div class="product-card__frame"><div class="product-card__media"></div><i></i><i></i><i></i><i></i><i></i><i></i></div></li></template>
${notice('products-empty', { heading: messages.products.empty.heading, button: messages.products.empty.button })}
${notice('products-error', messages.products.error)}
</section>`;
