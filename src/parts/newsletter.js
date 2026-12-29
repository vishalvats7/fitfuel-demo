import { copy } from '../data/copy.js';
import { html } from './html.js';
import { alertIcon, checkIcon } from './icons.js';

const words = copy.newsletter;

/* The form sends and stores nothing (FR-18). As a second safeguard, the field has no `name`, so even the browser's own
   submit, before the script has loaded, has nothing to send, and the server's security policy blocks form submissions. */
export const newsletterSection = () => html`<section class="newsletter" id="newsletter" aria-labelledby="newsletter-title">
<h2 id="newsletter-title" data-enter="rise">${words.heading}</h2>
<div class="newsletter__side"><p>${words.sentence}</p>
<noscript><p>${words.noScript}</p></noscript>
<form class="newsletter__form" novalidate>
<label for="email">${words.label}</label>
<div class="newsletter__row"><input id="email" type="email" maxlength="254" autocomplete="email" spellcheck="false" aria-describedby="email-message">
<p class="newsletter__message" id="email-message" role="status">${checkIcon()}${alertIcon()}<span></span></p><button type="submit" class="btn">${words.button}</button></div>
</form></div>
</section>`;
