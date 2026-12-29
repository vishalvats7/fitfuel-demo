export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
export const fromTemplate = id => document.getElementById(id).content.firstElementChild.cloneNode(true);
export function announce(area, text) {
  area.textContent = '';
  setTimeout(() => { area.textContent = text; }, 50);
}
export function lockPage(locked) {
  const root = document.documentElement;
  if (locked) root.style.setProperty('--scrollbar', `${innerWidth - root.clientWidth}px`);
  root.classList.toggle('is-locked', locked);
}
