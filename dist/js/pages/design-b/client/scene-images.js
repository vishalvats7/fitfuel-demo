/* Pictures for the scroll scene. They are asked for after the first load has finished, or at the first scroll if that comes sooner.
   Each one is unpacked away from the page's own work, in a size close to the one it is drawn at, so nothing has to be
   unpacked or resized while the page scrolls. */

/* From "a.webp 400w, b.webp 600w": the smallest picture that is at least `width` wide, or the largest there is. */
function pick(srcset, width) {
  const sizes = srcset.split(', ').map(part => part.split(' ')).map(([url, w]) => ({ url, width: parseInt(w, 10) }));
  return (sizes.find(size => size.width >= width) ?? sizes.at(-1)).url;
}

const FADE = 250;   /* a picture that arrives late fades in over this many milliseconds */

export function createImage() {
  const image = { bitmap: null, arrived: 0 };
  return Object.assign(image, {
    /* how much of the picture to show now, from 0 to 1 */
    shown: now => (image.bitmap ? Math.min(1, (now - image.arrived) / FADE) : 0),
    async load(srcset, width) {
      try {
        const response = await fetch(pick(srcset, width));
        if (!response.ok) return;
        image.bitmap = await createImageBitmap(await response.blob());
        image.arrived = performance.now();
      } catch { /* it failed: the scene is drawn without it */ }
    },
  });
}
