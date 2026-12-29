const items = n => (n === 1 ? '1 item' : `${n} items`);
const productCount = n => (n === 1 ? '1 product' : `${n} products`);
export const messages = {
  menu: { open: 'Menu', close: 'Close menu' },
  cartButton: count => (count ? `Cart, ${items(count)}` : 'Cart'),
  added: name => `${name} added to cart.`,
  limit: name => `Limit reached. You can add up to 10 of ${name}.`,
  products: {
    loading: 'Loading products',
    filtered: (filter, n) => `${filter}, ${productCount(n)}`,
    empty: { heading: 'Nothing on this shelf.', text: filter => `There are no products in ${filter} right now.`, button: 'Back to Best Sellers' },
    error: {
      heading: "The products didn't load.",
      text: 'Give it another go. The rest of the page still works.',
      textAgain: "Still stuck. Refresh the page and we'll start over.",
      button: 'Try again',
    },
  },
  reviews: { loading: 'Loading reviews' },
  newsletter: {
    empty: 'Enter your email address.',
    invalid: "That email address doesn't look right. Use this format: name@example.com",
    done: "The form works. Your address wasn't sent or saved, and you're not signed up.",
  },
  cart: {
    each: price => `${price} each`,
    quantity: name => `Quantity of ${name}`,
    decrease: name => `Decrease quantity of ${name}`,
    increase: name => `Increase quantity of ${name}`,
    remove: name => `Remove ${name}`,
    lineTotal: (name, total) => `${name} total, ${total}`,
    changed: (name, n, subtotal) => `${name}, quantity ${n}. Subtotal ${subtotal}.`,
    removed: (name, subtotal) => `${name} removed. Subtotal ${subtotal}.`,
    removedLast: name => `${name} removed. Your cart is empty.`,
    loading: 'Loading your cart',
  },
};
