const sizeAll = () => document.documentElement.classList.add('has-started');
if (location.hash || performance.getEntriesByType('navigation')[0]?.type !== 'navigate') sizeAll(); else addEventListener('click', sizeAll, { capture: true, once: true });
