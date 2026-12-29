import { LAST, STOPS } from './film-times.js';
const DOWNLOADS = 4;
const UNPACKING = 3;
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
        } catch { }
      }
    };
    await Promise.all(Array.from({ length: DOWNLOADS }, next));
  }
  const arrived = i => {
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
    rest() {
      wanted = [];
      for (const [i, bitmap] of ready) if (i !== shown) { bitmap.close(); ready.delete(i); }
    },
    close() { control.abort(); ready.forEach(bitmap => bitmap.close()); ready.clear(); files.length = 0; },
  };
}
