/* Runs before anything is drawn, so that the page starts in its final layout and nothing jumps when the rest of the code arrives.
   It only guesses, from the window and the reader's settings. layout.js then measures the words and corrects it if needed.
   rem follows the browser's own text size, so 32rem is 512 px at normal size and 1024 px at 200%. */
{
  const { classList } = document.documentElement;
  classList.add('has-script');
  if (matchMedia('(min-height: 32rem) and (min-width: 19rem)').matches) classList.add('is-composed', ...(matchMedia('(prefers-reduced-motion: reduce)').matches ? [] : ['is-film']));
}
