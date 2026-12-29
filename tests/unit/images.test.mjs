/* The logo stays exactly #0055FF: every exact blue pixel of the resized original is still exact in the file the site uses. */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { it } from 'node:test';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const FOLDER = fileURLToPath(new URL('../../src/assets/img/', import.meta.url));
const DESIGN = fileURLToPath(new URL('../../../03-design/home-assets/', import.meta.url));
const pixels = image => sharp(image).ensureAlpha().raw().toBuffer();
const isBlue = (d, i) => d[i] === 0 && d[i + 1] === 85 && d[i + 2] === 255 && d[i + 3] === 255;
const source = name => name.replace(/^pack-/, 'v5/pack-').replace(/^view-/, 'v5/view-').replace(/^hero-/, 'v5/bag-').replace(/^band-/, 'v7/band-').replace(/^benefit-/, 'v7/').replace('about-bag', 'v7/bag').replace('cart-empty', 'v7/bag-empty').replace('logo-light', 'v5/logo-light').replace('logo-dark', 'v7/logo-dark');

const files = readdirSync(FOLDER).filter(f => f.endsWith('.webp'));

it(`all ${files.length} pictures keep the exact brand blue`, { timeout: 120_000 }, async () => {
  for (const file of files) {
    const [, name, width] = file.match(/^(.+)-(\d+)\.webp$/);
    const [made, original] = [await pixels(FOLDER + file), await pixels(await sharp(`${DESIGN}${source(name)}.webp`).resize({ width: Number(width), kernel: 'mitchell' }).png().toBuffer())];
    let blue = 0, kept = 0;
    for (let i = 0; i < original.length; i += 4) if (isBlue(original, i)) { blue += 1; kept += isBlue(made, i); }
    assert.ok(blue > 20, `${file}: only ${blue} blue pixels to check`);
    assert.equal(kept, blue, file);
  }
});

it('the large can in design B has a flat, exact logo at every size (B05.3)', async () => {
  const folder = fileURLToPath(new URL('../../src/assets/scene/', import.meta.url)), cans = readdirSync(folder);
  assert.ok(cans.length >= 3);
  for (const file of cans) {
    const { data, info } = await sharp(readFileSync(folder + file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    /* the monogram stands in the top quarter, left of the middle; its edges blend into black, its inside must be one color */
    let exact = 0, other = 0;
    for (let y = Math.round(info.height * .14); y < info.height * .2; y += 1) for (let x = Math.round(info.width * .14); x < info.width * .4; x += 1) {
      const i = (y * info.width + x) * 4;
      if (isBlue(data, i)) exact += 1; else if (data[i + 2] > 250 && data[i] < 60) other += 1;
    }
    assert.ok(exact > 300 && other < exact * .06, `${file}: ${exact} exact, ${other} nearly`);
  }
});

it('design C: the close-ups keep the exact brand blue', { timeout: 120_000 }, async () => {
  const folder = fileURLToPath(new URL('../../src/assets/gym/img/', import.meta.url)), hover = fileURLToPath(new URL('../../../03-design/products/hover/', import.meta.url));
  const closeUps = readdirSync(folder).filter(f => f.startsWith('close-'));
  assert.equal(closeUps.length, 36);
  for (const file of closeUps) {
    const [, name, width] = file.match(/^close-(.+)-(\d+)\.webp$/);
    const [made, original] = [await pixels(folder + file), await pixels(await sharp(`${hover}${name}.png`).flatten({ background: '#fff' }).resize({ width: Number(width), kernel: 'mitchell' }).png().toBuffer())];
    let blue = 0, kept = 0;
    for (let i = 0; i < original.length; i += 4) if (isBlue(original, i)) { blue += 1; kept += isBlue(made, i); }
    assert.ok(blue > 20 && kept === blue, `${file}: ${kept} of ${blue}`);
  }
});
