/* S3 Hero */
import { $, $$ } from '../../../client/dom.js';
import { calm } from '../../../client/motion.js';
import { keepInside } from './fit.js';

/* Once: the packs drop into the words, and each word gives a little as they land. 400 ms in all.
   The finished picture is already on the page. With reduced motion, nothing moves. */
function dropPacks() {
  if (calm.matches) return;
  const words = $$('.hero__line-2 b');
  const animate = (element, frames, delay, duration) => element.animate(frames, { delay, duration, fill: 'backwards' });
  const packs = $$('.hero__pack').map(pack => ({ pack, box: pack.getBoundingClientRect() })).filter(({ box }) => box.width).sort((a, b) => a.box.left - b.box.left);

  packs.forEach(({ pack }, i) => {
    animate(pack, [
      { opacity: 0, transform: `translateY(-44%) rotate(${i % 2 ? 4 : -4}deg)`, easing: 'cubic-bezier(.4, .1, .75, 1)' },
      { opacity: 1, offset: 0.45 },
      { opacity: 1, transform: 'translateY(3%)', offset: 0.74, easing: 'ease-out' },
      { transform: 'none' },
    ], i * 35, 260);
    animate(words[pack.closest('.hero__slot--bag') ? 1 : 0], [{ transform: 'none' }, { transform: 'translateY(.028em)', offset: 0.35 }, { transform: 'none' }], i * 35 + 160, 100);
  });
}

export function startHero() {
  keepInside($('.hero'), $$('.hero__line-1, .hero__line-2'));
  dropPacks();
}
