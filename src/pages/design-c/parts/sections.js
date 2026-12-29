/* Benefits, Customer Reviews, About, and Newsletter with the Footer. The words come from src/data/copy.js, as in the other designs. */
import { copy } from '../../../data/copy.js';
import { messages } from '../../../data/messages.js';
import { sectionLinks } from '../../../parts/header.js';
import { html } from '../../../parts/html.js';
import { star } from '../../../parts/icons.js';
import { picture } from '../../../parts/picture.js';
import { gymPicture, heading, TALL } from './pictures.js';

const BENEFIT_PICTURES = { 'benefit-flavors': 'flavor', 'benefit-pocket': 'stash', 'benefit-numbers': 'numbers' };

export const benefitsSection = () => html`<section class="benefits" id="benefits" aria-label="${copy.benefits.name}">
<h2 class="display">${heading(copy.benefits.heading, 'pack.', ['Easy to pick.', 'Easy to pack.'])}</h2>
<ul role="list">
${copy.benefits.items.map(b => html`<li data-enter="rise"><img src="${gymPicture(BENEFIT_PICTURES[b.image])}" alt="" loading="lazy"><h3>${b.title}</h3><p>${b.text}</p></li>
`)}</ul>
</section>`;

const review = (r, product) => html`<li class="review" data-enter="rise">
${picture(product.images[0].file, { sizes: '(max-width: 560px) 200px, 25vw' })}
<figure><div class="review__rating"><span class="review__stars" aria-hidden="true">${[1, 2, 3, 4, 5].map(n => star(n <= r.rating))}</span><span aria-hidden="true">${copy.reviews.rating(r.rating)}</span><span class="visually-hidden">${copy.reviews.ratingSpoken(r.rating)}</span></div>
<blockquote><p>${r.text}</p></blockquote>
<figcaption><b>${r.name}</b> ${product.name}</figcaption></figure>
</li>
`;

export const reviewsSection = (reviews, products) => reviews.length > 0 && html`<section class="reviews" id="reviews" aria-label="${copy.reviews.name}">
<h2 class="display">${heading(copy.reviews.heading, 'fizz.')}</h2>${copy.demo && html`
<p class="demo-line">${copy.demo.reviews}</p>`}
<ul class="reviews__list" role="list">
${reviews.map(r => review(r, products.find(p => p.id === r.productId)))}</ul>
<p class="visually-hidden" id="reviews-status" role="status"></p>
<template id="review-skeleton" data-announce="${messages.reviews.loading}"><li class="review review-skeleton" aria-hidden="true"><i></i><div><i></i><i></i><i></i></div></li></template>
</section>`;

export const aboutSection = () => html`<section class="about" id="about" aria-labelledby="about-title">
<div class="about__words"><h2 class="display" id="about-title" data-enter="rise">${heading(copy.about.heading, 'FitFuel.')}</h2>
<div data-enter="rise">${copy.about.paragraphs.map(p => html`<p>${p}</p>`)}</div></div>
<picture><source media="${TALL}" srcset="${gymPicture('bag-m')}" width="1200" height="1140"><img src="${gymPicture('bag-d')}" width="2200" height="1100" alt="${copy.about.imageAlt}" loading="lazy"></picture>
</section>`;

/* The form sends and stores nothing (FR-18): client/newsletter.js, shared by every design. As a second safeguard the field has no `name`. */
const words = copy.newsletter;
const newsletter = html`<section class="newsletter" id="newsletter" aria-labelledby="newsletter-title">
<h2 class="display" id="newsletter-title">${heading(words.heading, words.heading.split(' ').at(-1))}</h2>
<p>${words.sentence}</p>
<noscript><p>${words.noScript}</p></noscript>
<form class="newsletter__form" novalidate>
<label for="email">${words.label}</label>
<div class="newsletter__row"><input id="email" type="email" maxlength="254" autocomplete="email" spellcheck="false" aria-describedby="email-message"><button type="submit" class="btn">${words.button}</button></div>
<p class="newsletter__message" id="email-message" role="status"><span></span></p>
</form>
</section>`;

/* The logo is as wide as the page, so it has a larger file than in the other designs */
export const siteFooter = ({ hasReviews }) => html`<footer class="site-footer">
<div class="site-footer__top">
${newsletter}
<nav aria-label="${copy.nav.footer}"><ul role="list">${sectionLinks(hasReviews).map(([href, text]) => html`<li><a href="${href}">${text}</a></li>`)}</ul></nav>
</div>
<p class="tagline"><span>${copy.tagline[0]}</span> <span>${copy.tagline[1]}</span></p>
<a class="logo" href="#top" aria-label="${copy.logoLink}"><img loading="lazy" src="/assets/gym/img/logo-dark.png" width="2099" height="362" alt="${copy.brand}"></a>${copy.demo && html`
<div class="demo-footer"><p>${copy.demo.footer}</p><p>${copy.demo.privacy.before}<a href="${copy.demo.privacy.address}">${copy.demo.privacy.link}</a>${copy.demo.privacy.after}</p></div>`}
</footer>`;
