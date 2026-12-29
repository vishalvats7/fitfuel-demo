/* The film's pictures for one shape of window (PRD FR-C04).

   Two steps, so that scrolling stays smooth and memory stays small. All 289 files are fetched once and kept as they are: 15 MB.
   Unpacked, each is 5 MB or more, so only a few around the camera are ever unpacked. The browser does that away from the page's
   own work (createImageBitmap), and each is released as soon as the camera has moved on. */
import { LAST, STOPS } from './film-times.js';

const DOWNLOADS = 4;   /* at once. Browsers allow six: the page's own pictures need the rest */
const UNPACKING = 3;

/* The resting pictures first, then every 32nd, 16th, 8th and so on, so that a fast visitor always has one close by */
export function loadingOrder() {
  const order = new Set([0, ...STOPS.map(s => s.frame)]);
  for (let step = 32; step >= 1; step /= 2) for (let i = 0; i <= LAST; i += step) order.add(i);
  return [...order];
}

export function createFilmPictures({ folder, shape, ahead, behind, onPicture }) {
  const files = [], ready = new Map(), busy = new Set(), control = new AbortController();
  let wanted = [], shown = -1;

  async function download() {
    const order = loadingOrder(), next = async () => {
      for (let i = order.shift(); i !== undefined && !control.signal.aborted; i = order.shift()) {
        try {
          const response = await fetch(`${folder}/${shape}/f${String(i).padStart(3, '0')}.webp`, { signal: control.signal, priority: 'low' });
          if (!response.ok) continue;
          files[i] = await response.blob();
          if (wanted.length) unpack();
        } catch { /* missing: the nearest picture that arrived is shown instead */ }
      }
    };
    await Promise.all(Array.from({ length: DOWNLOADS }, next));
  }

  const arrived = i => {   /* the nearest file that has arrived; frame 0 has no stand-in, because the tagline shows over it (C02.4) */
    if (i === 0) return files[0] ? 0 : -1;
    for (let d = 0; d <= LAST; d += 1) { if (files[i - d]) return i - d; if (files[i + d]) return i + d; }
    return -1;
  };

  function unpack() {
    const targets = [...new Set(wanted.map(arrived))].filter(i => i >= 0);
    for (const i of targets) {
      if (busy.size >= UNPACKING) return;
      if (ready.has(i) || busy.has(i)) continue;
      busy.add(i);
      createImageBitmap(files[i]).then(bitmap => {
        busy.delete(i);
        if (control.signal.aborted || !wanted.length) { bitmap.close(); return; }
        ready.set(i, bitmap);
        onPicture();
        unpack();
      }, () => { busy.delete(i); files[i] = undefined; });
    }
  }

  return {
    download,
    /* Says where the camera is, which way it goes and how many pictures it skips at each step. Returns the best picture to draw now. */
    at(frame, direction, stride) {
      const next = [frame];
      for (let k = 1; k <= ahead; k += 1) next.push(frame + direction * stride * k);
      for (let k = 1; k <= behind; k += 1) next.push(frame - direction * k);
      wanted = next.filter(i => i >= 0 && i <= LAST);
      unpack();
      let best = -1;
      if (frame === 0) best = ready.has(0) ? 0 : -1;
      else for (const i of ready.keys()) if (best < 0 || Math.abs(i - frame) < Math.abs(best - frame)) best = i;
      const keep = new Set(wanted.map(arrived)).add(best);
      if (ready.size > ahead + behind + 1) for (const [i, bitmap] of ready) if (!keep.has(i)) { bitmap.close(); ready.delete(i); }
      shown = best;
      return { number: best, bitmap: ready.get(best) };
    },
    /* Out of sight: only the picture on show stays unpacked */
    rest() {
      wanted = [];
      for (const [i, bitmap] of ready) if (i !== shown) { bitmap.close(); ready.delete(i); }
    },
    close() { control.abort(); ready.forEach(bitmap => bitmap.close()); ready.clear(); files.length = 0; },
  };
}
