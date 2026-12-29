/* The outer page, shared by every page. There are no inline styles or scripts, so the server can forbid them. */
import { copy } from '../data/copy.js';
import { html } from './html.js';

export const documentPage = ({ policy, title, description, themeColor = '#F8F8F8', firstFonts = [800], head, stylesheet, noScriptStyles = '/css/no-script.css', script, modules = [], header, main, footer, after }) => html`<!DOCTYPE html>
<html lang="en-US">
<head>
<meta charset="utf-8">${policy}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
${description && html`<meta name="description" content="${description}">`}
<meta name="robots" content="noindex">
<meta name="theme-color" content="${themeColor}">
<link rel="icon" href="/assets/img/icon.png" type="image/png">
${firstFonts.map(weight => html`<link rel="preload" href="/assets/fonts/sora-latin-${weight}-normal.woff2" as="font" type="font/woff2" crossorigin>
`)}${head}<link rel="stylesheet" href="${stylesheet}">
<noscript><link rel="stylesheet" href="${noScriptStyles}"></noscript>
${modules.map(m => html`<link rel="modulepreload" href="${m}">
`)}${script && html`<script type="module" src="${script}"></script>`}
</head>
<body id="top">
<a class="skip-link" href="#main">${copy.skip}</a>
${header}
<main id="main" tabindex="-1">
${main}
</main>
${footer}
${after}
</body>
</html>
`;
