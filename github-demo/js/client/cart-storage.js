import { parseSaved } from './cart.js';
const KEY = 'fitfuel-demo-cart';
export const cartStorage = {
  read() {
    try { return parseSaved(sessionStorage.getItem(KEY)); } catch { return []; }
  },
  write(lines) {
    try {
      if (lines.length) sessionStorage.setItem(KEY, JSON.stringify(lines));
      else sessionStorage.removeItem(KEY);
    } catch { }
  },
};
