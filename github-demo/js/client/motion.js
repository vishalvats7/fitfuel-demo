export const EASE = 'cubic-bezier(.16, 1, .3, 1)';
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export function play(element, frames, options = {}) {
  element.getAnimations().filter(a => a.id === 'play').forEach(a => a.cancel());
  const animation = calm.matches
    ? element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 })
    : element.animate(frames, { easing: EASE, fill: 'backwards', duration: 360, ...options });
  animation.id = 'play';
}
export function onFirstView(elements, effects) {
  const observer = new IntersectionObserver(entries => entries.filter(e => e.isIntersecting).forEach(({ target }) => {
    observer.unobserve(target);
    effects[target.dataset.enter](target);
  }), { threshold: 0.12 });
  elements.forEach(element => observer.observe(element));
}
