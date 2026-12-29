export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* A fresh copy of the first element in a <template> */
export const fromTemplate = id => document.getElementById(id).content.firstElementChild.cloneNode(true);

/* Has screen readers say a sentence. The area is emptied first, so that the same sentence is said again the second time. */
export function announce(area, text) {
  area.textContent = '';
  setTimeout(() => { area.textContent = text; }, 50);
}

/* Holds the page still behind the menu or the cart, without a sideways jump where the scrollbar was. */
export function lockPage(locked) {
  const root = document.documentElement;
  if (locked) root.style.setProperty('--scrollbar', `${innerWidth - root.clientWidth}px`);
  root.classList.toggle('is-locked', locked);
}
