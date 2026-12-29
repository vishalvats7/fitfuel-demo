import { copy } from '../data/copy.js';
import { html } from './html.js';
import { picture } from './picture.js';

export const benefitsSection = () => html`<section class="benefits" id="benefits" aria-label="${copy.benefits.name}">
<h2 class="section-heading" data-enter="rise">${copy.benefits.heading}</h2>
<ul class="benefits__rows" role="list">
${copy.benefits.items.map(b => html`<li>${picture(b.image, { sizes: '(min-width: 640px) 300px, 240px' })}<h3>${b.title}</h3><p>${b.text}</p></li>
`)}</ul>
</section>`;
