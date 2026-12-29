/* Where the page gets its products while in use. To connect Shopify later, replace this one function with a Storefront API
   request that returns the same fields. Everything else stays as it is. */
export async function loadCatalog() {
  const response = await fetch('/data/catalog.json');
  if (!response.ok) throw new Error(`catalog ${response.status}`);
  return response.json();
}
