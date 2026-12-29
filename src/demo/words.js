/* The public practice demo's own words, from 02-copy/github-demo.md. They replace the approved ones in the demo only.
   src/demo/page.js imports this file first, so that every part of the page is made with these words. */
import { copy } from '../data/copy.js';
import { messages } from '../data/messages.js';

const [firstAbout, ...restOfAbout] = copy.about.paragraphs;
const change = (text, from, to) => { if (text.split(from).length !== 2) throw new Error(`"${from}" is not in the approved text once`); return text.replace(from, to); };

Object.assign(copy.home, {
  title: 'FitFuel Homepage | Practice Project',
  description: 'A practice homepage for FitFuel snacks, protein bars and energy drinks. Products, prices, nutrition amounts and reviews are invented. Nothing is for sale.',
});
copy.about.paragraphs = [change(firstAbout, 'We sell snacks', 'This practice homepage shows snacks'), ...restOfAbout];
Object.assign(copy.newsletter, {
  heading: 'Try the newsletter form.',
  sentence: "This form is a demo. It doesn't send or save your email address, and you won't be signed up.",
  button: 'Test the form',
  noScript: 'Turn on JavaScript to test the form.',
});
copy.drawer.checkout = "This is a practice project, so there's no checkout.";

/* Only the demo has these. The parts leave their places out when copy.demo is missing. */
copy.demo = {
  note: 'Practice project. Products, prices, nutrition and reviews are invented.',
  preview: 'Practice project. Products, prices, nutrition amounts and reviews are invented. Nothing is for sale.',
  products: 'Prices and nutrition amounts are invented.',
  reviews: 'These reviews are invented for this practice project.',
  footer: 'This is a practice project. The products, prices, nutrition amounts and reviews are invented, and nothing here is for sale. Not connected with any real company or brand that uses a similar name.',
  privacy: {
    before: 'This page uses no cookies or trackers. Your cart stays in this browser tab. GitHub hosts the page and ',
    link: "logs visitors' IP addresses",
    address: 'https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages',
    after: ' for security.',
  },
};

/* What the browser code holds: [approved, demo], as it is written there. scripts/build-demo.mjs changes it in the demo's copy of that code.
   The cart needs a name of its own: all pages of one GitHub account share the browser's storage. */
export const codeChanges = [
  [JSON.stringify(messages.newsletter.done), JSON.stringify("The form works. Your address wasn't sent or saved, and you're not signed up.")],
  ["'fitfuel-cart'", "'fitfuel-demo-cart'"],
];
