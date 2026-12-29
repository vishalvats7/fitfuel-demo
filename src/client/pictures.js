/* A picture that fails leaves its space or color, and no broken-picture symbol. The logo becomes the word FitFuel (03.4).
   Descriptions stay in place for screen readers. */
import { $$ } from './dom.js';

function markBroken(image) {
  if (image.closest('.logo')) image.replaceWith(image.alt); else image.classList.add('is-broken');
}

export function startPictures() {
  $$('img').filter(image => image.complete && image.currentSrc && !image.naturalWidth).forEach(markBroken);   /* failed before this ran */
  document.addEventListener('error', event => { if (event.target instanceof HTMLImageElement) markBroken(event.target); }, true);
}
