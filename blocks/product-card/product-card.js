import { readBlockConfig } from '../../scripts/aem.js';
import { fetchProductDocument, productImage } from '../../scripts/products.js';

function revealProductCardWrapper(block) {
  const wrapperElement = block.closest('.product-card-wrapper');
  if (wrapperElement) wrapperElement.classList.add('show');
}

const FALLBACK_PRODUCT = { name: 'Product', description: '', sku: '', category: '' };

/**
 * Reads the product document and maps it to the fields the card uses.
 * @param {string} path Product document path
 * @returns {Promise<object>} Product
 */
async function fetchProductData(path) {
  const data = path ? await fetchProductDocument(path) : null;
  if (!data) return FALLBACK_PRODUCT;
  return {
    id: data.sku || data.id,
    name: data.name,
    category: data.category,
    description: data.description,
    sku: data.sku || data.id,
    image: productImage(data),
  };
}

function appendProductIdToButton(buttonConfig, product) {
  if (!buttonConfig?.node || !product?.sku) return buttonConfig;
  const anchor = buttonConfig.node.querySelector('a');
  if (!anchor) return buttonConfig;
  const productId = String(product.sku || product.id || '').trim();
  if (!productId) return buttonConfig;
  try {
    const url = new URL(anchor.href || window.location.href);
    url.searchParams.set('productId', productId);
    anchor.href = url.href;
  } catch (error) {
    const encodedId = encodeURIComponent(productId);
    const href = anchor.href || '';
    const separator = href.includes('?') ? '&' : '?';
    anchor.href = `${href}${separator}productId=${encodedId}`;
  }
  return buttonConfig;
}

function buildDatalayerProductPayload(product) {
  if (!product) return null;
  return {
    id: product.id || '',
    name: product.name || '',
    category: product.category || '',
    description: product.description || '',
    sku: product.sku || '',
  };
}

function publishProductToDataLayer(productPayload) {
  if (!productPayload || typeof window.updateDataLayer !== 'function') return;
  const productId = String(productPayload.sku || productPayload.id || '').trim();
  window.updateDataLayer(
    {
      product: { ...productPayload },
      productId,
    },
    true
  );
}

function attachProductDataLayerHandler(buttonConfig, productPayload) {
  if (!buttonConfig?.node || !productPayload) return;
  const anchor = buttonConfig.node.querySelector('a');
  if (!anchor) return;
  anchor.addEventListener('click', () => publishProductToDataLayer(productPayload));
}

function makeCardClickable(card, buttonConfig, productPayload) {
  const anchor = buttonConfig?.node?.querySelector('a[href]');
  if (!card || !anchor) return;

  card.classList.add('product-card-clickable');
  card.tabIndex = 0;
  card.setAttribute('role', 'link');
  if (anchor.target === '_blank') {
    card.setAttribute('aria-label', `${anchor.textContent || 'Open product'} (opens in a new tab)`);
  }

  const triggerAnchor = () => {
    publishProductToDataLayer(productPayload);
    anchor.click();
  };

  card.addEventListener('click', (event) => {
    if (event.target.closest('a, button, input, select, textarea, summary, label')) return;
    triggerAnchor();
  });

  card.addEventListener('keydown', (event) => {
    if (event.target !== card) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    triggerAnchor();
  });
}

function createCard(product, buttonConfig) {
  const photo = document.createElement('div');
  photo.className = 'product-card-image';
  const imageUrl = product.image;
  if (imageUrl) {
    const img = document.createElement('img');
    img.src = imageUrl;
    img.alt = product.name || 'Product image';
    photo.appendChild(img);
  } else {
    photo.classList.add('product-card-image--hidden');
  }

  const body = document.createElement('div');
  body.className = 'product-card-body';

  const name = document.createElement('h3');
  name.textContent = product.name || 'Product';

  const description = document.createElement('div');
  description.className = 'product-card-description';
  if (product.description) description.innerHTML = product.description;

  body.append(name, description);

  const li = document.createElement('li');
  li.append(photo, body);
  if (buttonConfig?.node) body.appendChild(buttonConfig.node);
  return li;
}

function isTruthy(value) {
  return value === true || String(value).trim().toLowerCase() === 'true';
}

function createButtonFromConfig(config) {
  if (!config || (!config.text && !config.link)) return null;
  const container = document.createElement('p');
  container.className = 'button-container';
  const styleMap = {
    button: 'cta-button',
    'button-secondary': 'cta-button-secondary',
    'button-dark': 'cta-button-dark',
    link: 'cta-link',
    default: 'cta-default',
  };
  const mappedStyle = styleMap[config.style] || config.style;
  if (mappedStyle) container.classList.add(mappedStyle);
  const anchor = document.createElement('a');
  anchor.classList.add('button');
  anchor.textContent = config.text || 'Learn more';
  if (config.link) anchor.href = config.link;
  if (config.eventType) anchor.dataset.buttonEventType = config.eventType;
  container.appendChild(anchor);
  return { node: container };
}

export default async function decorate(block) {
  block.classList.add('product-card-block');
  [...block.children].forEach((row) => { row.style.display = 'none'; });
  try {
    const config = readBlockConfig(block) || {};
    const contentFragmentPath = config.product || config.contentfragmentfolder || config.contentFragmentFolder || '';
    if (contentFragmentPath) {
      block.dataset.productPath = contentFragmentPath;
    }
    const layout = ['side-by-side', 'stacked', 'compact-stacked-card'].includes((config.layout || '').toLowerCase())
      ? config.layout.toLowerCase()
      : 'stacked';
    const hideDescription = isTruthy(config.hidedescription ?? config.hideDescription);
    const addBorder = isTruthy(config.addborder ?? config.addBorder);
    const buttonConfig = createButtonFromConfig({
      text: config.buttontext,
      link: config.link,
      eventType: config.buttoneventtype,
      style: config.ctastyle ?? 'default',
    });
    [...block.children].forEach((row) => row.remove());
    block.innerHTML = '';

    const product = await fetchProductData(contentFragmentPath);
    const productPayload = buildDatalayerProductPayload(product);

    const wrapper = document.createElement('div');
    wrapper.className = 'cards product-card-block';
    wrapper.classList.add(`product-card-layout-${layout}`);
    if (hideDescription) wrapper.classList.add('product-card-hide-description');
    if (addBorder) wrapper.classList.add('product-card-add-border');
    const list = document.createElement('ul');
    const productButtonConfig = appendProductIdToButton(buttonConfig, product);
    attachProductDataLayerHandler(productButtonConfig, productPayload);
    const card = createCard(product, productButtonConfig);
    makeCardClickable(card, productButtonConfig, productPayload);
    list.append(card);
    wrapper.append(list);
    block.append(wrapper);
  } finally {
    revealProductCardWrapper(block);
  }
}
