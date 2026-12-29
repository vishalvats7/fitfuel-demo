/* What the site build (build.mjs) and the demo build (build-demo.mjs) share */
import { readdir, readFile } from 'node:fs/promises';
import { join, posix, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { products } from '../src/data/products.js';
import { imageSource } from '../src/parts/picture.js';

export const SRC = fileURLToPath(new URL('../src/', import.meta.url));

/* Every file inside a folder, as paths like "img/icon.png" */
export const filesIn = async folder => (await readdir(folder, { recursive: true, withFileTypes: true })).filter(e => e.isFile()).map(e => relative(folder, join(e.parentPath, e.name)).split(sep).join('/'));

/* Each product's tint and pack size, for any part that carries data-product: cards, reviews, cart lines and the message. */
export const productStyles = () => products.map(p => `[data-product="${p.id}"]{--tint:${p.packshot.tint};--pack-w:${p.packshot.width};--pack-h:${p.packshot.height}}`).join('\n');

/* What the browser needs to run the cart and the second pictures. Fields are listed one by one, so the internal `invented` marker cannot slip in. */
export const catalog = () => products.map(p => ({
  id: p.id,
  name: p.name,
  category: p.category,
  priceCents: p.priceCents,
  available: p.available,
  thumb: (({ smallest, width, height }) => ({ src: smallest, width, height }))(imageSource(p.images[0].file)),
  secondImage: p.images[1] ? (({ src, srcset, width, height }) => ({ src, srcset, width, height, alt: p.images[1].alt }))(imageSource(p.images[1].file)) : null,
}));

export const styleFile = name => join(SRC, name.includes('/') ? `${name}.css` : `styles/${name}.css`);

/* The scripts a page starts with, found by following its imports, so the browser can fetch them together. */
export async function modulesOf(file, found = new Set()) {
  if (found.has(file)) return found;
  found.add(file);
  for (const [, path] of (await readFile(join(SRC, file), 'utf8')).matchAll(/^import\s[^'"]*['"](\.[^'"]+)['"]/gm)) await modulesOf(posix.join(posix.dirname(file), path), found);
  return found;
}

/* A page's styles in one file. The notes in them are for people who read the source, so a page can leave them out. */
const withoutNotes = css => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '\n').trimStart();
export async function stylesOf({ styles, extraStyles, leanStyles }) {
  const css = [(await Promise.all(styles.map(s => readFile(styleFile(s), 'utf8')))).join('\n'), productStyles(), extraStyles?.()].filter(Boolean).join('\n');
  return leanStyles ? withoutNotes(css) : css;
}
