/* Design C, "Blue Gym": the homepage that opens with a film. It shares its words, products, cart and forms with the other two designs. */
import { copy } from '../../data/copy.js';
import { products } from '../../data/products.js';
import { reviews } from '../../data/reviews.js';
import { cartDrawer } from '../../parts/cart-drawer.js';
import { siteHeader } from '../../parts/header.js';
import { html } from '../../parts/html.js';
import { film } from './parts/film.js';
import { aboutSection, benefitsSection, reviewsSection, siteFooter } from './parts/sections.js';
import { shelvesSection } from './parts/shelves.js';

const hasReviews = reviews.length > 0;

export default {
  file: 'design-c/index.html',
  title: copy.home.title,
  description: copy.home.description,
  themeColor: '#1255E9',
  firstFonts: [],
  /* The small files of the typefaces, so that the first words are drawn in them at once, and a small script that chooses the layout before anything is drawn */
  head: html`${['archivo-early-normal', 'archivo-early-italic', 'martian-mono-early-normal'].map(font => html`<link rel="preload" href="/assets/gym/fonts/${font}.woff2" as="font" type="font/woff2" crossorigin>
`)}<script src="/js/pages/design-c/client/first.js"></script>
`,
  styles: ['pages/design-c/styles/theme', 'base', 'cart-drawer', 'toast', 'pages/design-c/styles/shared-parts', 'pages/design-c/styles/header', 'pages/design-c/styles/film', 'pages/design-c/styles/shelves', 'pages/design-c/styles/sections', 'preferences', 'pages/design-c/styles/preferences'],
  leanStyles: true,   /* less to fetch before the first words show (N07.1) */
  noScriptStyles: 'pages/design-c/styles/no-script',
  script: 'pages/design-c/client/main.js',
  header: siteHeader({ hasReviews }),
  main: html`${film(products)}
${shelvesSection(products)}
${benefitsSection()}
${reviewsSection(reviews, products)}
${aboutSection()}`,
  footer: siteFooter({ hasReviews }),
  after: cartDrawer({ emptyPicture: false }),
};
