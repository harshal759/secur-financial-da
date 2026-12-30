# SecurFinancial DA – client feedback: implementation plan

Source: client feedback `securfinancial-da.docx` (Google Drive). This replaces the earlier
Luma plan, which used the wrong feedback document.

I checked each item on 2026-12-30 against:
- the DA site: `main--secur-financial-da--harshal759.aem.live`
- the UE reference: `main--secur-financial-mobile--harshal759.aem.live`, from the local repo `secure-financial-site`
- the product JSON from da-sc
- this repo's code

The doc's screenshots could not be extracted. Two items ("decisioning strip" and "blur image")
were worked out from the live sites, so their scope should be confirmed with the client.

Branch: `fix/luma-client-feedback` (rename to `fix/secur-client-feedback` before the PR).

## Progress
- Done and verified locally: C1 (section flash), C2 (language option), C3 (date fields),
  C4 (form spacing), C5 (image field read), C6 (theme name, with alias).
- C4 result at 1280px:
  - All form cards sit at 128px and titles 32–33px under the card edge, the same as the UE site.
  - Credit Card Application stays at 218px until its empty first section is deleted in DA (content step 5).
  - At 375px the title gap matches. The card sits at 80px vs 128px on the UE site (unchanged by this branch). Confirm whether the client wants the extra mobile space.
- Open: C7 (decisioning container), which waits for the client's answer.
- Content done in DA (2026-12-30), previewed but not published:
  - Credit Card Application: the empty first section is deleted, so the card is at 128px.
  - Car Loan and Home Loan had the same ids as the Gold and Premium cards. They are now `5XEkBD9Tx` and `gsGhneBlw`.
- Content after merge: run `docs/secur-postmerge-content.py`. A dry run first, then `--apply`.
  It updates the theme on 40 pages and renames the schema field to a required `image`.
  It also updates the 13 products. Publish after checking.
- Blocked on assets:
  - The three account products have no image anywhere: not in DA, the UE site or the reference demo.
  - The home-loan originals are only 290x167 and 310x706.
  - Sharper files need the AEM author, which is hibernated, or the client.
- Found, not in the feedback: `/en/registration` uses `citi-signal-theme`, is linked from nowhere and does not exist on the UE site. It could be deleted or re-themed.

## Summary

| # | Feedback | Root cause found | Fix type |
|---|----------|------------------|----------|
| 1 | No experience decisioning strip | The UE site has a `decisioning-container` block on the home page as the slot for the AJO / Target offer. The DA site has neither the block nor the slot. | Code + content |
| 2 | Remove language option | `blocks/header/header.js` `addSecurTools()` always adds a disabled `EN` pill. | Code |
| 3 | Blur image | `/en/loans/home-loan`: the product-card image is a 290 px source shown at 544 px. A cards image is a 310 px source shown at 568 px. The uploaded assets are too small. | Content (+ check) |
| 4 | Page properties visible while loading (incognito) | `applySectionItemWidths()` in `scripts/scripts.js` sets `section.style.display = 'flex'` during `decorateMain`. That overwrites the `display:none` aem.js uses to hide a section until its blocks load, so raw card config (`teaser-card`, `center`, `false`, `#000`) shows. | Code |
| 5 | Space between message and top form border | The form title is authored as a heading above the form, inside `.default-content-wrapper`, which adds 32 px top padding. On the UE site the title sits at the card's top edge. The gap is about 105 px vs about 70 px. | Code (CSS) |
| 6 | Extra space between form and header (all forms) | Form sections use different authored spacing (`section-huge` / `section-xhuge`). Credit Card Application also has an empty first section (`section-medium`, 90 px). | Code (CSS) + content |
| 7 | Birth date format differs before/after click | `blocks/form/form.js` renders date fields as text (`MM/DD/YYYY`, display `01/05/1990`) and switches to a native `type=date` on focus, which has its own look and placeholder. | Code |
| A1 | Image mandatory but not authored | Checking, Retirement and Saving Account products have `damImageURL.src = ''`. | Content |
| A2 | Rename field to `image` (no DAM in DA) | Schema `secur-product-schema` field is `damImageURL`. `scripts/products.js` reads `damImageURL.src`. | Schema + content + code |
| A3 | Render check for each image upload option | `productImage()` handles `./media_…` and absolute URLs. Not tested with an AEM Assets delivery URL. | Code check |
| A4 | Why is the theme name secur-bank? | Every page has metadata `theme = securbank-theme` (copied from the UE source). The code styles `body.securbank-theme` in 173 places. | Code + content |
| extra | (found while checking) | `securfinancial-gold` and `securfinancial-car-loan` share `id`/`sku` `QCjXPYxvM`. A detail link / data layer can show the wrong product. | Content |

## Code changes (this branch)

### C1 – Section flash while loading (#4)
`scripts/scripts.js` `applySectionItemWidths()`:
- Stop writing `section.style.display` (both the `flex` and the `''` reset).
- Move the row layout to CSS:
  `main > .section.section-horizontal-widths { display:flex; flex-flow:row nowrap; gap:24px; }`
- aem.js's inline `display:none` then wins until `loadSection` removes it.
- Same check for `inner.style.display` (it is inside the hidden section, so it is harmless, but
  move it to CSS too for consistency).
- Belt and braces, as on the UE site: hide `.cards` / `.hero` block children while
  `data-block-status` is `initialized` / `loading`.

Verify: throttled "Slow 4G" in incognito on `/`; no raw text at any frame.

### C2 – Remove language option (#2)
- Delete the `lang-switcher` part of `addSecurTools()` in `blocks/header/header.js`.
- Delete its CSS in `blocks/header/header.css`.
- The Sign in pill stays.

### C3 – Birth date / date fields (#7)
`blocks/form/form.js` `createInput`: drop `date` from the text↔native swap. Date fields stay
`type=date` all the time, so the field looks the same before and after a click, and the value
stays ISO for the form model. Number/text display formats keep the current behaviour.
Check New Account (step 2), Create Account, Child Account on desktop and on a phone.

### C4 – Form spacing (#5, #6)
In `styles/styles.css`, for form pages (`main .section.form-container.bg-light`):
- One top padding for every form, matched to the UE site (form card about 40 px below the header).
- `.default-content-wrapper` top padding 0, so the title sits at about 70 px from the card's top border.
- Measure against the UE pages at 1280 px and 375 px:
  Credit Card Application, New Account, Name Change, Home Loan, Car Loan, Child Account,
  Add External Account, Transfer Funds, Auto Save.

### C5 – Product image field (A2, A3)
`scripts/products.js` `productImage()` reads `product.image ?? product.damImageURL`. Old
and new documents both work while they are migrated.

Test each image option in the DA schema form:
- (a) upload (`./media_…`)
- (b) AEM Assets picker (delivery URL)
- (c) external URL

For AEM Assets add `?width=` or use the delivery URL's rendition, so a large asset is not
shipped full size.

Also log a console warning in `product-card` when a product has no image, so QA catches A1.

### C6 – Theme name (A4)
- Rename the class `securbank-theme` → `secur-financial-theme` in CSS/JS (mechanical rename, 173 matches).
- In `scripts/scripts.js` after `decorateTemplateAndTheme()`, map the old metadata value to the
  new class, so pages not yet re-authored keep their look.
- Remove the alias after the content is updated.

### C7 – Decisioning container (#1)
- Port `blocks/decisioning-container` from `secure-financial-site`. On the live site it is an empty, hidden slot. In the editor it shows a dashed "Decisioning Container" placeholder.
- Add it to the DA library so authors can place it.
- **Confirm with the client:** which surface/selector the AJO code-based experience targets, and whether the strip should show on web or only in the mobile app. The UE CSS hides it on web unless the personalization replaces it.

## Content changes (DA / AEM Forms – after code is merged)
1. Product schema `secur-product-schema`: rename `damImageURL` → `image`, keep it mandatory, then **save** the schema.
2. Migrate the 10 product documents to `image`. Author the missing images for Checking, Retirement and Saving Account (A1). Give Gold card or Car Loan a unique `id`/`sku`.
3. Re-upload higher-resolution images for the `/en/loans/home-loan` product card and cards (at least 2× their display width, about 1100 px). Repeat for any other page QA finds.
4. Theme: add a bulk `/metadata` sheet with `theme = secur-financial-theme` for `/**`. Remove the per-page `theme` rows (or update them). Then drop the code alias.
5. Credit Card Application: delete the empty first section. Use the same section spacing on all form pages.
6. Home: add the Decisioning Container where the client wants the strip.
7. Preview + publish every changed page and product.

## Verification checklist
- [ ] `/` in incognito, Slow 4G: no raw block text while loading
- [ ] Header: no language pill (desktop + mobile menu)
- [ ] Every form page: header-to-card gap and title-to-border gap within ±4 px of the UE site
- [ ] Date of birth: same look before and after a click. The value is submitted and shown in the data layer.
- [ ] Product cards on credit-cards / insurance / accounts / loans: image shows for upload, AEM Assets and URL options. No empty image.
- [ ] No upscaled images (natural width ≥ shown width) on the key pages
- [ ] `body` has `secur-financial-theme` and the styles are unchanged
- [ ] `npm run lint` passes. PageSpeed on the branch preview.

## PR
- Preview link: `https://fix-secur-client-feedback--secur-financial-da--harshal759.aem.page/en/accounts/new-account`, plus `/` for the load fix.
- Merge to `main` after approval, then do the content steps.

## Open questions for the client
1. Decisioning strip: which page, and what should it show on the web?
2. Blur image: is it the home-loan page (found here) or another page? Please share the screenshot.
3. Theme: is `secur-financial-theme` an acceptable name?
