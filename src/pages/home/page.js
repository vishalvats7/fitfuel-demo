/* Design A, the homepage. A page is: an address, its words, its styles in order, its script, and its parts in order. */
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
import { categoriesSection, categoryStyles } from './parts/categories.js';
import { hero } from './parts/hero.js';

const hasReviews = reviews.length > 0;

export default {
  file: 'index.html',
  title: copy.home.title,
  description: copy.home.description,
  styles: ['tokens', 'base', 'controls', 'header', 'pages/home/styles/hero', 'pages/home/styles/categories', 'products', 'pages/home/styles/benefits', 'pages/home/styles/about', 'pages/home/styles/reviews', 'pages/home/styles/newsletter', 'pages/home/styles/footer', 'cart-drawer', 'toast', 'preferences'],
  extraStyles: categoryStyles,
  script: 'pages/home/client/main.js',
  header: siteHeader({ hasReviews }),
  main: html`${hero()}
${categoriesSection(products)}
${productsSection(products)}
${benefitsSection()}
${aboutSection()}
${reviewsSection(reviews, products)}
${newsletterSection()}`,
  footer: siteFooter({ hasReviews }),
  after: cartDrawer(),
};
