/* The cart lasts until the tab closes. If the browser blocks storage, the cart still works until the page is reloaded (FR-23). */
import { parseSaved } from './cart.js';

const KEY = 'fitfuel-cart';

export const cartStorage = {
  read() {
    try { return parseSaved(sessionStorage.getItem(KEY)); } catch { return []; }
  },
  write(lines) {
    try {
      if (lines.length) sessionStorage.setItem(KEY, JSON.stringify(lines));
      else sessionStorage.removeItem(KEY);
    } catch { /* storage is blocked or full: keep going without it */ }
  },
};
