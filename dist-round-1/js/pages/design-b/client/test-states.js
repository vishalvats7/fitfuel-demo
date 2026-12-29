/* Test triggers for design B (FR-27): the same names as in design A, and one of its own. They are listed in README.md. */
import { $ } from '../../../client/dom.js';
import { loadCatalog } from '../../../client/catalog.js';
import { testState as shared } from '../../home/client/test-states.js';

export function testState(names) {
  const list = names.split(','), test = shared(names), featured = $('.moment')?.dataset.product;
  if (list.includes('pictures-fail')) $('.scene').dataset.can = '/assets/scene/missing.webp 1w';
  if (list.includes('blue-hour-sold-out')) {
    test.options.load = async () => (await loadCatalog()).map(product => (product.id === featured ? { ...product, available: false } : product));
    const text = document.createElement('p');
    text.className = 'product-card__sold-out';
    text.textContent = $('.moment__sold-out').textContent;
    $(`.product-card[data-product="${featured}"] .add-button`).replaceWith(text);
  }
  return test;
}
