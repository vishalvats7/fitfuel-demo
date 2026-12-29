/* Saves two screenshots next to each other with their difference in red, and says how much differs. Used by compare.mjs and compare-b.mjs. */
import sharp from 'sharp';

const raw = png => sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
export async function sideBySide(folder, name, a, b) {
  const [d, w] = [await raw(a), await raw(b)], width = Math.min(d.info.width, w.info.width), height = Math.min(d.info.height, w.info.height), diff = Buffer.alloc(width * height * 4, 255);
  let changed = 0;
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    const i = (y * d.info.width + x) * 4, j = (y * w.info.width + x) * 4, k = (y * width + x) * 4, off = Math.max(...[0, 1, 2].map(c => Math.abs(d.data[i + c] - w.data[j + c])));
    if (off > 48) { changed += 1; diff.set([220, 0, 60, 255], k); } else { const grey = 255 - Math.round((255 - (d.data[i] + d.data[i + 1] + d.data[i + 2]) / 3) * 0.25); diff.set([grey, grey, grey, 255], k); }
  }
  const gap = 24;
  await sharp({ create: { width: width * 3 + gap * 2, height, channels: 3, background: '#777' } })
    .composite([{ input: await sharp(a).extract({ left: 0, top: 0, width, height }).toBuffer(), left: 0, top: 0 }, { input: await sharp(b).extract({ left: 0, top: 0, width, height }).toBuffer(), left: width + gap, top: 0 }, { input: await sharp(diff, { raw: { width, height, channels: 4 } }).png().toBuffer(), left: (width + gap) * 2, top: 0 }])
    .webp({ quality: 80 }).toFile(`${folder}${name}.webp`);
  return `${name}: ${(100 * changed / (width * height)).toFixed(2)}% of pixels differ clearly${d.info.height === w.info.height && d.info.width === w.info.width ? '' : `; sizes ${d.info.width}x${d.info.height} and ${w.info.width}x${w.info.height}`}`;
}
