/* S9 Newsletter. Nothing is sent and nothing is stored: the address stays in the field until it is cleared.
   The page only ever shows its own sentences, never what was typed. */
import { messages } from '../data/messages.js';
import { $ } from './dom.js';
import { looksLikeEmail } from './email.js';
import { play } from './motion.js';

const words = messages.newsletter;

export function startNewsletter() {
  const form = $('.newsletter__form'), input = $('input', form), message = $('.newsletter__message', form);

  function show(kind, text) {
    message.classList.toggle('is-error', kind === 'error');
    message.classList.toggle('is-done', kind === 'done');
    $('span', message).textContent = text;
    if (kind === 'error') input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    if (text) play(message, [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 200 });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const address = input.value.trim();
    if (!looksLikeEmail(address)) {
      show('error', address ? words.invalid : words.empty);
      input.focus();
      return;
    }
    show('done', words.done);
    input.value = '';
  });

  /* The error goes as soon as the address is right */
  input.addEventListener('input', () => { if (input.hasAttribute('aria-invalid') && looksLikeEmail(input.value.trim())) show(null, ''); });
}
