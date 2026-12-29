import { copy } from '../data/copy.js';
import { logoLink, sectionLinks } from './header.js';
import { html } from './html.js';

export const siteFooter = ({ hasReviews }) => html`<footer class="site-footer">
<div class="site-footer__bar">
${logoLink('logo-dark', true)}
<nav aria-label="${copy.nav.footer}"><ul role="list">${sectionLinks(hasReviews).map(([href, text]) => html`<li><a class="util" href="${href}">${text}</a></li>`)}</ul></nav>
</div>
<p class="site-footer__tagline"><span>${copy.tagline[0]}</span> <span>${copy.tagline[1]}</span></p>
</footer>`;
