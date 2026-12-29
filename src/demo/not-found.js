/* The demo's "Page not found". It can be shown at any depth, where no relative address would work, so everything it needs is inside it.
   Its button has no address until not-found-link.js has found the demo. It is unseen until then, but keeps its place, so nothing moves. */
import { readFile } from 'node:fs/promises';
import { copy } from '../data/copy.js';
import { imageSource } from '../parts/picture.js';
import { html } from '../parts/html.js';
import { allow, policy } from './page.js';

const read = (path, as) => readFile(new URL(path, import.meta.url), as);
const inside = async (path, type) => `data:${type};base64,${await read(path, 'base64')}`;

export async function notFoundPage(withoutNotes) {
  const { title, heading, text, link } = copy.notFound, logo = imageSource('logo-light');
  const style = (await read('not-found.css', 'utf8')).trim().replace('ARCHIVO', await inside('../assets/gym/fonts/archivo-early-normal.woff2', 'font/woff2'));
  const script = withoutNotes(await read('not-found-link.js', 'utf8')).trim();
  return `<!DOCTYPE html>
<html lang="en-US">
<head>
<meta charset="utf-8">${policy(`default-src 'none'; script-src ${allow(script)}; style-src ${allow(style)}; img-src 'self' data:; font-src data:; base-uri 'none'; form-action 'none'`)}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="robots" content="noindex">
<meta name="theme-color" content="#1255E9">
<style>${style}</style>
</head>
<body>
${html`<main>
<img src="${await inside(`..${logo.smallest}`, 'image/webp')}" width="${logo.width}" height="${logo.height}" alt="${copy.brand}">
<h1>${heading}</h1>
<p>${text}</p>
<a hidden>${link}</a>
</main>`}
<script>${script}</script>
</body>
</html>
`;
}
