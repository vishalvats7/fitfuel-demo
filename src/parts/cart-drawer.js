/* The Cart Drawer, the message under the cart, and the place where announcements for screen readers are written. */
import { copy } from '../data/copy.js';
import { messages } from '../data/messages.js';
import { html } from './html.js';
import { checkIcon, closeIcon, minusIcon, plusIcon } from './icons.js';
import { picture } from './picture.js';

const words = copy.drawer;

const cartLine = html`<li class="cart-line"><span class="thumb"><img alt=""></span><div><h3 tabindex="-1"></h3><p class="cart-line__each"></p>
<div class="cart-line__quantity"><span aria-hidden="true">${words.quantity}</span><div class="stepper" role="group"><button type="button" data-step="-1">${minusIcon()}</button><output aria-live="off"></output><button type="button" data-step="1">${plusIcon()}</button></div></div>
<div class="cart-line__total"><button type="button" class="util cart-line__remove">${words.remove}</button><p><span aria-hidden="true">${words.total} <b></b></span><span class="visually-hidden"></span></p></div></div><p class="cart-line__limit" hidden></p></li>`;

export const cartDrawer = ({ emptyPicture = true } = {}) => html`<dialog class="cart-drawer" aria-labelledby="cart-title">
<div class="cart-drawer__top"><h2 id="cart-title" tabindex="-1">${words.heading}</h2><button type="button" class="util" aria-label="${words.closeSpoken}">${closeIcon()}<span>${words.close}</span></button></div>
<div class="cart-drawer__body"></div>
<div class="cart-drawer__end"><p>${words.subtotal} <b></b></p><p>${words.checkout}</p></div>
<p class="visually-hidden" id="cart-status" role="status"></p>
</dialog>
<template id="cart-line"><!-- [html-validate-disable-block element-required-attributes, empty-heading, text-content -- cart-drawer.js fills these in] -->${cartLine}</template>
<template id="cart-empty"><div class="cart-empty">${emptyPicture && picture('cart-empty', { sizes: '300px', lazy: false })}<h3>${words.empty.heading}</h3><p>${words.empty.text}</p><button type="button" class="btn">${words.empty.button}</button></div></template>
<template id="cart-loading"><div class="cart-loading"><p>${messages.cart.loading}</p><i></i><i></i></div></template>
<div class="toast" aria-hidden="true">${checkIcon()}${minusIcon('icon-limit')}<p></p></div>
<p class="visually-hidden" id="page-status" role="status"></p>`;
