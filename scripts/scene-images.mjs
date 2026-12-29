/* Makes the large Blue Hour can for design B's scroll scene, into src/assets/scene.
   It is drawn again, four times larger and without its floor shadow, by the approved artwork itself:
   03-design/products/source/packs.js, which is only read. It is then stored like every other picture (images.mjs),
   so the logo stays exactly #0055FF. Run it again only when the artwork changes: npm run images:scene */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { resize } from './images.mjs';

const at = path => fileURLToPath(new URL(path, import.meta.url));
const SOURCE = at('../../03-design/products/source/'), OUT = at('../src/assets/scene/');
const WIDTHS = [400, 600, 880];
const BOX = { x: 400, y: 56, width: 400, height: 1096 };   /* where the can stands in the artwork, which is 1200 units square */

const base64 = async file => (await readFile(file)).toString('base64');
const logo = async name => `data:image/png;base64,${await base64(at(`../../03-design/logo/${name}.png`))}`;
const art = (await readFile(`${SOURCE}packs.js`, 'utf8')).replace('const OUT = 1200, S = 2,', 'const OUT = 1200, S = 4,');
if (!art.includes('S = 4,')) throw new Error('packs.js has changed: its size setting was not found');
const fonts = await Promise.all([500, 600, 700, 800].map(async w => `@font-face{font-family:Sora;font-weight:${w};src:url(data:font/woff2;base64,${await base64(`${SOURCE}fonts/sora-latin-${w}-normal.woff2`)})}`));

const browser = await chromium.launch({ channel: 'chrome' }), page = await browser.newPage();
await page.setContent(`<style>${fonts.join('')}</style>`);
await page.addScriptTag({ content: art });
await page.evaluate(async logos => window.init(...logos), [await logo('fitfuel-logo-light-bg-blue'), await logo('fitfuel-logo-dark-bg-0055ff')]);
/* cv, FORM, P, N, S and the rest belong to packs.js */
const png = await page.evaluate(`(() => {
  shadow = () => {}; CUR = 'blue-hour-energy-drink'; LOG[CUR] = []; flatStart();
  const big = cv(N, N), pen = big.getContext('2d', { willReadFrequently: true }), cut = cv(${BOX.width} * S, ${BOX.height} * S);
  FORM.can(pen, P[CUR]); pen.setTransform(1, 0, 0, 1, 0, 0); pen.drawImage(flatEnd(), 0, 0);
  cut.getContext('2d').drawImage(big, -${BOX.x} * S, -${BOX.y} * S);
  return cut.toDataURL('image/png');
})()`);
await browser.close();

await mkdir(OUT, { recursive: true });
const can = Buffer.from(png.split(',')[1], 'base64');
for (const width of WIDTHS) {
  const picture = await resize(can, width);
  await writeFile(`${OUT}can-${width}.webp`, picture);
  console.log(`src/assets/scene/can-${width}.webp, ${Math.round(picture.length / 1000)} KB`);
}
