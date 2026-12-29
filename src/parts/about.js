import { copy } from '../data/copy.js';
import { html } from './html.js';
import { picture } from './picture.js';

export const aboutSection = () => html`<section class="about" id="about" aria-labelledby="about-title">
<div class="about__text"><h2 id="about-title" data-enter="rise">${copy.about.heading}</h2>${copy.about.paragraphs.map(p => html`<p>${p}</p>`)}</div>
<div class="about__picture">${picture('about-bag', { alt: copy.about.imageAlt, sizes: '(min-width: 1024px) min(43vw, 820px), min(92vw, 820px)' })}</div>
</section>`;
