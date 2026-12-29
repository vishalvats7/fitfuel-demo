/* Design B, the homepage that opens on a moonrise. It shares its words, products, cart and most parts with design A (../home). */
import { copy } from '../../data/copy.js';
import { products } from '../../data/products.js';
import { reviews } from '../../data/reviews.js';
import { aboutSection } from '../../parts/about.js';
import { benefitsSection } from '../../parts/benefits.js';
import { cartDrawer } from '../../parts/cart-drawer.js';
import { siteFooter } from '../../parts/footer.js';
import { siteHeader } from '../../parts/header.js';
import { html } from '../../parts/html.js';
import { newsletterSection } from '../../parts/newsletter.js';
import { productsSection } from '../../parts/products.js';
import { reviewsSection } from '../../parts/reviews.js';
import { scene } from './parts/scene.js';

const hasReviews = reviews.length > 0;

export default {
  file: 'design-b/index.html',
  title: copy.home.title,
  description: copy.home.description,
  themeColor: '#5E1A86',
  firstFonts: [500, 600],
  styles: ['tokens', 'base', 'controls', 'header', 'cart-drawer', 'toast', 'pages/design-b/styles/theme', 'pages/design-b/styles/scene', 'pages/design-b/styles/products', 'pages/design-b/styles/sections', 'preferences', 'pages/design-b/styles/preferences'],
  noScriptStyles: 'pages/design-b/styles/no-script',
  script: 'pages/design-b/client/main.js',
  header: siteHeader({ hasReviews }),
  main: html`${scene(products)}
${productsSection(products)}
${benefitsSection()}
${aboutSection()}
${reviewsSection(reviews, products)}
${newsletterSection()}`,
  footer: siteFooter({ hasReviews }),
  after: html`<div class="menu-scrim"></div>
${cartDrawer()}`,
};
