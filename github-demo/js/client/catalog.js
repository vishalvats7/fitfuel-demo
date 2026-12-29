export async function loadCatalog() {
  const response = await fetch('data/catalog.json');
  if (!response.ok) throw new Error(`catalog ${response.status}`);
  return response.json();
}
