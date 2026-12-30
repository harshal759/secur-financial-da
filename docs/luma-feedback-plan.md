# Luma DA – client feedback resolution plan

Source: client feedback doc `luma-da.docx` (Google Drive). Checked 2026-12-30 against
`harshal759/luma-site-da` (origin/main `43d95e5`), the published site
`main--luma-site-da--harshal759.aem.live`, and the da-sc product JSON.

> **Scope note.** Fix branch: `fix/luma-client-feedback` in `secur-financial-da` (decided
> 2026-12-30). The feedback is about the **Luma** site, whose product code
> (`blocks/category-products-lister`, `blocks/product-detail`, the Luma `scripts/products.js`,
> the product index in `helix-query.yaml`) exists only in `harshal759/luma-site-da`.
> Shared code (Hero, header, forms/datalayer – commit `6a12a13` keeps hero.js identical) is
> fixed here. Phase 3 items C1–C4 touch files this repo does not have: they are either ported
> here with the product blocks, or the same commits are applied to `luma-site-da` – to decide
> at approval.
>
> The doc's screenshots could not be read (only the text), so the two "Published site" items
> without a written answer are planned as "reproduce against the reference first".

## Status of each feedback item

| # | Item | Team said | What I found | Status |
|---|------|-----------|--------------|--------|
| P1 | Header font size | (no answer) | No note, no commit. | **Open** |
| P2 | No experience decisioning strip | "This is fixed" | Not verified; need screenshot to know which page/strip. | **Verify** |
| P3 | Keep text on one line | resolved | – | Verify |
| P4 | Page name "checkout (aem forms)" → "checkout" | resolved | `scripts/datalayer.js` now derives `page.name` from the path (`getPageNameFromPathname`). Line 250 still sets it from `document.title` first; confirm the path value wins on `/en/checkout-aem`. | Verify |
| P5 | DA Hero height = image height, space after text | resolved | Many Hero commits since (key-value experiments `9f4a2c1`…`43d95e5`). Re-check after those. | Verify |
| P6 | Button hover effect | resolved | – | Verify |
| A1 | Blank config file | removed | Needs DA check (content side). | Verify in DA |
| A2 | Fewer product categories than Luma mobile app | added new category | Published index has only 8 categories, all old: `gear`, `men/tops`, `men/bottoms`, `women/tops`, `women/bottoms`, `women/jackets`, `spring-collection`, `new-luma-yoga-collection`. No new category visible. | **Not live** |
| A3 | Tag prefix `luma:` not `lumaproducts:` | resolved | All 57 products, preview **and** live, still `lumaproducts:*`. | **Not done in content** |
| A4 | Separate tags (`luma:women`, `luma:bottom`), multi-select | resolved | Products still carry one combined tag (`lumaproducts:women/bottoms`). Code can't handle multiple tags yet (see C1). | **Not done** |
| A5 | Rename `damImageURL` → `image`; both upload + AEM Assets render | tested both | Product JSON (preview + live) still has `damImageURL`. `product-detail.js:171` reads `damImageURL.alt`. | **Not done** |
| A6 | Schema's latest updates not saved | resolved | Product docs still use `product-schema` with old fields → schema change either unsaved or docs not migrated. Root of A3–A5. | **Not done** |

Conclusion: the published-site items look mostly done and need a verification pass; the
authoring items (A2–A6) are **not** reflected in any product document. Saying "resolved" back to
the client today would be wrong.

## Plan

### Phase 1 – Schema & taxonomy (DA content, no code)
1. **Tags** (AEM tag taxonomy used by the DA tag picker):
   create namespace `luma`, with flat facet tags: `luma:women`, `luma:men`, `luma:gear`,
   `luma:tops`, `luma:bottoms`, `luma:jackets`, `luma:spring-collection`,
   `luma:new-luma-yoga-collection`, plus the extra categories from the Luma mobile app
   (A2 – list to be confirmed against the app instance). Retire `lumaproducts:*` after migration.
2. **Product schema** (`product-schema` in DA structured content):
   - rename field `damImageURL` → `image` (keep `src`/`alt` sub-fields);
   - `category` → array, multi-select, values from `luma:` namespace;
   - **save and confirm** the schema version (A6); export a copy into the repo
     (`docs/schemas/product-schema.json`) so future changes are reviewable.
3. **Remove the blank config** in DA (A1) – confirm which file; list `/.da/` and site root.

### Phase 2 – Migrate the 57 product documents (scripted, DA Admin API)
One-off script in `tools/` (or run locally, not shipped):
- read each doc under `/products-structured-content/**`;
- `damImageURL` → `image`;
- `lumaproducts:women/bottoms` → `["luma:women", "luma:bottoms"]` (split on `/`);
  `lumaproducts:gear` → `["luma:gear"]`;
- write back, preview, publish; dry-run diff first, back up originals.

### Phase 3 – Code changes in `luma-site-da` (feature branch)
- **C1 multi-tag filtering** – `blocks/category-products-lister/category-products-lister.js`
  `filterProducts`: split `p.category` (comma / newline) into a list; a product matches when
  it has **all** authored tags (so `luma:women` + `luma:bottoms` = women's bottoms). Accept old
  `parent/child` tags during the transition.
- **C2 category label** – `scripts/products.js` `formatCategory`: take a list, join labels
  (`Women / Bottoms`); update comments that cite `lumaproducts:`.
- **C3 image field** – `blocks/product-detail/product-detail.js:171` read
  `doc.image ?? doc.damImageURL` (both during migration); same for src. Test both image
  sources: DA upload (`./media_*.jpg`) and AEM Assets (absolute delivery URL).
- **C4 query index** – `helix-query.yaml` product index: check `category` selector returns
  all values once it is an array; check `imageAlt` selector (`#alt`) still matches after the
  rename. Re-index products after publish.
- **C5 header font size (P1)** – compare `blocks/header/header.css` sizes (nav items 18px,
  `--body-font-size-s`, `--heading-font-size-s`) with the reference site on desktop + mobile,
  set to measured values in the Luma theme override.
- **C6 decisioning strip (P2)** – get the screenshot/page from the client; check the
  Target/AJO offer container renders on that page.
- Mirror any shared Hero / datalayer fix into `secur-financial-da`.

### Phase 4 – Verify (both published and authoring)
- Product lister pages `/en/men-products`, `/en/women-products`, `/en/gear-products`,
  `/en/yoga-products` show the same products as before migration (count per page).
- Product detail page renders image + alt for one uploaded and one AEM Assets image.
- Datalayer `page.name` on `/en/checkout-aem` = `checkout`.
- Hero: no space below image, spacing after text; button hover; one-line text (P3–P6).
- `npm run lint`, PageSpeed on the feature preview URL.

### Phase 5 – Review & merge
PR from the feature branch to `main` with preview link
`https://<branch>--luma-site-da--harshal759.aem.page/en/women-products`; content migration
(Phase 2) runs after code is merged so old and new tags both work in between.

## Order & risk
Code first (accepts old **and** new tags/fields) → merge → schema + tag changes → migration →
re-index → remove old-tag fallback later. No step breaks the live site.

## Need from the client / team
- Screenshots or URLs for "Header font size" and "experience decisioning strip".
- The list of categories from the Luma mobile app.
- Confirmation who owns the AEM tag namespace (Harshal) and DA schema saves.
