/* The largest words fill the window, so wider letter spacing would push them off its edge (WCAG 1.4.12). When a section's words do
   not fit, --fit makes them just small enough. They may reach half way into the right margin, as "gym" already does on tall phones.
   Each `line` must grow with its words (min-width or width in the styles), because that growth is what is watched. */
export function keepInside(section, lines) {
  const texts = lines.flatMap(line => [line, ...line.querySelectorAll('*')]).flatMap(e => [...e.childNodes]).filter(node => node.nodeType === 3 && node.data.trim());
  const range = document.createRange();
  let fit = 1;
  function update() {
    const gutter = parseFloat(getComputedStyle(section).paddingLeft), left = section.getBoundingClientRect().left + gutter;
    const widths = texts.map(text => { range.selectNodeContents(text); return range.getBoundingClientRect().right - left; });
    const next = Math.min(1, Math.floor((section.clientWidth - gutter * 1.5) / Math.max(...widths) * fit * 1000) / 1000);
    if (next === fit) return;
    fit = next;
    section.style.setProperty('--fit', fit);
  }
  update();
  const observer = new ResizeObserver(() => requestAnimationFrame(update));
  lines.forEach(line => observer.observe(line));
}
