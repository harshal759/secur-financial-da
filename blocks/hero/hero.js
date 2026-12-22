import { toClassName } from '../../scripts/aem.js';

/**
 * Hero. One row per property, in this order. Rows at the end can be left out.
 *  1 image
 *  2 text
 *  3 enable underline   true (default) | false
 *  4 layout             overlay (default) | image-left | image-right | image-top | image-bottom
 *                       | image-background-text-left | image-background-text-right
 *  5 CTA style          default | button | button-secondary | minimal | link
 *  6 background style   default | theme-dark | theme-light
 *  7 height             e.g. 350px (a bare number is read as pixels)
 *  8 text overlay       true (default) | false
 *
 * @param {Element} block
 */
export default function decorate(block) {
  const rows = [...block.children];
  const value = (n) => rows[n - 1]?.textContent.trim() || '';

  if (value(3).toLowerCase() === 'false') block.classList.add('removeunderline');
  block.classList.add(toClassName(value(4)) || 'overlay');
  if (value(6)) block.classList.add(toClassName(value(6)));
  if (value(8).toLowerCase() === 'false') block.classList.add('hero--text-overlay-off');

  const height = value(7);
  if (height) block.style.minHeight = /^\d+$/.test(height) ? `${height}px` : height;

  block.querySelector('p.button-container')?.classList.add(`cta-${toClassName(value(5)) || 'default'}`);

  rows.slice(2).forEach((row) => { row.style.display = 'none'; });
}
