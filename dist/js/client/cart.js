/* Cart rules, with no page code, so that every design shares them and tests can run them directly.
   `catalog` is a list of { id, name, priceCents, available }. Saved lines are [id, quantity] pairs: the only thing ever stored. */
export const MAX_PER_PRODUCT = 10;

const isQuantity = n => Number.isInteger(n) && n > 0;

/* Text from browser storage is not trusted: anyone can edit it. Unusable parts are dropped and the rest is kept (FR-23.4). */
export function parseSaved(text) {
  try {
    const lines = JSON.parse(text);
    return Array.isArray(lines) ? lines.filter(line => Array.isArray(line) && typeof line[0] === 'string' && isQuantity(line[1])).map(([id, n]) => [id, n]) : [];
  } catch {
    return [];
  }
}

export function createCart(catalog, savedLines = []) {
  const products = new Map(catalog.map(product => [product.id, product]));
  const quantities = new Map();
  const canBuy = id => Boolean(products.get(id)?.available);

  for (const [id, quantity] of savedLines) if (canBuy(id) && isQuantity(quantity)) quantities.set(id, Math.min(quantity, MAX_PER_PRODUCT));

  const line = id => {
    const product = products.get(id), quantity = quantities.get(id);
    return { product, quantity, totalCents: product.priceCents * quantity };
  };

  return {
    get lines() { return [...quantities.keys()].map(line); },
    get count() { return [...quantities.values()].reduce((sum, n) => sum + n, 0); },
    get subtotalCents() { return this.lines.reduce((sum, l) => sum + l.totalCents, 0); },
    line: id => (quantities.has(id) ? line(id) : null),

    /* Adds one unit. Returns 'added', 'limit', or 'unavailable' for a sold-out or unknown product. */
    add(id) {
      if (!canBuy(id)) return 'unavailable';
      const quantity = quantities.get(id) ?? 0;
      if (quantity >= MAX_PER_PRODUCT) return 'limit';
      quantities.set(id, quantity + 1);
      return 'added';
    },

    /* Returns false, and changes nothing, for anything but a whole number from 1 to 10 on an existing line. */
    setQuantity(id, quantity) {
      if (!quantities.has(id) || !isQuantity(quantity) || quantity > MAX_PER_PRODUCT) return false;
      quantities.set(id, quantity);
      return true;
    },

    remove: id => quantities.delete(id),
    toSaved: () => [...quantities],
  };
}
