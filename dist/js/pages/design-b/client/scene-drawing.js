/* Draws the scene for one point of the scroll, from 0 to 1, on one canvas. The page's own layout is never touched here.

   Everything is measured in the units of the Blue Hour can's artwork, where the can is 388 wide: the moonrise that opens the page
   is the picture printed on that can, so both use the same numbers. A view { s, x, y } says how large a unit is and where the
   point below the printed moon, on its horizon, stands on the screen. */
const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
export const range = (v, [from, to]) => clamp((v - from) / (to - from));
const mix = (a, b, t) => a + (b - a) * t;
export const settle = t => 1 - (1 - t) ** 3;        /* arrives and settles */
const smooth = t => t * t * (3 - 2 * t);            /* eases at both ends */

/* What happens when, as shares of the scroll. The words' own times are in scene.js. */
const PULL = [.03, .42];        /* from the moonrise back to the can */
const BEND = [.08, .19];        /* the flat landscape bends into the curve of the can */
const SURROUND = [.10, .20];    /* everything beside the can falls away into the night */
const REVEAL = [.16, .30];      /* the drawn label gives way to the picture of the real can. Its print shows from here on: scene.js, TAGLINE */
const BACK = [.58, .88];        /* from the can back to the whole range */
const PACKS = [.62, .92];
const MOON = [.64, .92];

/* the can and its label */
const RADIUS = 194, TOP = 86, END = 1114.5, FLOOR = 1124, CAN = { x: -200, y: 56, width: 400, height: 1096 };
const ART = 111, HORIZON = ART + 382.4, WAVES = [[HORIZON, '#B95BE0'], [ART + 416.7, '#8E33BE'], [ART + 451.1, '#74259F'], [ART + 485.4, '#5E1A86']];
const MOON_AT = .21, MOON_SIZE = .63, MOON_Y = ART + 397.1, FLAT = 19.5, MOON_RADIUS = RADIUS * .9 * MOON_SIZE;
const FOCUS_X = 40, FOCUS_Y = HORIZON + FLAT;
const GLINTS = [[391, .40], [402, .27], [411, .33], [425, .20], [440, .12]];
const GLINT = { width: .40 * RADIUS / MOON_RADIUS, depth: 60 / MOON_RADIUS };   /* the light on the water, as shares of the moon's radius */
const curve = y => mix(.115, .085, clamp((y - TOP) / (END - TOP))) * RADIUS;
/* half of the can's outline below the lid: share of the radius, height */
const OUTLINE = [[.80, 112], [.83, 122], [.92, 146], [.985, 164], [1, 172], [1, 1050], [.985, 1060], [.80, 1098]];

const VIOLET = '#5E1A86', YELLOW = '#FFE14A', NIGHT = ['#14071F', '#2B104A'], WATER = [['#8E33BE', 0], ['#74259F', 1], [VIOLET, 2.2], ['#451263', 3.6]];
const FULL = Math.PI * 2;

/* The line-up around Blue Hour: product, place, height, row (0 stands behind the can), and whether it is a bar that stands up.
   Chosen so that no pack hides the name on another one (B03.3). */
export const LINEUP = {
  wide: [['sunday-drive-protein-bars', -1300, 830, 0], ['night-market-edamame', -935, 1000, 0], ['slow-ember-chickpeas', -480, 900, 0], ['bakery-window-protein-bar', 1370, 830, 0, true], ['cold-front-energy-drink', 1080, 850, 0], ['front-row-protein-bar', 800, 900, 0, true], ['second-sunset-energy-drink', 440, 1110, 0], ['tent-flap-trail-mix', -1810, 450, 1], ['jar-raid-peanut-butter-bites', -1090, 300, 1], ['screen-door-energy-drink', 1750, 440, 1]],
  tall: [['night-market-edamame', -650, 940, 0], ['front-row-protein-bar', 700, 880, 0, true], ['slow-ember-chickpeas', -400, 820, 0], ['second-sunset-energy-drink', 400, 1090, 0], ['jar-raid-peanut-butter-bites', -470, 270, 1], ['tent-flap-trail-mix', 570, 350, 1]],
};

/* The moon that opens the page, as large as it can be without touching the words. `words` are their boxes. */
function openingView({ W, H, tall, words }) {
  const x = W * (tall ? .5 : .71);
  let r, y;
  if (tall) {   /* between the heading and the sentence */
    const low = H < 720, top = words.heading.bottom + 14, bottom = words.sentence.top - 14;
    r = Math.min(.43 * W, (low ? .19 : .25) * H, (bottom - top) / (1 + GLINT.depth));
    y = clamp(H * (low ? .51 : .575), top + r, Math.max(top + r, bottom - r * GLINT.depth));
  } else {      /* beside the words */
    y = .745 * H; r = Math.min(.40 * H, .29 * W);
    const touches = b => {
      const left = x - b.right - 14;
      if (left <= 0) return true;
      const above = y - b.bottom, inMoon = b.top < y && Math.hypot(left, Math.max(0, above)) < r, inGlints = b.bottom > y && b.top < y + r * GLINT.depth && left < r * GLINT.width;
      return inMoon || inGlints;
    };
    while (r > 24 && Object.values(words).some(touches)) r *= .96;
  }
  return { s: r / MOON_RADIUS, x, y };
}

export function createDrawing(canvas, { can, packs }) {
  const g = canvas.getContext('2d', { alpha: false });
  let W, H, density, tall, views, room, night, shore = 0;

  /* The only place that measures. `words` holds the boxes of the texts, measured by scene.js. */
  function resize({ width, height, words, underBar }) {
    W = width; H = height; tall = W < 760 && H > W;
    density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * density); canvas.height = Math.round(H * density);
    night = g.createLinearGradient(0, 0, 0, H); NIGHT.forEach((color, i) => night.addColorStop(i, color));

    const { opening, moment, heading, links } = words, opens = opening ? openingView({ W, H, tall, words: opening }) : { s: 1, x: 0, y: 0 };
    let holds = opens, ends = opens;
    if (moment) {
      const top = underBar + 24, s = tall ? Math.min(.47 * H / 1046, (moment.top - 30 - top) / 1064) : Math.min(.72 * H / 1046, (.17 * W - 28) / RADIUS);
      holds = { s, x: W * (tall ? .5 : .33) + FOCUS_X * s, y: (tall ? top : (H + 72) / 2 - 532 * s) + (FOCUS_Y - 60) * s };
    }
    if (heading) {
      /* The packs fit between the heading and the buttons. The floor never stands below `lowest`, so the tallest pack (1110, on a floor 34
         further back) must also fit above that: a heading with wide letter spacing reaches further down. */
      const lowest = H * (tall ? .705 : .79), s = Math.max(.02, Math.min((tall ? .335 : .40) * H / 1046, tall ? 9 : W / 3500, (links.top - heading.bottom - 26) / 1220, (lowest - heading.bottom - 12) / 1144)), floor = Math.min(lowest, links.top - 74 * s - 14);
      ends = { s, x: W * .5 + FOCUS_X * s, y: floor - (FLOOR - FOCUS_Y) * s };
      room = (floor - 74 * s - heading.bottom - 14) / (tall ? 2.02 : 1.62);
      if (!moment) holds = ends;
    }
    views = [opens, holds, ends];
    /* the picture sizes that this window needs, in the can's artwork units per screen pixel */
    return { can: Math.max(holds.s * 1.3, ends.s) * density, packs: ends.s * density, layout: tall ? 'tall' : 'wide' };
  }

  function viewAt(p) {
    const back = smooth(range(p, BACK)), [from, to] = back > 0 ? [views[1], views[2]] : [views[0], views[1]], t = back > 0 ? back : smooth(range(p, PULL));
    return { s: Math.exp(mix(Math.log(from.s), Math.log(to.s), t)), x: mix(from.x, to.x, t), y: mix(from.y, to.y, t) };
  }

  const shadow = (x, y, rx, ry, color) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, FULL); g.fill(); };
  /* Clips end on whole pixels: the graphics chip can then simply stop there, and needs no extra step that is slow to prepare */
  const snap = v => Math.ceil(v * density) / density;
  /* Runs `draw` upside down and faint, only on the water below `floor` */
  function mirrored(x, floor, turn, shown, draw) {
    if (shore <= floor) return;
    g.save(); g.beginPath(); g.rect(0, snap(floor), W, snap(shore) - snap(floor)); g.clip(); g.globalAlpha = .16 * shown; g.translate(x, turn); g.scale(1, -1); draw(); g.restore();
  }

  /* A pack that stands on (x, floor), with a soft shadow and a short reflection */
  function pack({ bitmap }, { x, floor, height, isBar, s, shown }) {
    const width = isBar ? height * bitmap.height / bitmap.width : height * bitmap.width / bitmap.height;
    const put = () => { if (isBar) { g.rotate(Math.PI / 2); g.drawImage(bitmap, 0, -width / 2, height, width); } else g.drawImage(bitmap, -width / 2, 0, width, height); };
    g.globalAlpha = shown;
    shadow(x, floor, width * .52, height * .022 + 6 * s, 'rgb(10 2 20 / .42)');
    mirrored(x, floor, floor + height * .99, shown, put);
    g.save(); g.translate(x, floor - height); put(); g.restore();
    g.globalAlpha = 1;
  }

  /* The moonrise as plain shapes. `bend` takes it from a flat landscape to the curve of the can, where it matches the print exactly.
     `onCan` and `beside` say how solid it is on the can and around it: the surroundings fall away first. */
  function label({ s, x, y }, bend, onCan, beside) {
    const X = v => x + (v - FOCUS_X) * s, Y = v => y + (v - FOCUS_Y) * s, across = angle => RADIUS * Math.sin(angle), moonX = across(MOON_AT), STEPS = 48;
    function waveLine(top, backwards = false) {
      for (let n = 0; n <= STEPS; n += 1) {
        const angle = ((backwards ? STEPS - n : n) / STEPS - .5) * Math.PI, at = Y(mix(top + FLAT, top + curve(top) * Math.cos(angle), bend));
        if (n === 0) g.lineTo(backwards ? W + 5 : -5, at);
        g.lineTo(X(across(angle)), at);
        if (n === STEPS) g.lineTo(backwards ? -5 : W + 5, at);
      }
    }
    const sky = () => { g.beginPath(); g.moveTo(-5, -5); waveLine(HORIZON); g.lineTo(W + 5, -5); g.closePath(); };
    const landscape = () => {
      g.fillStyle = VIOLET; g.fillRect(-5, -5, W + 10, H + 10);
      WAVES.forEach(([top, color], n) => {
        g.fillStyle = color; g.beginPath(); g.moveTo(-5, Y(top)); waveLine(top);
        if (WAVES[n + 1]) waveLine(WAVES[n + 1][0], true); else { const low = Math.max(H, Y(top)) + 5; g.lineTo(W + 5, low); g.lineTo(-5, low); }
        g.fill();
      });
    };
    const canShape = () => { g.beginPath(); OUTLINE.forEach(([k, v], n) => g[n ? 'lineTo' : 'moveTo'](X(-RADIUS * k), Y(v))); OUTLINE.toReversed().forEach(([k, v]) => g.lineTo(X(RADIUS * k), Y(v))); g.closePath(); };

    if (beside > 0) { g.save(); if (beside < onCan) { canShape(); g.rect(-9, -9, W + 18, H + 18); g.clip('evenodd'); } g.globalAlpha = beside; landscape(); g.restore(); }
    g.save();
    g.globalAlpha = onCan;
    if (beside < onCan) { canShape(); g.clip(); landscape(); }
    sky(); g.clip(); g.fillStyle = YELLOW; g.beginPath();
    for (let i = 0; i <= 72; i += 1) {
      const turn = i / 72 * FULL, angle = MOON_AT + MOON_SIZE * Math.cos(turn), top = MOON_Y + MOON_SIZE * RADIUS * Math.sin(turn);
      g[i ? 'lineTo' : 'moveTo'](X(mix(moonX + MOON_RADIUS * Math.cos(turn), across(angle), bend)), Y(mix(MOON_Y - 122.2 + FLAT + MOON_RADIUS * (1 + Math.sin(turn)), top + curve(top) * Math.cos(angle), bend)));
    }
    g.fill(); g.restore();
    if (bend < .98) {   /* light on the water, only while the picture is a landscape */
      g.save(); g.globalAlpha = beside * (1 - bend); g.fillStyle = YELLOW;
      for (const [at, share] of GLINTS) { const half = RADIUS * share * s, thick = 1.7 * s; g.beginPath(); g.roundRect(X(moonX) - half, Y(ART + at + FLAT) - thick, half * 2, thick * 2, thick); g.fill(); }
      g.restore();
    }
  }

  function nightScene(p, { s, x, y }, now) {
    const X = v => x + (v - FOCUS_X) * s, Y = v => y + (v - FOCUS_Y) * s, back = smooth(range(p, BACK)), rise = smooth(range(p, MOON));
    g.fillStyle = night; g.fillRect(0, 0, W, H);

    /* before moonrise the moon is a dark disc behind the can. Then the lit moon comes up out of the water */
    const horizon = Y(FLOOR - 74 * mix(.45, 1, back)), near = tall ? .47 * W : .40 * H, far = Math.max(0, Math.min(room, tall ? Math.min(.43 * W, .24 * H) : Math.min(.345 * H, .3 * W)));
    const r = mix(near, far, back), moonY = mix(Y(620), horizon - far * (tall ? 1.02 : .62), back);
    g.save(); g.beginPath(); g.rect(0, 0, W, snap(horizon)); g.clip();
    const disc = (at, color) => { g.fillStyle = color; g.beginPath(); g.arc(X(0), at, r, 0, FULL); g.fill(); };
    disc(moonY, '#371661');
    if (rise > 0) disc(mix(horizon + r + 4, moonY, rise), YELLOW);
    g.restore();

    const step = mix(.03, .048, back) * H;
    for (const [color, n] of WATER) { g.fillStyle = color; g.fillRect(0, horizon + n * step, W, H); }
    shore = horizon + 3.6 * step;

    const side = row => {
      for (const [id, place, height, at, isBar] of LINEUP[tall ? 'tall' : 'wide']) {
        const far = Math.abs(place) / 2000, come = settle(range(p, [PACKS[0] + far * .09, PACKS[1] - .06 + far * .06])), shown = packs[id].shown(now);
        if (at === row && come > 0 && shown > 0) pack(packs[id], { x: X(place) + Math.sign(place) * (1 - come) * W * .9, floor: Y(FLOOR + (row ? 74 : -34)), height: height * s, isBar, s, shown });
      }
    };
    side(0);
    shadow(X(0), Y(FLOOR - 6), 178 * s, 24 * s, 'rgb(10 2 20 / .45)');
    const shown = can.shown(now);
    if (shown > 0) {
      const { width, height } = CAN;
      mirrored(X(0), Y(FLOOR), Y(FLOOR) * 2 - Y(CAN.y), shown, () => g.drawImage(can.bitmap, -width * s / 2, 0, width * s, height * s));
      g.drawImage(can.bitmap, X(CAN.x), Y(CAN.y), width * s, height * s);
    }
    side(1);
  }

  /* Returns true if a picture is still fading in, so that another frame is needed */
  function draw(p, now = performance.now()) {
    const view = viewAt(p), beside = 1 - smooth(range(p, SURROUND)), canShown = can.shown(now);
    const onCan = Math.max(1 - smooth(range(p, REVEAL)), 1 - canShown);   /* until the can's picture is here, its drawn label stands in */
    g.setTransform(density, 0, 0, density, 0, 0);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (beside < 1) nightScene(p, view, now);
    if (onCan > 0) label(view, smooth(range(p, BEND)), onCan, beside);
    return beside < 1 && [can, ...LINEUP[tall ? 'tall' : 'wide'].map(([id]) => packs[id])].some(image => image.bitmap && image.shown(now) < 1);
  }

  return { resize, draw };
}
