/* The demo's start. It has no test triggers. */
import { start } from '../pages/design-c/client/start.js';

/* The parts that demo.css left for later get their real size here, before anything is measured. One at a time, with a pause after each,
   so that a slow phone goes on answering. On a reload none are waiting. */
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
