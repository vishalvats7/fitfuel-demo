/* The public practice demo: design C with a note at the top, true words in the form, the cart and the Footer, and nothing else changed. */
import { createHash } from 'node:crypto';
import './words.js';   /* first: it changes the words before the parts are made */
import { copy } from '../data/copy.js';
import page from '../pages/design-c/page.js';
import { html } from '../parts/html.js';

/* GitHub Pages sends no headers of ours, so the rules stand in the page. A page cannot forbid framing this way: browsers ignore that rule here. */
export const allow = text => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;   /* one exact script or style inside a page */
export const rulesWith = script => `default-src 'none'; script-src 'self' ${allow(script)}; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'`;
export const policy = rules => html`
<meta http-equiv="Content-Security-Policy" content="${rules}">
<meta name="referrer" content="no-referrer">`;

export default {
  ...page,
  file: 'index.html',
  title: copy.home.title,
  description: copy.home.description,
  head: html`<meta property="og:type" content="website">
<meta property="og:title" content="${copy.home.title}">
<meta property="og:description" content="${copy.demo.preview}">
${page.head}<script async fetchpriority="high" src="/js/demo/returning.js"></script>
`,
  styles: [...page.styles, 'demo/demo'],
  noScriptStyles: ['pages/design-c/styles/no-script', 'demo/no-script'],
  script: 'demo/main.js',
  header: html`<aside class="demo-note"><p>${copy.demo.note}</p></aside>
${page.header}`,
};
