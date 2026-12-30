import { readBlockConfig } from '../../scripts/aem.js';

/**
 * Experience decisioning strip: the offer banner the SecurFinancial app shows for an AJO surface.
 * The web shows the fallback image as a link; the surface stays on the block for personalization.
 *
 * | decisioning-container |                 |
 * | surface               | sf_home_offer   |
 * | fallback-image        | image or URL    |
 * | link                  | /en/insurance   |
 * | alt                   | text (optional) |
 * | height                | px (optional)   |
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const config = readBlockConfig(block);
  const picture = block.querySelector('picture');
  const src = typeof config['fallback-image'] === 'string' ? config['fallback-image'] : '';
  if (!picture && !src) {
    block.closest('.decisioning-container-wrapper')?.remove();
    return;
  }

  const media = picture || Object.assign(document.createElement('img'), { src, loading: 'lazy' });
  const img = media.tagName === 'IMG' ? media : media.querySelector('img');
  img.alt = config.alt || img.alt || '';

  const strip = document.createElement(config.link ? 'a' : 'div');
  strip.className = 'decisioning-container-strip';
  if (config.link) strip.href = config.link;
  strip.append(media);

  if (config.surface) block.dataset.surface = config.surface;
  const height = parseInt(config.height, 10);
  if (height > 0) block.style.setProperty('--decisioning-height', `${height}px`);
  block.replaceChildren(strip);
}
