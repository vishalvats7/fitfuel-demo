/* Test triggers for design C (FR-27): the same names as in design A, and two of its own. They are listed in README.md. */
import { $, $$ } from '../../../client/dom.js';
import { testState as shared } from '../../home/client/test-states.js';

const FEATURED = 'jar-raid-peanut-butter-bites', MISSING = '/assets/gym/film/missing.webp';

export function testState(names) {
  const list = names.split(','), test = shared(names), hasNoFilm = list.includes('film-missing') || list.includes('pictures-fail');
  if (hasNoFilm) {
    $$('.film picture source').forEach(source => source.remove());
    $$('.hero__gym img, .hero__front img, .stop__still img').forEach(image => { image.src = MISSING; });
  }
  if (list.includes('best-seller-sold-out')) {
    $$(`[data-product="${FEATURED}"] .add-button`).forEach(button => {
      const text = document.createElement('p');
      text.className = 'sold-out';
      text.textContent = $('.product-card .sold-out').textContent;
      button.replaceWith(text);
    });
  }
  return { ...test, filmFolder: hasNoFilm ? '/assets/gym/film/missing' : undefined };
}
