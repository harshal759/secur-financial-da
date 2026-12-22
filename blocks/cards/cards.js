import { createOptimizedPicture, toClassName } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

const CTA_STYLES = {
  button: 'cta-button',
  'button-secondary': 'cta-button-secondary',
  'button-dark': 'cta-button-dark',
  link: 'cta-link',
};

/**
 * Cards. One row per card, one column per property, in this order. Columns can be left empty.
 *  1 image
 *  2 text
 *  3 position            image-top | image-right | image-left | image-bottom | teaser-overlay | teaser-card
 *  4 CTA style           default | button | button-secondary | button-dark | link
 *  5 image style         cover (default) | contain | scale-down | compact-style
 *  6 alignment           left (default) | center | right
 *  7 background colour   e.g. #cbe7f0
 *  8 custom classes      space or comma separated, e.g. transparant-bg
 *  9 overlay background  true (default) | false
 *
 * @param {Element} block
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const value = (n) => cells[n - 1]?.textContent.trim() || '';
    const li = document.createElement('li');

    const position = value(3);
    if (position && position !== 'default') li.className = toClassName(position);
    li.classList.add(`cards-card--alignment-${toClassName(value(6)) || 'left'}`);

    const color = value(7);
    if (color) {
      li.style.backgroundColor = /^([0-9a-f]{3}){1,2}$/i.test(color) ? `#${color}` : color;
      li.classList.add('cards-card--custom-bg');
    }
    value(8).split(/[\s,]+/).map(toClassName).filter(Boolean).forEach((name) => li.classList.add(name));
    if (value(9).toLowerCase() === 'false') li.classList.add('cards-card--overlay-background-off');

    const imageStyle = value(5).toLowerCase();
    const ctaStyle = CTA_STYLES[value(4)] || value(4) || 'default';

    moveInstrumentation(row, li);
    cells.forEach((cell, index) => {
      if (index === 0) cell.className = 'cards-card-image';
      else if (index === 1) cell.className = 'cards-card-body';
      else cell.className = 'cards-config';
      li.append(cell);
    });
    if (imageStyle && imageStyle !== 'default') cells[0]?.classList.add(toClassName(imageStyle));
    li.querySelectorAll('.cards-card-body p.button-container').forEach((p) => p.classList.add(ctaStyle));
    ul.append(li);
  });
  ul.querySelectorAll('picture > img').forEach((img) => {
    const optimizedPic = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
    moveInstrumentation(img, optimizedPic.querySelector('img'));
    img.closest('picture').replaceWith(optimizedPic);
  });
  block.textContent = '';
  block.append(ul);
}
