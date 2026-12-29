/* Pictures and headings that only design C has. The pictures are the designer's own files, copied unchanged (README, "Design C"). */
import { html } from '../../../parts/html.js';

const IMG = '/assets/gym/img/', CLOSE_WIDTHS = [420, 660, 900];

/* The two shapes of window. The styles and scripts use the same words: keep them alike. */
export const TALL = '(max-aspect-ratio: 9/10)';
export const filmPicture = (shape, frame) => `/assets/gym/film/${shape}/f${String(frame).padStart(3, '0')}.webp`;
export const gymPicture = name => `${IMG}${name}.webp`;

/* The colorful close-up. In this design it comes first and carries the product's approved description (C05.4). */
export const closeUp = (product, sizes) => html`<img class="close-up" loading="lazy" sizes="${sizes}" srcset="${CLOSE_WIDTHS.map(w => `${IMG}close-${product.id}-${w}.webp ${w}w`).join(', ')}" src="${IMG}close-${product.id}-900.webp" width="900" height="900" alt="${product.images[0].alt}">`;

/* A heading from the approved words, with one of them leaning forward, as the logo does. `lines` breaks it; the words must be the same. */
export function heading(text, leaning, lines = [text]) {
  if (lines.join(' ') !== text || text.split(leaning).length !== 2) throw new Error(`These lines are not the approved heading "${text}"`);
  return lines.map((line, i) => { const [before, after] = line.includes(leaning) ? line.split(leaning) : [line]; return html`${i > 0 && html` <br>`}${before}${after !== undefined && html`<em>${leaning}</em>${after}`}`; });
}

/* Amounts in brackets, such as "(142 g)", stay on one line */
export const facts = p => [p.packSize, p.calories, `${p.keyAmount.value} ${p.keyAmount.unit} ${p.keyAmount.of}`].map(text => html`<li>${text.replace(/\([^)]*\)/g, part => part.replaceAll(' ', '\u00a0'))}</li>`);
