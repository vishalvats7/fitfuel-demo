import { start } from '../pages/design-c/client/start.js';
const root = document.documentElement;
if (!root.classList.contains('has-started')) {
  for (const part of document.querySelectorAll('.shelf, .product-card, .benefits, .reviews, .about, .site-footer')) {
    part.classList.add('is-sized');
    part.getBoundingClientRect();
    await new Promise(done => { setTimeout(done); });
  }
  root.classList.add('has-started');
}
start();
