/* The opening: Hero, the four best sellers and Categories. In the page it is three ordinary parts, one after the other: that is the
   still version, which shows without scripts, with "reduce motion" on, and where a part would not fit. client/film.js pins them to
   one screen and plays the film behind them (PRD FR-C01). */
import { formatMoney } from '../../../client/money.js';
import { copy } from '../../../data/copy.js';
import { BEST_SELLERS, CATEGORIES } from '../../../data/products.js';
import { html } from '../../../parts/html.js';
import { STOPS } from '../client/film-times.js';
import { words } from '../words.js';
import { closeUp, facts, filmPicture, gymPicture, TALL } from './pictures.js';

const [stock, your] = copy.hero.heading.first.split(' '), [gym, bag] = copy.hero.heading.second;

const hero = html`<section class="hero" aria-labelledby="hero-title">
<picture class="hero__gym"><source media="${TALL}" srcset="${filmPicture('m', 0)}"><img src="${filmPicture('d', 0)}" alt="${words.heroImageAlt}" fetchpriority="high"></picture>
<canvas class="reel" aria-hidden="true"></canvas>
<h1 class="display" id="hero-title"><span data-out>${stock}</span> <br class="when-tall"><span data-out>${your}</span> <br class="when-wide"><span data-out><em>${gym}</em></span> <br class="when-tall"><span data-out>${bag}</span></h1>
<picture class="hero__front"><source media="${TALL}" srcset="${gymPicture('hero-front-m')}"><img src="${gymPicture('hero-front-d')}" alt=""></picture>
<div class="lede"><p data-out>${copy.hero.sentence}</p>
<div class="lede__act"><a class="btn" href="#best-sellers" data-out>${copy.hero.button}</a><p class="tagline" data-out><span>${copy.tagline[0]}</span> <span>${copy.tagline[1]}</span></p></div></div>
</section>`;

export const addButton = p => (p.available
  ? html`<button type="button" class="btn add-button" aria-label="${copy.products.add}, ${p.name}">${copy.products.add}</button>`
  : html`<p class="sold-out">${copy.products.soldOut}</p>`);

const card = ({ id, frame, side }, products) => {
  const p = products.find(product => product.id === id);
  if (!p) throw new Error(`The film stops at "${id}", which is not in src/data/products.js. The film needs new pictures (README, "Design C").`);
  return html`<div class="stop" data-side="${side}">
<picture class="stop__still"><source media="${TALL}, (max-width: 62.5em)" srcset="${filmPicture('m', frame)}"><img src="${filmPicture('d', frame)}" alt="" loading="lazy"></picture>
<article class="film-card" data-product="${p.id}" tabindex="-1" aria-labelledby="film-${p.id}">
<div class="film-card__picture" data-in>${closeUp(p, '41vw')}</div>
<div data-in><h3 id="film-${p.id}">${p.name}</h3><div class="flavor-line"><p class="film-card__flavor">${p.flavor}</p><p class="badge">${copy.products.badge}</p></div><p class="film-card__category">${p.category}</p></div>
<p class="film-card__description" data-in>${p.description}</p>
<ul class="facts" role="list" data-in>${facts(p)}</ul>
<div class="buy" data-in><p class="price">${formatMoney(p.priceCents)}</p>${addButton(p)}</div>
</article>
</div>`;
};

/* "Crunch, chew or sip?", in three pieces that rise one after the other */
const [crunch, chew, or, sip] = copy.categories.heading.split(' ');
export const shelfId = category => category.toLowerCase().replaceAll(' ', '-');

export const film = products => html`<div class="film" id="film">
<div class="film__pin">
${hero}
<section class="sellers" id="best-sellers" aria-labelledby="sellers-title">
<h2 class="visually-hidden" id="sellers-title">${BEST_SELLERS}</h2>
<noscript><p class="no-script-note">${words.noScript}</p></noscript>
${STOPS.map(stop => card(stop, products))}
</section>
<div class="film__rail" aria-hidden="true"><i></i></div>
<section class="choose" aria-labelledby="choose-title">
<h2 class="display" id="choose-title">${[crunch, `${chew} ${or}`, html`<em>${sip}</em>`].map(piece => html`<span class="piece"><span>${piece}</span></span> `)}</h2>
<ul role="list">${CATEGORIES.filter(c => products.some(p => p.category === c)).map(c => html`<li><a href="#${shelfId(c)}">${c}</a></li>`)}</ul>
</section>
</div>
</div>`;
