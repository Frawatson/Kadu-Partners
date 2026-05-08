# Phase 6 — Catalog (Scoped)

> **Goal:** Implement the catalog browse / management surface — list with filters & pagination, Add/Edit item modal with photo upload, and row-level delete.
>
> **Depends on:** Phase 4 (catalog is scoped to a store) + Phase 5 (KaduDialog primitive from PR-5B).
>
> **Unblocks:** nothing structurally; can run parallel with Phase 7.
>
> **Total effort:** ~12 hours, sliced into 2 PRs.

---

## Pre-flight discoveries

The original phase doc had three Figma frames all named "Catalog" with the same dimensions. After pulling them they decode as:

| Frame | Decoded as | Notes |
|---|---|---|
| `1080:1099` | **Catalog list page** | Header + "+ Add Product" CTA, toolbar (search · Category · Stock Status · Price Range · Bulk Upload), table with checkbox / photo / name / category / price / stock / stock-status pill / actions, pagination footer "Showing 21-40 of 237 entries · 1 2 3 … 8 9 10" |
| `1080:1457` | **Add/Edit Item modal — empty state** | Modal over the dimmed list page. Title "Add / Edit Item". Fields: Item name · Price · Stock · Category (dropdown) · Photos (Upload tile only). Footer: Cancel · Save (disabled because empty) |
| `1562:4657` | **Add/Edit Item modal — filled state** | Same modal with sample values ("PVC Water Pipe (1 inch, 3m)" / "$12.50" / "45" / "Plumbing Supplies") plus 2 photo thumbnails (each with X-remove). Save enabled. |

So variants 2 + 3 are two states of the SAME modal — empty vs filled — that's reachable by clicking "+ Add Product" or a row's edit pencil. PR-5B's `KaduDialog` primitive is the right host.

### ✅ Already in place

- **`/api/v1/catalog`** MSW handlers (list / create / update / delete) in [src/mocks/handlers/catalog.ts](../../../src/mocks/handlers/catalog.ts).
- **`mockItems`** fixture in [src/mocks/data/index.ts](../../../src/mocks/data/index.ts) — 6 items across 3 categories. Adequate to render the list; pagination will only show "1" (no need to inflate the fixture).
- **`mockCategories`** fixture (5 categories) + return shape `{ items, categories }`.
- **`CatalogItem` / `CatalogCategory` / `CreateItemPayload` / `UpdateItemPayload`** types in [src/types/catalog.ts](../../../src/types/catalog.ts).
- **`apiUpload` helper** with 90s timeout (PR-4B / closed L5) — reusable for catalog photo uploads.
- **`KaduDialog` + `KaduConfirmDialog`** (PR-5B / closed M10) — host the Add/Edit modal and the row-delete confirmation.
- **`StatusBadge`** pill style (PR-5A) — same pastel treatment we'll reuse for stock-status pills.
- **Sidebar route** `/catalog` already wired; current page is a placeholder.

### ❌ Real work

1. **List page** — replace placeholder with the design.
2. **Add/Edit modal** — single component covers both add + edit; pre-fills when editing.
3. **Photo upload** — multi-file, up to N (TBD; design shows 2 in filled state, no max stated).
4. **Delete row** — pencil/trash actions with confirmation dialog before deleting.
5. **MSW pagination** — current handler returns the whole array; needs `?page=&pageSize=` support to drive the design's pagination footer. Or render pagination but always show "1 of 1" until items exceed page size.
6. **Stock-status labels** — design uses short labels ("Active" green / "Low" orange / "Out" red). Current type uses `IN_STOCK` / `LOW_STOCK` / `OUT_OF_STOCK`. Map enum → display label without changing the type.

### 🤔 Decisions to make up front

1. **Modal field set** — design shows: name / price / stock / category / photos. Existing `CreateItemPayload` type also has `description?` + `sku?`. **Decision:** match the design (drop description + SKU from modal), keep them in the type for backwards compat. Flag for designer.
2. **Bulk Upload** button — out of scope for v1. Render disabled placeholder with a "coming soon" tooltip.
3. **Bulk-select via row checkboxes** — design shows checkboxes but no bulk-action toolbar. **Decision:** render the checkboxes for visual fidelity but keep them inert. Wire up a bulk-action toolbar in a follow-up phase if needed.
4. **Filters** (Category / Stock Status / Price Range) — phase 5 deferred similar buttons as visual placeholders. **Decision for v1:** make Category + Stock Status functional (client-side filter on the cached list); Price Range is harder (need a range picker UI), so render as a placeholder with a "coming soon" tooltip.
5. **URL state** — search + active filters + page in `?q=&category=&stock=&page=` so deep-links work and back/forward jumps to the right view. Pattern matches Orders' tabs from PR-5A.
6. **Pagination shape** — server-side via `?page=&pageSize=`. MSW handler slices `mockItems` and returns `{ items, categories, total, page, pageSize }`. Keep page size at 20 (matches design's "21-40 of 237" sample).
7. **"+ Add Product" button label** — the design uses **Product**, our types call them **Item**. Use "Product" in the user-facing copy and "item" in the code (matches `CatalogItem`).
8. **Photo upload max** — match Step-5 wizard precedent: 5 photos max. Use the same `apiUpload` + `/uploads/store-photo` mock endpoint, or add a sibling `/uploads/catalog-photo`. Cleaner: a generic `/uploads/photo` endpoint and rename the existing mock. Defer the rename to a future hygiene PR; reuse the existing endpoint for now.
9. **Delete confirmation copy** — destructive variant, "Delete this product?" + "This action can't be undone."
10. **Stock-status pill colours** — extend the existing palette: Active (green) reuses `IN_STOCK`, Low (orange) reuses `LOW_STOCK`, Out (red) reuses `OUT_OF_STOCK`. Add a separate `StockStatusBadge` rather than overloading `StatusBadge` (which is order-status-typed today).

---

## Cross-refs to audit backlog

This phase doesn't directly close any audit items. **L5** (api timeout for uploads) was closed in PR-4B; the catalog photo flow reuses `apiUpload`.

---

## Recommended PR sequencing

| PR | Tickets | Effort | Touches |
|---|---|---|---|
| **PR-6A** | C6.1 + C6.2 — List page + toolbar + table + pagination + empty state | ~6h | replace `catalog-page.tsx`, new `catalog-table.tsx` / `catalog-toolbar.tsx` / `stock-status-badge.tsx`, MSW handler pagination, fixture cleanup, tests |
| **PR-6B** | C6.3 + C6.4 — Add/Edit modal + photo upload + delete confirm | ~6h | new `add-edit-product-dialog.tsx`, KaduConfirmDialog wiring, mutations, optimistic cache updates, tests |

PR-6A first — it's the user's primary entry into Catalog and is read-only safe. PR-6B builds the write path on top.

---

## Tickets — concrete scope

### C6.1 — Stock-status badge + status-label mapping [PR-6A]
**Why:** the design uses Active / Low / Out labels in coloured pills, separate from the order-status `StatusBadge`. Extracting it now keeps the table clean.

**Concrete changes**
- New `src/components/ui/stock-status-badge.tsx`:
  - Maps `StockStatus` → short label + colour pair:
    - `IN_STOCK` → "Active" + green pastel pill
    - `LOW_STOCK` → "Low" + orange pastel pill
    - `OUT_OF_STOCK` → "Out" + red pastel pill
  - Same pill geometry as `StatusBadge` (`rounded-full px-2.5 py-0.5 font-geist text-[12px] font-medium`).
- Tiny vitest spec covering all three states.

**Acceptance**
- Visual diff vs Figma swatches within ~4px.
- Three vitest specs pass.

**Effort:** ~30min.

---

### C6.2 — Catalog list page [PR-6A]
**Why:** the partner's main entry into Catalog. Frame `1080:1099`.

**Concrete changes**
- Replace [src/features/catalog/catalog-page.tsx](../../../src/features/catalog/catalog-page.tsx).
- Layout:
  - Header: "Catalog" + subtitle + "+ Add Product" CTA (right, navy filled, opens the C6.3 modal — for PR-6A render as a no-op placeholder).
  - Toolbar: search input (functional, client-side over loaded page), Category dropdown (functional, filters by `categoryId`), Stock Status dropdown (functional, filters by `stockStatus`), Price Range button (visual placeholder, `disabled aria-disabled`), "Bulk Upload" outline button (visual placeholder).
  - Table:
    - Columns: leading checkbox (inert) / PHOTO (40px square thumb) / NAME / CATEGORY / PRICE / STOCK / STOCK STATUS / ACTIONS (edit pencil + trash icon).
    - Hover row treatment matches Orders table.
    - Empty cell for missing photo: same package icon used in `OrderItemsTable`.
  - Pagination footer: "Showing N-M of T entries" + numbered pager (Prev · 1 2 3 … last · Next).
- New components under `src/features/catalog/components/`:
  - `catalog-toolbar.tsx`
  - `catalog-table.tsx` (with row + thumbnail subcomponent)
  - `pagination.tsx` (reusable — no other consumer yet, but small enough)
- URL state via `useSearchParams`: `?q=&category=&stock=&page=`. Pattern matches Orders.
- Edit/trash actions are wired to no-op handlers in PR-6A; PR-6B fills them in.

**Acceptance**
- Visual diff vs `1080:1099` within ~4px.
- Search + Category + Stock filters update the URL and the visible rows.
- Page navigation updates the URL and refetches.
- All 4 toolbar widgets render in the design's order.

**Effort:** ~3.5h.

---

### C6.3 — MSW handler pagination [PR-6A]
**Why:** the list page asks for paginated data; mock currently returns everything.

**Concrete changes**
- Update GET `/api/v1/catalog` to read `?page=` (1-indexed) + `?pageSize=` (default 20).
- Filter on `?categoryId=` + `?stockStatus=` server-side too (the page does client-side filtering on the cached page; the server filter mirrors the eventual real backend so the seam is correct).
- Response shape: `{ items, categories, total, page, pageSize }`.
- Update `CatalogList` type to match.

**Acceptance**
- A request with `?page=2&pageSize=2` returns items 3–4 + correct total.
- Existing tests (if any) stay green.

**Effort:** ~1h.

---

### C6.4 — Empty state [PR-6A]
**Why:** if a partner has no items yet, show an inviting CTA rather than an empty table.

**Concrete changes**
- When the API returns `items: []` AND no filter is active, render `<EmptyState>` with title "No products yet", description "Add your first product to start selling.", and a single CTA "+ Add Product" (opens the modal in PR-6B; no-op placeholder in PR-6A).
- When the list is empty due to active filters, render the existing "no matching items" treatment (mirrors Orders empty state).

**Acceptance**
- Mock returning empty list (e.g. `?empty=1` flag added to handler) renders the friendly empty state.
- Empty filter state shows distinct "no matches" copy.

**Effort:** ~30min.

---

### C6.5 — Add / Edit Product modal [PR-6B]
**Why:** the partner needs to create + edit products. Frames `1080:1457` (empty) + `1562:4657` (filled).

**Concrete changes**
- New `src/features/catalog/components/add-edit-product-dialog.tsx` built on `KaduDialog`.
- Single component opened in two modes:
  - **Add**: empty fields, header "Add Product".
  - **Edit**: pre-filled with the item being edited, header "Edit Product". (Designer copy says "Add / Edit Item"; we'll use the mode-specific title.)
- Fields per design: Item name (text), Price (currency-formatted text input), Stock (number), Category (KaduPillSelect over `mockCategories`), Photos (multi-upload tile + thumbnails with X-remove).
- Field set explicitly matches design — drop `description` + `sku` from the form even though the type carries them. Comment notes the omission for future designer review.
- Validation: name + category + price ≥ 0 + stock ≥ 0 required. Save button disabled until valid.
- Submit:
  - Add → POST `/api/v1/catalog` with `CreateItemPayload`.
  - Edit → PATCH `/api/v1/catalog/:id` with the diff.
  - On success: `queryClient.invalidateQueries({ queryKey: ["catalog"] })` and close the modal.
- Photo handling:
  - Reuses the wizard Step-5 photo pattern: `apiUpload` per file, max 5 photos, 5MB each, image/* MIME guard, in-flight cancel + unmount cleanup of object URLs.
  - PR-4B's `dismissedRef` pattern carries over.
  - Keep using `/uploads/store-photo` mock for now — flag in a TODO comment that the eventual rename to a generic `/uploads/photo` is hygiene work.

**Acceptance**
- "+ Add Product" opens the modal in add mode with empty fields.
- Row pencil opens the modal in edit mode pre-filled with that item.
- Submitting Add → row appears at the top of the list (or after a refetch).
- Submitting Edit → row updates in place.
- Cancel discards local edits.
- Visual diff vs `1080:1457` (empty) + `1562:4657` (filled) within ~4px.

**Effort:** ~4h.

---

### C6.6 — Delete row + confirmation [PR-6B]
**Why:** the trash icon in the actions column needs a destructive confirm before firing DELETE.

**Concrete changes**
- Trash button on each row opens a `KaduConfirmDialog` (destructive variant) with title "Delete this product?" + body "This will remove the product from your catalog. This action cannot be undone."
- On confirm → DELETE `/api/v1/catalog/:id` → invalidate `["catalog"]`.
- Update the MSW DELETE handler to actually remove from `mockItems` (currently 204s but doesn't mutate the array — same pattern as the orders handlers were before PR-5B reconcile).

**Acceptance**
- Confirm deletes the row from the list.
- Cancel closes the dialog without firing the request.
- After delete, the list refetches and the row is gone.

**Effort:** ~1h.

---

### C6.7 — Tests [PR-6A + PR-6B]
**Tasks**
- PR-6A: `stock-status-badge.test.tsx` (3 states), `catalog-table.test.tsx` (rows render, empty state, hover), `catalog-page.test.tsx` integration (loads, search filters, category filter, pagination changes URL + reflows).
- PR-6B: `add-edit-product-dialog.test.tsx` — add path POSTs and closes; edit path PATCHes the right id; validation disables Save; photo upload appends to the local list.
- Snapshot/restore `mockItems` between specs (matches Orders pattern).

---

## Risks & unknowns

1. **Description + SKU omission from modal** — designer may want them. Easy to add in a follow-up PR; the type already has them.
2. **Bulk-select toolbar** — design shows checkboxes with no toolbar; could be a missing frame. Render checkboxes inert and revisit when designer confirms.
3. **Bulk Upload** — entirely undefined. Disabled placeholder.
4. **Price Range filter** — needs a range UI (two sliders / two inputs / dropdown of buckets?). Disabled placeholder until designer specs the control.
5. **Server-side pagination vs client-side** — MSW returns paginated payload, but in practice with 6 fixture items the page always shows "1 of 1". Both approaches will work against the real backend; we ship the seam (server-side) so swapping is free.
6. **Photo-upload endpoint naming** — using `/uploads/store-photo` for catalog photos is a slight smell. Note in code; rename is hygiene.
7. **Stock-status display vs item-status (`ACTIVE`/`DISABLED`)** — design conflates them under "Active" badge. We treat them as two distinct fields; the badge column shows STOCK status, and DISABLED items are filtered separately if/when the design adds that affordance. Flag.
8. **Empty fixture** — the existing `mockItems` (6) covers basic browsing. To exercise pagination visually we'd inflate to 30+. **Decision:** keep at 6 for now and let the pager render only "1". Designer-question if they want a richer fixture.

---

## Designer questions to raise

1. Modal omits description + SKU. Is that intentional, or should we add them?
2. Bulk-select checkboxes have no associated bulk-action toolbar in the frames. Drop them, or is there a missing frame?
3. "Bulk Upload" button — what flow does it open? CSV import?
4. Price Range filter — what's the desired UI (slider, two inputs, predefined buckets)?
5. Modal subtitle copy "Set up the basic details for your new task." reads like a template/placeholder. Confirm the intended copy.
6. Are item images user-uploaded only, or is there a stock-image picker?
7. Per-item disable/enable toggle (`ItemStatus = "ACTIVE" | "DISABLED"`) — surface anywhere in the design?

---

## Definition of Done — Phase 6

- A partner can: list / search / filter / paginate / add / edit / delete catalog items end-to-end, all mocked.
- All three Figma frames implemented within ~4px.
- `npm run lint`, `npm test`, `npm run test:coverage`, `npm run build` all green.

## Delivered

_Add PR links here as tickets land._

- [x] PR-6A — List page + toolbar + pagination + empty state (C6.1–C6.4)
- [x] PR-6B — Add/Edit modal + photo upload + delete (C6.5–C6.6) — Phase 6 complete
