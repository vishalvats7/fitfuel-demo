/* All motion plays over finished content: if a script or an animation does not run, everything still shows.
   Times and distances: 03-design/DESIGN.md, Motion. */
export const EASE = 'cubic-bezier(.16, 1, .3, 1)';
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* Plays once. With reduced motion, any movement becomes a 160 ms fade. */
export function play(element, frames, options = {}) {
  element.getAnimations().filter(a => a.id === 'play').forEach(a => a.cancel());
  const animation = calm.matches
    ? element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 })
    : element.animate(frames, { easing: EASE, fill: 'backwards', duration: 360, ...options });
  animation.id = 'play';
}

/* Runs an effect the first time each element comes into view: data-enter="name" picks effects[name]. */
export function onFirstView(elements, effects) {
  const observer = new IntersectionObserver(entries => entries.filter(e => e.isIntersecting).forEach(({ target }) => {
    observer.unobserve(target);
    effects[target.dataset.enter](target);
  }), { threshold: 0.12 });
  elements.forEach(element => observer.observe(element));
}
