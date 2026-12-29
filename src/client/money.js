/* Money is always whole cents, so totals are exact. */
export const formatMoney = cents => `$${(cents / 100).toFixed(2)}`;
