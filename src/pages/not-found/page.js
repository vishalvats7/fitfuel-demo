/* Shown for any address that does not exist (FR-25). */
import { copy } from '../../data/copy.js';
import { html } from '../../parts/html.js';
import { picture } from '../../parts/picture.js';

const words = copy.notFound;

export default {
  file: '404.html',
  title: words.title,
  styles: ['tokens', 'base', 'controls', 'header', 'pages/not-found/not-found', 'preferences'],
  header: html`<header class="site-header"><div class="site-header__bar"><span class="logo">${picture('logo-light', { alt: copy.brand, lazy: false })}</span></div></header>`,
  main: html`<div class="not-found"><h1>${words.heading}</h1><p>${words.text}</p><a class="btn" href="/">${words.link}</a></div>`,
};
