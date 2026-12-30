/*
 * Product data for the product blocks. A product is a DA structured content document
 * (/products-structured-content/<category>/<name>, schema secur-product-schema), delivered as JSON
 * by the da-sc worker.
 */
const DA_SC = 'https://da-sc.adobeaem.workers.dev';
const ORG = 'harshal759';
const SITE = 'secur-financial-da';

export const PRODUCT_ROOT = '/products-structured-content';

/**
 * Environment order to try: a published page reads live first, anything else reads preview first,
 * so the block also works while a product is only previewed.
 * @returns {string[]} Environments
 */
function environments() {
  return window.location.hostname.endsWith('.aem.live') ? ['live', 'preview'] : ['preview', 'live'];
}

/**
 * Turns the product path an author typed into a clean document path.
 * @param {string} value Path or URL, with or without the products folder
 * @returns {string} Path such as /products-structured-content/accounts/checking-account
 */
export function productPath(value) {
  let path = String(value || '').trim();
  try {
    path = new URL(path, window.location.origin).pathname;
  } catch { /* keep the raw value */ }
  path = `/${path.replace(/^\/+/, '').replace(/\.(html|json)$/i, '')}`;
  return path.startsWith(PRODUCT_ROOT) ? path : `${PRODUCT_ROOT}${path}`;
}

/**
 * Loads one product document.
 * @param {string} path Product document path
 * @returns {Promise<object|null>} The product fields, or null when it cannot be loaded
 */
export async function fetchProductDocument(path) {
  const clean = productPath(path);
  // eslint-disable-next-line no-restricted-syntax
  for (const env of environments()) {
    try {
      // eslint-disable-next-line no-await-in-loop
      const resp = await fetch(`${DA_SC}/${env}/${ORG}/${SITE}${clean}`);
      if (resp.ok) {
        // eslint-disable-next-line no-await-in-loop
        const json = await resp.json();
        if (json?.data) return json.data;
      }
    } catch { /* try the next environment */ }
  }
  return null;
}

/**
 * The product image as a URL this page can load ('./media_x.png' is served from the site root).
 * @param {object} product Product fields
 * @returns {string} Image URL, or an empty string
 */
export function productImage(product) {
  // `image` is the schema field; `damImageURL` its old name, read until all products are migrated
  const field = product?.image ?? product?.damImageURL;
  const src = typeof field === 'string' ? field : field?.src;
  if (!src) return '';
  return /^https?:/.test(src) ? src : `/${src.replace(/^\.?\/+/, '')}`;
}
