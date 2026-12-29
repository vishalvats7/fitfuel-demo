/* An <img> that lets the browser pick the right size. Width and height reserve its space, so nothing moves when it arrives. */
import imageSizes from '../data/image-sizes.json' with { type: 'json' };
import { html } from './html.js';

export const imageUrl = (name, width) => `/assets/img/${name}-${width}.webp`;

export function imageSource(name) {
  const size = imageSizes[name];
  if (!size) throw new Error(`No picture called "${name}". Add it to scripts/images.mjs and run: npm run images`);
  const { width, height, widths } = size;
  return { width, height, src: imageUrl(name, widths.at(-1)), srcset: widths.length > 1 ? widths.map(w => `${imageUrl(name, w)} ${w}w`).join(', ') : null, smallest: imageUrl(name, widths[0]) };
}

export function picture(name, { alt = '', sizes = '100vw', lazy = true, className = null } = {}) {
  const { width, height, src, srcset } = imageSource(name);
  /* `sizes` and `loading` come before the addresses, so that the browser knows them before it starts a download */
  return html`<img${className && html` class="${className}"`}${lazy && html` loading="lazy"`}${srcset && html` sizes="${sizes}" srcset="${srcset}"`} src="${src}" width="${width}" height="${height}" alt="${alt}">`;
}
