/* Plays the film: one screen that stays in place while the page scrolls past (PRD FR-C01 to FR-C04).

   Native scrolling only: nothing here holds the page. The film follows the scroll position both ways, on one loop that sleeps when
   nothing changes. While scrolling, that loop reads the scroll position, then writes opacity and transform and draws one canvas.
   It measures the layout only in start() and measure(). */
import { $, $$ } from '../../../client/dom.js';
import { cardAt, CHOOSE_AT, CHOOSE_IN, clamp, frameAt, HERO_OUT, range, settle, shareOf, STOPS } from './film-times.js';
import { createFilmPictures } from './film-pictures.js';

const FOLLOW = 70;           /* ms: how closely the words and cards follow the scroll */
const CATCH_UP = 5;          /* the camera closes this share of its distance each second, and never goes slower than SLOWEST */
const SLOWEST = 34;          /* pictures a second */
const UNSEEN = .002;         /* not 0: the browser then paints the cards ahead, while the page rests, and the first one slides in without a pause */
const SEEN = .5;             /* a control works only while it is at least this opaque: one that is less than half opaque counts as not seen, and cannot be clicked (C01.5) */
const LEAVE_ORDER = [3, 4, 5, 6, 2, 1, 0];   /* the opening's parts as they stand in the page. The tagline, last in the page, goes first (C02.5) */

/* Fades a part, and lets the pointer reach it only while it shows. Tab and screen readers reach it always; focus then brings the page to it. */
function fade(part, opacity) { part.style.opacity = opacity; part.style.pointerEvents = opacity < SEEN ? 'none' : ''; }

export function createFilm({ folder = '/assets/gym/film' } = {}) {
  const film = $('.film'), pin = $('.film__pin'), canvas = $('.reel'), g = canvas.getContext('2d', { alpha: false });
  const parts = $$('.hero [data-out]'), front = $('.hero__front'), lede = $('.lede');
  const cards = $$('.film-card'), cardParts = cards.map(card => $$('[data-in]', card));
  const choose = $('.choose'), pieces = $$('.piece > span', choose), links = $('ul', choose), rail = $('.film__rail');
  const tall = matchMedia('(max-aspect-ratio: 9/10)');

  let isLive = false, pictures = null, shape = '', pageHasLoaded = document.readyState === 'complete';
  let start = 0, length = 1, width = 0, height = 0, headerEnd = 0, sizes = [];
  let position = 0, camera = 0, speed = 0, direction = 1, wordsGone = 0, drawn = '', frame = 0, last = 0, isDirty = true;
  const written = new Map();
  /* Runs `write` only when the value has changed */
  const on = (key, value, write) => { if (written.get(key) !== value) { written.set(key, value); write(value); } };

  /* ---- Drawing ---- */
  /* Fills a part of the canvas with the picture, cut to its shape. `down` moves the pack clear of the Header. */
  function draw(bitmap, x, w, h, zoom, down) {
    const scale = Math.max(w / bitmap.width, h / bitmap.height) * zoom, sw = w / scale, sh = h / scale;
    g.drawImage(bitmap, clamp((bitmap.width - sw) / 2, 0, bitmap.width - sw), clamp((bitmap.height - sh) / 2 - down / scale, 0, bitmap.height - sh), sw, sh, x, 0, w, h);
  }

  function paint(share, passed) {
    let active = -1, amount = 0;
    cards.forEach((card, i) => {
      const isIn = cardAt(share, i);
      if (isIn > amount) { amount = isIn; active = i; }
      on(`card${i}`, isIn, () => {
        const away = (1 - isIn) * 101;
        card.style.transform = tall.matches ? `translate3d(0,${away}%,0)` : `translate3d(${STOPS[i].side === 'left' ? -away : away}%,0,0)`;
        cardParts[i].forEach((part, k) => { const t = clamp((isIn - .3 - k * .07) / .4); fade(part, Math.max(UNSEEN, t)); part.style.transform = t < 1 ? `translate3d(0,${(1 - t) * 16}px,0)` : ''; });
      });
    });

    const step = .4 / (parts.length - 1);
    on('words', wordsGone, () => {
      parts.forEach((part, i) => { const t = clamp((wordsGone - LEAVE_ORDER[i] * step) / .6); fade(part, 1 - t); part.style.transform = t ? `translate3d(0,${(-t * 28).toFixed(1)}px,0)` : ''; });
      lede.classList.toggle('is-away', wordsGone >= 1);
    });
    on('choose', range(share, CHOOSE_IN), isIn => {
      choose.classList.toggle('is-away', isIn <= 0);
      pieces.forEach((piece, i) => { piece.style.transform = `translate3d(0,${(1 - settle(clamp((isIn - i * .15) / .7))) * 115}%,0)`; });
      fade(links, range(isIn, [.45, .9]));
    });
    const end = STOPS.at(-1).to;
    on('rail', share > HERO_OUT[1] && share < end, isOn => { rail.style.opacity = isOn ? 1 : 0; });
    on('fill', range(share, [HERO_OUT[1], end]).toFixed(3), fill => { rail.style.setProperty('--fill', fill); });

    const picture = clamp(Math.round(camera), 0, STOPS.at(-1).frame);
    const { number = -1, bitmap } = pictures?.at(picture, direction, Math.max(1, Math.round(speed * passed))) ?? {};
    /* The packs stand in front of the heading only on the wide shot. The wide shot itself is also an ordinary picture under the canvas. */
    on('front', picture === 0, isWide => { front.style.visibility = isWide ? '' : 'hidden'; });
    canvas.classList.toggle('is-on', Boolean(bitmap) || (picture > 0 && drawn !== ''));
    if (!bitmap) return false;

    const now = `${number} ${active} ${amount.toFixed(4)} ${active < 0 ? '' : share.toFixed(5)}`;
    if (now === drawn && !isDirty) return false;
    drawn = now; isDirty = false;
    let x = 0, w = width, h = height, down = 0;
    if (active >= 0) {
      const card = sizes[active];
      if (tall.matches) { h = height - Math.max(0, card.height - 26) * amount; down = headerEnd / 2 * amount; }
      else { w = width - card.width * amount; if (STOPS[active].side === 'left') x = card.width * amount; }
    }
    const { from, to } = STOPS[Math.max(0, active)], held = clamp((share - from + .008) / (to - from + .006));
    /* On the fast way back, the last picture lingers a little, like a shutter. Not when drawing is slow: then it would look double. */
    const trail = active < 0 && passed < .026 ? clamp((speed / 24 - 2.4) * .07, 0, .5) : 0;
    g.globalAlpha = 1 - trail;
    draw(bitmap, x, w, h, 1 + (.02 + .05 * held) * amount, down);
    g.globalAlpha = 1;
    isDirty = trail > .01;
    return isDirty;
  }

  /* ---- The loop ---- */
  const shareNow = () => clamp((position - start) / length);
  function tick(now) {
    const passed = clamp((now - last) / 1000, 0, .05), gap = scrollY - position;
    last = Math.max(last, now);   /* the first frame's time can lie just before wake() */
    position = Math.abs(gap) < .3 || Math.abs(gap) > innerHeight * 1.5 ? scrollY : position + gap * (1 - Math.exp(-passed * 1000 / FOLLOW));
    const share = shareNow(), goal = frameAt(share);

    /* The wide shot belongs to the opening words. They are gone before the camera moves in, and come back only when it is out again. */
    const byScroll = range(share, HERO_OUT), goalNow = () => (goal > 0 || camera > 0 ? 1 : byScroll), wordsGoal = goalNow();
    wordsGone = wordsGoal > wordsGone ? Math.max(byScroll, Math.min(wordsGoal, wordsGone + passed * 5)) : Math.max(wordsGoal, wordsGone - passed * 5);
    const target = wordsGone >= 1 ? goal : 0, distance = target - camera, step = Math.max(SLOWEST, Math.abs(distance) * CATCH_UP) * passed;
    if (distance) direction = Math.sign(distance);
    camera = Math.abs(distance) <= step ? target : camera + direction * step;
    speed = Math.min(Math.abs(distance), step) / Math.max(passed, .001);

    const lingers = paint(share, passed), isResting = position === scrollY && camera === goal && wordsGone === goalNow() && !lingers;
    const isGone = scrollY > start + film.offsetHeight;
    if (isGone) { pictures?.rest(); camera = goal; wordsGone = 1; }   /* below the film: ready for the way back */
    frame = isResting || isGone ? 0 : requestAnimationFrame(tick);
  }
  function wake() { if (!frame && isLive) { last = performance.now(); frame = requestAnimationFrame(tick); } }
  /* Goes straight to what belongs to the scroll position, without playing the way there: at the start, and after the window changes */
  function cut() {
    position = scrollY;
    const share = shareNow();
    camera = frameAt(share); speed = 0; wordsGone = camera > 0 ? 1 : range(share, HERO_OUT);
    written.clear(); isDirty = true;
    paint(share, .016);
    wake();
  }

  /* ---- Pictures ---- */
  function loadPictures() {
    const now = tall.matches ? 'm' : 'd';
    if (!isLive || !pageHasLoaded || shape === now) return;
    pictures?.close();   /* the other shape's set is let go (C04.3) */
    shape = now; drawn = '';
    pictures = createFilmPictures({ folder, shape, ahead: tall.matches ? 7 : 12, behind: 2, onPicture: () => { isDirty = true; wake(); } });
    if (!tall.matches) cards.forEach(card => { const image = $('img', card); image.loading = 'eager'; image.decode().catch(() => {}); });
    pictures.download();
    isDirty = true; wake();
  }
  if (!pageHasLoaded) addEventListener('load', () => { pageHasLoaded = true; loadPictures(); }, { once: true });

  /* ---- Measuring: at the start, and when the window or the words change size. Never while scrolling ---- */
  function measure() {
    const scale = Math.min(2, devicePixelRatio || 1);
    start = film.getBoundingClientRect().top + scrollY;
    length = Math.max(1, film.offsetHeight - pin.offsetHeight);
    width = pin.offsetWidth; height = pin.offsetHeight;
    headerEnd = parseFloat(getComputedStyle($('.site-header')).top) + $('.site-header__bar').offsetHeight;
    sizes = cards.map(card => ({ width: card.offsetWidth, height: card.offsetHeight }));
    drawn = '';
    canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.imageSmoothingQuality = 'medium';
  }

  const yOf = share => start + share * length;
  /* Keyboard: a control that takes focus brings the page to the moment that shows it (C01.5) */
  film.addEventListener('focusin', ({ target }) => {
    if (!isLive || !target.matches(':focus-visible')) return;
    const share = clamp((scrollY - start) / length), i = cards.findIndex(card => card.contains(target));
    const to = i >= 0 ? (cardAt(share, i) < 1 ? shareOf(i + 1) : null) : choose.contains(target) ? (share < CHOOSE_IN[1] ? CHOOSE_AT : null) : lede.contains(target) && share > HERO_OUT[0] ? 0 : null;
    if (to !== null) scrollTo({ top: yOf(to), behavior: 'instant' });
  });
  addEventListener('scroll', wake, { passive: true });

  return {
    get share() { return clamp((scrollY - start) / length); },
    get end() { return start + length; },
    yOf,
    /* Called after the layout has been chosen: is-film is on or off by now */
    set(live) {
      isLive = live && Boolean(g);
      if (isLive) { measure(); loadPictures(); return; }
      cancelAnimationFrame(frame); frame = 0; drawn = '';
      pictures?.close(); pictures = null; shape = '';
      canvas.classList.remove('is-on');
      [...cards, ...cardParts.flat(), ...parts, ...pieces, front, lede, choose, links, rail].forEach(e => { e.style.cssText = ''; e.classList.remove('is-away'); });
    },
    cut: () => { if (isLive) cut(); },
  };
}
