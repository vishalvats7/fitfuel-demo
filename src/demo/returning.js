/* A reload and the back button put the visitor back where they were, and a link to a section jumps there. For that, every part of the
   page needs its real size first (demo.css). This file is tiny and holds nothing up: it comes before the styles do. */
const sizeAll = () => document.documentElement.classList.add('has-started');
if (location.hash || performance.getEntriesByType('navigation')[0]?.type !== 'navigate') sizeAll(); else addEventListener('click', sizeAll, { capture: true, once: true });
