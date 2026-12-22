import { loadCSS } from '../../scripts/aem.js';

// The Secur forms are styled with the per-form stylesheet of the deployed Secur site (styles/secur-forms.css).
// That CSS is written for one block per form (.sign-in, .new-account, ...), so the form block gets the same
// class names, from the form name, and the form element its "-form" / "-wizard" ones.
// name: form name (the AEM form title) | block: the block class | form: extra classes of the <form> element
const SECUR_FORMS = {
  'secur-sign-in': { block: ['sign-in'], form: ['sign-in-form'] },
  'secur-create-account': { block: ['create-account'], form: ['create-account-form'] },
  'secur-name-change-request': { block: ['name-change-request'], form: ['name-change-request-form'] },
  'secur-child-account-application': {
    block: ['child-account-application'],
    form: ['child-account-application-form'],
  },
  'secur-new-account': {
    base: 'new-account',
    block: ['new-account', 'new-account-block'],
    form: ['new-account-form', 'new-account-wizard'],
  },
  'secur-credit-card-application': {
    base: 'application-form',
    block: ['application-form', 'application-form-block'],
    form: ['application-form-form', 'application-form-wizard'],
  },
  'secur-set-up-auto-save': { block: ['set-up-auto-save'], form: ['set-up-auto-save-form'] },
  'secur-transfer-funds': { block: ['transfer-funds'], form: ['transfer-funds-form'] },
};
['home', 'car', 'personal', 'student'].forEach((kind) => {
  SECUR_FORMS[`secur-${kind}-loan-application`] = {
    base: 'loan-preapproval-form',
    block: ['loan-preapproval-form', 'loan-preapproval-form-block'],
    form: ['loan-preapproval-form-form', 'loan-preapproval-form-wizard'],
  };
});
['life', 'vehicle', 'health'].forEach((kind) => {
  SECUR_FORMS[`secur-${kind}-insurance`] = {
    base: 'insurance',
    block: ['insurance', 'insurance-block'],
    form: ['insurance-form'],
  };
});
['account', 'credit-card'].forEach((kind) => {
  SECUR_FORMS[`secur-add-external-${kind}`] = {
    base: 'add-external',
    block: ['add-external', 'add-external-block'],
    form: ['add-external-form'],
  };
});

/**
 * Wizard forms show "n/3 step" between Back and Next, with Submit in the same row on the last step.
 * The AEM form keeps its Submit inside the last step panel, so it is moved into the button row, and the step
 * label follows the step that is shown.
 * @param {HTMLElement} form the rendered form
 * @param {string} base the base class name of the form, e.g. application-form
 */
function addWizardRow(form, base) {
  const wizard = form.querySelector('.wizard, fieldset.field-wizard');
  const row = wizard?.querySelector(':scope > .wizard-button-wrapper');
  if (!row || row.querySelector(`.${base}-step-label`)) return;
  const steps = [...wizard.children].filter((child) => child.tagName === 'FIELDSET');
  const label = document.createElement('span');
  label.className = `${base}-step-label`;
  label.setAttribute('aria-live', 'polite');
  const update = () => {
    const index = steps.findIndex((step) => step.classList.contains('current-wizard-step'));
    label.textContent = `${Math.max(index, 0) + 1}/${steps.length} step`;
  };
  update();
  new MutationObserver(update).observe(wizard, { attributes: true, attributeFilter: ['class'], subtree: true });
  const next = row.querySelector('.field-next, [class*="wizard-button-next"]');
  if (next) row.insertBefore(label, next);
  else row.append(label);
  const submit = form.querySelector('.submit-wrapper');
  if (submit && !row.contains(submit)) row.append(submit);
}

/**
 * Under the Sign in button the deployed site has an "OR" divider and a "Create an account" button. In the AEM
 * form both are one plain text field, so it gets the class names the stylesheet styles.
 * @param {HTMLElement} form the rendered form
 */
function addSignInLinks(form) {
  const field = form.querySelector('.field-alt-link');
  const link = field?.querySelector('a');
  if (!link || link.classList.contains('create-account-link')) return;
  field.classList.add('sign-in-links');
  link.classList.add('create-account-link');
  const or = [...field.querySelectorAll('p')].find((p) => p.textContent.trim().toLowerCase() === 'or');
  if (!or) return;
  const label = document.createElement('span');
  label.textContent = 'OR';
  or.classList.add('sign-in-divider');
  or.replaceChildren(label);
}

/**
 * Adds the class names of the deployed Secur site to a form block and loads the Secur form styles.
 * Forms that are not in the list (such as the home page Get offer form) are left as they are.
 * @param {HTMLElement} block the form block
 * @param {HTMLFormElement} form the rendered form
 * @param {string} formName the AEM form title, e.g. secur-sign-in
 */
export default function applySecurFormStyles(block, form, formName) {
  const config = SECUR_FORMS[String(formName || '').toLowerCase()];
  if (!config || !form) return;
  const base = config.base || config.block[0];
  block.classList.add(...config.block);
  block.dataset.securForm = base;
  form.classList.add(...config.form);
  // the deployed site keeps the fields in a .panel-wrapper that carries the 12 column grid; the AEM forms put them
  // straight into the <form>, so the form takes that class (the wizard forms have their own panels)
  if (!config.form.some((name) => name.endsWith('-wizard'))) form.classList.add('panel-wrapper');
  block.parentElement?.classList.add(`${base}-wrapper`);
  // the row of the block that holds the form is the form wrapper (some of the stylesheets hide every other row)
  const row = [...block.children].find((child) => child.contains(form));
  row?.classList.add(`${base}-wrapper`, `${base}-form-wrapper`);
  block.closest('.section')?.classList.add(`${base}-container`);
  if (config.form.some((name) => name.endsWith('-wizard'))) addWizardRow(form, base);
  if (base === 'sign-in') addSignInLinks(form);
  const root = (window.hlx?.codeBasePath || '').replace(/\/$/, '');
  loadCSS(`${root}/styles/secur-forms.css`);
}
