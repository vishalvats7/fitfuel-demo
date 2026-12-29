/* Words written into the page when it is built. Words used while the page is in use are in messages.js.
   Source: 02-copy. Do not edit the wording here without the copywriter; tests/unit/words.test.mjs will fail. */
export const copy = {
  skip: 'Skip to main content',
  brand: 'FitFuel',
  tagline: ['Fuel Better.', 'Perform More.'],   /* Hero and Footer only (PRD N02.1) */
  logoLink: 'FitFuel, back to top',
  nav: { main: 'Main', footer: 'Footer', shop: 'Shop', benefits: 'Benefits', about: 'About', reviews: 'Reviews' },
  cart: 'Cart',
  home: {
    title: 'FitFuel | Snacks, Protein Bars and Energy Drinks',
    description: 'Shop FitFuel snacks, protein bars and energy drinks. Compare flavors, calories and prices, then fill your cart.',
  },
  hero: {
    heading: { first: 'Stock your', second: ['gym', 'bag.'] },
    sentence: 'Snacks, protein bars and energy drinks for gym days and the days between.',
    button: 'Shop Best Sellers',
    imageAlt: 'FitFuel packs poking up from behind the headline, like items in an open bag',
  },
  categories: { heading: 'Crunch, chew or sip?', noScript: 'Turn on JavaScript to shop by category.' },
  products: {
    heading: 'Find your go-to.',
    filters: 'Filter products',
    badge: 'Best Seller',
    add: 'Add to Cart',
    soldOut: 'Sold out',
    noScript: 'Turn on JavaScript to filter products and use the cart.',
  },
  benefits: {
    name: 'Benefits',
    heading: 'Easy to pick. Easy to pack.',
    items: [
      { image: 'benefit-flavors', title: 'Pick your flavor', text: "Go smoky with barbecue chickpeas, toasty with s'mores bars or sharp with blackberry lemon." },
      { image: 'benefit-pocket', title: 'Stash one nearby', text: 'Keep bars in your bag, a resealable pouch at your desk and cans in the fridge.' },
      { image: 'benefit-numbers', title: 'Check the numbers', text: 'See calories on every product, plus protein on snacks and bars or caffeine on drinks.' },
    ],
  },
  about: {
    heading: 'Meet FitFuel.',
    paragraphs: [
      'FitFuel is a health and nutrition brand. We sell snacks, protein bars and energy drinks for gym-goers, fitness enthusiasts and people who care about what they eat.',
      "You might train most days, or skip the gym and read every label. You're our kind of customer either way. Pick a flavor you like, check the numbers, then throw a few in your bag.",
    ],
    imageAlt: 'A tub of FitFuel trail mix, a pack of protein bars and a can of energy drink in front of an open gym bag',
  },
  reviews: {
    name: 'Customer Reviews',
    heading: 'Customers on crunch, chew and fizz.',
    rating: n => `${n} out of 5`,
    ratingSpoken: n => `Rated ${n} out of 5 stars`,
  },
  newsletter: {
    heading: 'Get FitFuel in your inbox.',
    sentence: 'Enter your email address to join the FitFuel newsletter.',
    label: 'Email address',
    button: 'Join the newsletter',
    noScript: 'Turn on JavaScript to join the newsletter.',
  },
  drawer: {
    heading: 'Your cart',
    close: 'Close',
    closeSpoken: 'Close cart',
    quantity: 'Quantity',
    total: 'Total',
    remove: 'Remove',
    subtotal: 'Subtotal',
    checkout: "Checkout isn't available yet.",
    empty: { heading: 'Your cart is empty.', text: 'Find a snack, a bar or a drink to fill it.', button: 'Browse products' },
  },
  notFound: {
    title: 'Page not found | FitFuel',
    heading: 'Page not found.',
    text: 'Check the address, or head back to the homepage.',
    link: 'Go to the homepage',
  },
};
