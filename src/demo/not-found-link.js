/* GitHub shows this page at the address that was typed, however deep, so the page does not know where the demo starts.
   It is either the first folder of the address or the top of the site: the demo's own icon tells which. The button stays hidden
   until the icon has been found, so it never leads anywhere else, such as to the top of the GitHub address. */
const link = document.querySelector('a'), folder = location.pathname.split('/')[1];
const look = ([start, ...others]) => {
  if (!start) return;
  const icon = new Image();
  icon.onload = () => { link.href = start; link.hidden = false; };
  icon.onerror = () => look(others);
  icon.src = `${start}assets/img/icon.png`;
};
look(folder ? [`/${folder}/`, '/'] : ['/']);
