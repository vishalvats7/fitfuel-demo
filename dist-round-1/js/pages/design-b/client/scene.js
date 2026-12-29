/* The scroll scene (PRD FR-B01 to FR-B03). The page opens inside the moonrise printed on a Blue Hour can. Scrolling pulls the view
   back: moonrise, can, the whole range under the same moon.

   Native scrolling only: nothing here moves or holds the page. The scene follows the scroll position in both directions, on one
   loop that sleeps when nothing changes. While scrolling, that loop reads the scroll position, then writes opacity and transform
   on three elements and draws one canvas. It never measures the layout. */
import { $, $$ } from '../../../client/dom.js';
import { calm } from '../../../client/motion.js';
import { createDrawing, LINEUP, range, settle } from './scene-drawing.js';
import { createImage } from './scene-images.js';

/* When the words come and go, as shares of the scroll. TAGLINE: the opening, with the tagline, must be gone before REVEAL in
   scene-drawing.js starts to show the can's print (B02.5). */
const TAGLINE_GONE = [.03, .12], MOMENT_IN = [.38, .46], MOMENT_OUT = [.58, .65], LINEUP_IN = [.82, .92];
const OVERLAP = 36;            /* the products sheet starts this much higher than the scene ends (--round-large) */
const FOLLOW = 70;             /* ms: how closely the scene follows the scroll. It is at rest within a second of the last movement */
const TOO_SHORT = 540;
const REHEARSAL = [.13, .17, .22, .25, .28, .31, .36, .5, .64, .7, .76, .82, .88, 1];

export function startScene() {
  const scene = $('.scene'), pin = $('.scene__pin'), [view, endView] = $$('.scene__view');
  const opening = $('.opening'), moment = $('.moment'), lineup = $('.lineup'), parts = [opening, moment, lineup].filter(Boolean);
  const bar = $('.site-header__bar'), menuButton = $('.menu-button');
  /* where the page goes when the keyboard reaches a control in a part, and where that part is already in full view */
  const holds = new Map([[opening, { at: 0, from: 0, to: .03 }], [moment, { at: .52, from: .46, to: .58 }], [lineup, { at: 1, from: .92, to: 1.01 }]]);
  const can = createImage(), packs = Object.fromEntries([...LINEUP.wide, ...LINEUP.tall].map(([id]) => [id, createImage()]));
  const main = createDrawing(view, { can, packs }), end = createDrawing(endView, { can, packs });
  let isLive = false, start = 0, length = 1, position = 0, drawn = -1, frame = 0, last = 0, needs = null, stage = null;

  /* ---- Drawing ---- */
  function show(part, opacity, shift) {
    part.style.opacity = opacity.toFixed(3);
    part.style.transform = `translateY(${Math.round(shift)}px)`;
    part.classList.toggle('is-away', opacity < .5);
  }
  const progress = () => Math.min(1, Math.max(0, (position - start) / length));

  function paint(isForced) {
    const p = progress();
    if (!isForced && p === drawn) return false;
    drawn = p;
    const gone = range(p, TAGLINE_GONE), arrive = settle(range(p, MOMENT_IN)), leave = range(p, MOMENT_OUT), all = settle(range(p, LINEUP_IN));
    show(opening, 1 - gone, gone * -40);
    if (moment) show(moment, arrive * (1 - leave), (1 - arrive) * 28 - leave * 28);
    show(lineup, all, (1 - all) * 24);
    return main.draw(p);
  }

  let isArriving = false;   /* a picture is fading in */
  let isOpening = true;     /* the browser may still be putting a returning visitor back in place */
  function tick(now) {
    const target = scrollY, passed = Math.min(50, now - last), gap = Math.abs(target - position);
    last = now;
    position = gap < .3 || gap > innerHeight * 1.5 || isOpening ? target : position + (target - position) * (1 - Math.exp(-passed / FOLLOW));   /* a jump, such as a link or a reload, is not played */
    isArriving = paint(isArriving);
    frame = position === target && !isArriving ? 0 : requestAnimationFrame(tick);
  }
  function wake() { if (!frame && isLive) { last = performance.now(); frame = requestAnimationFrame(tick); } }

  /* ---- Measuring: at the start, and when the window or the words change size. Never while scrolling ---- */
  const box = (element, from) => { const r = element.getBoundingClientRect(); return { top: r.top - from.top, bottom: r.bottom - from.top, left: r.left - from.left, right: r.right - from.left }; };
  function measure() {
    parts.forEach(part => { part.style.opacity = part.style.transform = ''; part.classList.remove('is-away'); });
    scene.classList.toggle('is-live', !calm.matches && innerHeight >= TOO_SHORT);
    if (pin.scrollHeight > pin.clientHeight + 1) scene.classList.remove('is-live');   /* large text: a part does not fit in one screen */
    isLive = scene.classList.contains('is-live');

    const first = view.getBoundingClientRect(), second = isLive ? first : endView.getBoundingClientRect(), underBar = bar.getBoundingClientRect().bottom;
    const words = {
      opening: { heading: { ...box($('h1', opening), first), right: Math.max(...$$('h1 span', opening).map(line => box(line, first).right)) }, sentence: box($('.opening__sentence', opening), first), button: box($('.btn', opening), first), tagline: box($('.opening__tagline', opening), first) },
      moment: isLive && moment && !moment.hidden ? box($('.moment__words', moment), first) : null,
    };
    const group = { heading: box($('h2', lineup), second), links: box($('.lineup__links', lineup), second) };
    const size = r => ({ width: r.width, height: r.height, underBar });
    if (isLive) {
      start = scene.getBoundingClientRect().top + scrollY;   /* from the scene, because everything in the pin, such as the canvas, stays at the top of the screen while the page scrolls */
      length = Math.max(1, scene.offsetHeight - pin.offsetHeight - OVERLAP);
      stage = { ...size(first), words: { ...words, ...group } };
      needs = main.resize(stage);
      position = scrollY;
      paint(true);
    } else {
      cancelAnimationFrame(frame); frame = 0;
      main.resize({ ...size(first), words: { opening: words.opening } });
      needs = end.resize({ ...size(second), words: group });
      main.draw(0); end.draw(1, Infinity);
    }
    scene.classList.add('is-drawn');
  }
  const refresh = () => { if (isLive) { isArriving = true; wake(); } else end.draw(1, Infinity); };

  /* ---- Pictures ---- */
  let isLoading = false;
  async function loadPictures() {
    if (isLoading) return;
    isLoading = true;
    await can.load(scene.dataset.can, needs.can * 400);
    refresh();
    await Promise.all(LINEUP[needs.layout].map(async ([id, , height]) => {
      const card = $(`.product-card[data-product="${id}"] .product-card__packshot`);
      if (!card) return;
      const shape = card.getAttribute('width') / card.getAttribute('height');
      await packs[id].load(card.srcset || `${card.src} 1w`, height * needs.packs * Math.min(1, shape));   /* a bar lies in its picture and stands in the scene */
      refresh();
    }));
    rehearse();
  }

  /* The first time a picture or a shape is drawn, the graphics chip has to receive or prepare it, which can hold up a frame. So the
     scene is drawn at a few moments ahead of time, one per frame, on a canvas that never shows. */
  function rehearse() {
    if (!isLive || !('OffscreenCanvas' in window)) return;
    const hidden = new OffscreenCanvas(1, 1), backstage = createDrawing(hidden, { can, packs }), moments = [...REHEARSAL];
    backstage.resize(stage);
    if (!frame) Object.assign(opening.style, { opacity: Math.min(opening.style.opacity, .999), transform: 'translateY(.25px)' });   /* the same for the fading words: a change too small to see */
    const next = () => {
      if (!frame) { backstage.draw(moments.shift(), Infinity); hidden.transferToImageBitmap().close(); }   /* waits while the page scrolls */
      if (moments.length) requestAnimationFrame(next); else if (!frame && isLive) paint(true);   /* by now the still screens may have replaced the scene */
    };
    next();
  }

  /* ---- Keyboard: a control that takes focus brings the page to the moment that shows it (B01.5) ---- */
  pin.addEventListener('focusin', event => {
    const part = parts.find(p => p.contains(event.target));
    if (!isLive || !part || !event.target.matches(':focus-visible')) return;
    const { at, from, to } = holds.get(part), p = (scrollY - start) / length;
    if (p < from || p > to) scrollTo({ top: start + length * at, behavior: 'instant' });
  });

  /* The Header's bar is watched too: when large text makes it taller, the words stand lower without changing size, and may no longer fit. */
  const watched = [bar, pin, ...$$('h1, h2, .opening__foot, .moment__words, .lineup__links', pin)], places = () => watched.map(e => `${e.offsetWidth} ${e.offsetHeight} ${e.offsetTop}`).join();
  let measured = '';
  const update = () => { measure(); measured = places(); };
  /* The page grows here for the first time. After a reload, the browser has put the visitor back at the right distance from the top,
     so it must not move the page along with the growth. Only a new visit to an address with a section, such as #benefits, wants that:
     there the browser went to the section before the growth. */
  const { style } = document.documentElement, isNewVisit = performance.getEntriesByType('navigation')[0]?.type === 'navigate';
  if (!location.hash || !isNewVisit) style.overflowAnchor = 'none';
  setTimeout(() => { style.overflowAnchor = ''; isOpening = false; }, 500);
  update();
  /* The open menu can make the bar taller for a while. That must not turn the scene into still screens and back, which moves the page. */
  const observer = new ResizeObserver(() => { if (menuButton.ariaExpanded !== 'true' && places() !== measured) update(); });
  watched.forEach(element => observer.observe(element));
  new MutationObserver(() => observer.observe(pin)).observe(menuButton, { attributeFilter: ['aria-expanded'] });   /* looks again when the menu closes */
  calm.addEventListener('change', update);
  addEventListener('scroll', () => { wake(); loadPictures(); }, { passive: true });
  if (document.readyState === 'complete') loadPictures(); else addEventListener('load', loadPictures, { once: true });
}
