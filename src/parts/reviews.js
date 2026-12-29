import { copy } from '../data/copy.js';
import { messages } from '../data/messages.js';
import { html } from './html.js';
import { star } from './icons.js';
import { picture } from './picture.js';

const words = copy.reviews;

const review = (r, product) => html`<li><figure class="review">
<div class="review__rating"><span class="review__stars" aria-hidden="true">${[1, 2, 3, 4, 5].map(n => star(n <= r.rating))}</span><span aria-hidden="true">${words.rating(r.rating)}</span><span class="visually-hidden">${words.ratingSpoken(r.rating)}</span></div>
<blockquote><p>${r.text}</p></blockquote>
<figcaption><span class="thumb" data-product="${product.id}">${picture(product.images[0].file, { sizes: '64px' })}</span><span><b>${r.name}</b>${product.name}</span></figcaption>
</figure></li>
`;

export const reviewsSection = (reviews, products) => reviews.length > 0 && html`<section class="reviews" id="reviews" aria-label="${words.name}">
<h2 class="section-heading" data-enter="rise">${words.heading}</h2>
<ul class="reviews__list" role="list">
${reviews.map(r => review(r, products.find(p => p.id === r.productId)))}</ul>
<p class="visually-hidden" id="reviews-status" role="status"></p>
<template id="review-skeleton" data-announce="${messages.reviews.loading}"><li aria-hidden="true"><div class="review-skeleton"><i></i><i></i><i></i></div></li></template>
</section>`;
