/* Makes every picture the site uses, from the approved files in 03-design, into src/assets/img.
   The originals are only read. Run it again only when a picture changes: npm run images

   Ordinary WebP and AVIF shift #0055FF by a few steps, so the logo would stop being the brand blue.
   Each file is therefore simplified a little (near-lossless), its exact blue pixels are put back, and
   the result is stored without further loss. tests/unit/images.test.mjs checks the blue in every file. */
import { copyFile, mkdir, readdir, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { products } from '../src/data/products.js';

const at = path => fileURLToPath(new URL(path, import.meta.url));
const DESIGN = at('../../03-design/home-assets/');
const OUT = at('../src/assets/img/');

const heroPacks = ['sunday-drive-protein-bars', 'blue-hour-energy-drink', 'tent-flap-trail-mix', 'second-sunset-energy-drink', 'slow-ember-chickpeas'];
const bandPacks = ['slow-ember-chickpeas', 'night-market-edamame', 'front-row-protein-bar', 'bakery-window-protein-bar', 'blue-hour-energy-drink', 'second-sunset-energy-drink'];

/* name of the new file, the approved picture it comes from, and the sizes to make as shares of its width */
const jobs = [
  ...products.map(p => [`pack-${p.id}`, `v5/pack-${p.id}.webp`, [0.4, 0.7, 1]]),
  ...products.map(p => [`view-${p.id}`, `v5/view-${p.id}.webp`, [0.42, 0.66, 1]]),
  ...heroPacks.map(id => [`hero-${id}`, `v5/bag-${id}.webp`, [0.5, 0.75, 1]]),
  ...bandPacks.map(id => [`band-${id}`, `v7/band-${id}.webp`, [0.42, 0.66, 1]]),
  ['benefit-flavors', 'v7/flavors.webp', [0.4, 0.66, 1]],
  ['benefit-pocket', 'v7/pocket.webp', [0.4, 0.66, 1]],
  ['benefit-numbers', 'v7/numbers.webp', [0.4, 0.66, 1]],
  ['about-bag', 'v7/bag.webp', [0.4, 0.66, 1]],
  ['cart-empty', 'v7/bag-empty.webp', [0.5, 1]],
];

export const isBrandBlue = (pixels, i) => pixels[i] === 0 && pixels[i + 1] === 85 && pixels[i + 2] === 255 && pixels[i + 3] === 255;
export const rawPixels = image => sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

export async function resize(source, width) {
  const small = await sharp(source).resize({ width, kernel: 'mitchell' }).png().toBuffer();
  const exact = await rawPixels(small);
  const simple = await rawPixels(await sharp(small).webp({ nearLossless: true, quality: 40, alphaQuality: 100, effort: 6 }).toBuffer());
  for (let i = 0; i < exact.data.length; i += 4) if (isBrandBlue(exact.data, i)) exact.data.copy(simple.data, i, i, i + 4);
  return sharp(simple.data, { raw: simple.info }).webp({ lossless: true, effort: 6 }).toBuffer();
}

async function makeIcon() {   /* the monogram alone, cut from the approved logo, for the browser tab */
  const logo = await rawPixels(at('../../03-design/logo/fitfuel-logo-light-bg-blue.png'));
  const { width, height } = logo.info;
  let [left, top, right, bottom] = [width, height, 0, 0];
  for (let i = 0; i < logo.data.length; i += 4) {
    if (!isBrandBlue(logo.data, i)) continue;
    const x = (i / 4) % width, y = Math.floor(i / 4 / width);
    left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  return sharp(logo.data, { raw: logo.info })
    .extract({ left, top, width: right - left + 1, height: bottom - top + 1 })
    .resize({ width: 64, height: 64, fit: 'contain', background: '#0000', kernel: 'mitchell' }).png().toBuffer();
}

async function run() {
  await mkdir(OUT, { recursive: true });
  const sizes = {};
  for (const [name, from, shares] of jobs) {
    const source = join(DESIGN, from), { width, height } = await sharp(source).metadata();
    const widths = shares.map(s => Math.round(width * s));
    await Promise.all(widths.map(async w => writeFile(join(OUT, `${name}-${w}.webp`), await resize(source, w))));
    sizes[name] = { width, height, widths };
  }
  for (const [name, from] of [['logo-light', 'v5/logo-light.webp'], ['logo-dark', 'v7/logo-dark.webp']]) {
    const { width, height } = await sharp(join(DESIGN, from)).metadata();
    await copyFile(join(DESIGN, from), join(OUT, `${name}-${width}.webp`));   /* small and already lossless */
    sizes[name] = { width, height, widths: [width] };
  }
  await writeFile(join(OUT, 'icon.png'), await makeIcon());
  await writeFile(at('../src/data/image-sizes.json'), `${JSON.stringify(sizes, null, 1)}\n`);
  console.log(`${(await readdir(OUT)).length} pictures in src/assets/img`);
}

if (basename(process.argv[1] ?? '') === 'images.mjs') await run();
