/* The film's clock: which picture belongs to which scroll position, and when the words come and go. No page code, so that the
   build and the tests can use it too. Values: the designer's BUILD-NOTES.md.

   289 pictures. 0 is the whole gym; the camera then rests at each best seller, and at the end the film rewinds to 0.
   The pictures are made in advance: a new pack, product name or best seller needs new ones (PRD C03.5). */
export const LAST = 288;
export const STOPS = [
  { id: 'slow-ember-chickpeas', frame: 72, side: 'left', from: .135, to: .255 },
  { id: 'jar-raid-peanut-butter-bites', frame: 144, side: 'right', from: .34, to: .46 },
  { id: 'front-row-protein-bar', frame: 216, side: 'left', from: .545, to: .665 },
  { id: 'blue-hour-energy-drink', frame: 288, side: 'right', from: .75, to: .87 },
];
export const HERO_OUT = [.004, .036], CHOOSE_IN = [.935, .97], CHOOSE_AT = .985;

export const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
export const range = (v, [from, to]) => clamp((v - from) / (to - from));
export const settle = t => 1 - (1 - t) ** 3;

/* A smooth curve through [share, frame] pairs that never overshoots (Fritsch-Carlson), so the camera is still at every stop and
   never runs backwards while the page moves forwards. */
function curve(points) {
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]), end = xs.length - 1;
  const slope = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]));
  const tangent = xs.map((_, i) => (i === 0 || i === end || slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2));
  slope.forEach((s, i) => {
    if (s === 0) { tangent[i] = tangent[i + 1] = 0; return; }
    const a = tangent[i] / s, b = tangent[i + 1] / s, size = Math.hypot(a, b);
    if (size > 3) { tangent[i] = 3 * a * s / size; tangent[i + 1] = 3 * b * s / size; }
  });
  return value => {
    const x = clamp(value, xs[0], xs[end]);
    let i = 0;
    while (i < end - 1 && x > xs[i + 1]) i += 1;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * tangent[i] + (3 * t2 - 2 * t3) * ys[i + 1] + (t3 - t2) * h * tangent[i + 1];
  };
}
/* The picture, 0 to 288, for a share of the film, 0 to 1 */
const along = curve([[0, 0], [HERO_OUT[1] - .001, 0], ...STOPS.flatMap(s => [[s.from, s.frame], [s.to, s.frame]]), [.945, 0], [1, 0]]);
export const frameAt = share => clamp(along(share), 0, LAST);

/* How far card i is in, 0 to 1 */
export function cardAt(share, i) {
  const { from, to } = STOPS[i], a = from - .008, b = from + .022, c = to - .026, d = to - .002;
  if (share <= a || share >= d) return 0;
  return share < b ? settle(range(share, [a, b])) : share <= c ? 1 : 1 - range(share, [c, d]) ** 3;
}
/* Where the page goes to show a part: 0 the Hero, 1 to 4 the best sellers, 5 Categories; and which part shows at a share */
export const shareOf = part => (part === 0 ? 0 : part === 5 ? CHOOSE_AT : STOPS[part - 1].from + .034);
export const partAt = share => (share < STOPS[0].from / 2 ? 0 : share > .905 ? 5 : 1 + STOPS.findIndex(s => share < s.to + .04));
