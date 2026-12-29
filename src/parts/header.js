import { copy } from '../data/copy.js';
import { messages } from '../data/messages.js';
import { html } from './html.js';
import { bagIcon, menuIcon } from './icons.js';
import { picture } from './picture.js';

const { nav } = copy;
/* The Reviews link is left out when there are no reviews (FR-16). */
export const sectionLinks = hasReviews => [['#products', nav.shop], ['#benefits', nav.benefits], ['#about', nav.about], hasReviews && ['#reviews', nav.reviews]].filter(Boolean);

export const logoLink = (image, lazy = false) => html`<a class="logo" href="#top" aria-label="${copy.logoLink}">${picture(image, { alt: copy.brand, lazy })}</a>`;

const grip = angle => html`<rect class="menu-art__grip" x="42.5" y="1.9" width="15" height="4.2" rx="2.1" transform="rotate(${angle} 50 50)"/>`;
const menuArt = html`<svg class="menu-art" viewBox="0 0 100 100" aria-hidden="true"><circle class="menu-art__ring" cx="50" cy="50" r="50"/>${[0, 120, 240].map(grip)}<circle class="menu-art__face" cx="50" cy="50" r="42"/><circle class="menu-art__ring" cx="50" cy="50" r="19"/></svg>`;

export const siteHeader = ({ hasReviews }) => html`<header class="site-header">
<div class="site-header__bar">
${logoLink('logo-light')}
<button type="button" class="util menu-button" aria-expanded="false" aria-controls="site-nav">${menuIcon()}<span>${messages.menu.open}</span></button>
<nav class="site-nav" id="site-nav" aria-label="${nav.main}">${sectionLinks(hasReviews).map(([href, text]) => html`<a class="util" href="${href}">${text}</a>`)}${menuArt}</nav>
<button type="button" class="util cart-button" aria-label="${messages.cartButton(0)}" aria-haspopup="dialog">${bagIcon()}<span>${copy.cart}</span> <b class="cart-button__count" hidden></b></button>
</div>
</header>`;
