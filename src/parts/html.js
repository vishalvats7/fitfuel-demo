/* html`...` escapes every value put into it, so product or review text can never become markup.
   Lists are joined, and null, undefined and false print nothing. Output of html`...` can be nested as it is. */
class Html {
  constructor(text) { this.text = text; }
  toString() { return this.text; }
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function print(value) {
  if (value === null || value === undefined || value === false) return '';
  if (value instanceof Html) return value.text;
  if (Array.isArray(value)) return value.map(print).join('');
  return String(value).replace(/[&<>"']/g, c => ESCAPES[c]);
}

export const html = (strings, ...values) => new Html(strings.reduce((out, s, i) => out + print(values[i - 1]) + s));
