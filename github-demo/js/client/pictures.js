import { $$ } from './dom.js';
function markBroken(image) {
  if (image.closest('.logo')) image.replaceWith(image.alt); else image.classList.add('is-broken');
}
export function startPictures() {
  $$('img').filter(image => image.complete && image.currentSrc && !image.naturalWidth).forEach(markBroken);
  document.addEventListener('error', event => { if (event.target instanceof HTMLImageElement) markBroken(event.target); }, true);
}
