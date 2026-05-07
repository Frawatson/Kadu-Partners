# Phase 6 — Catalog

> **Goal:** Implement the catalog browse / management screens.
>
> **Depends on:** Phase 4 (catalog is scoped to a store).
>
> **Unblocks:** nothing structurally; can run parallel with Phases 5/7.

## Cross-refs to audit backlog

- [L5 — API client timeout hardcoded at 15s](../low.md#l5) — already addressed in Phase 4 (Step 5: Photos). If not, address here for catalog photo uploads.

## Screens

| ID | Screen | Figma | Status |
|---|---|---|---|
| 1080:1099 | Catalog (variant 1) | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1080-1099) | ☐ |
| 1080:1457 | Catalog (variant 2) | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1080-1457) | ☐ |
| 1562:4657 | Catalog (variant 3) | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1562-4657) | ☐ |

> **Designer question:** all three frames are named simply "Catalog" with identical 1440×995 dimensions. Likely they're different states (empty / browsing / item-edit-open?) but the names don't disambiguate. Pull design context for each at the start of this phase to decode them.

## Tickets

### C6.1 — Identify the three Catalog variants
**Tasks**
- Run `get_design_context` for all three frame IDs.
- Compare the rendered screenshots and write a one-line description of each in this file's "Notes" section.
- If a designer review is faster, ask before starting code.

**Acceptance**
- This file's "Notes" section has unambiguous labels for each variant before C6.2 starts.

---

### C6.2 — Catalog list / browse
**Tasks**
- Replace [src/features/catalog/catalog-page.tsx](../../../src/features/catalog/catalog-page.tsx) (currently placeholder).
- List of catalog items: image thumbnail, name, SKU, price, stock, status pill.
- Filters: search, category, status.
- "Add item" CTA in the toolbar.
- TanStack Query against `GET /catalog`.

**Acceptance**
- Visual diff against the "browse" variant is within 4px.
- Filters update the URL search params.

---

### C6.3 — Item add / edit
**Tasks**
- If the design includes an in-page modal/drawer for adding/editing a catalog item, build it as a dialog using the `<KaduDialog>` from Phase 5.
- Fields: name, description, SKU, price, photos (multi-upload), stock, category.
- POST `/catalog` for new, PATCH `/catalog/:id` for edit.

**Acceptance**
- A new item appears in the list immediately after submit (optimistic update or invalidation).
- Editing an existing item pre-fills the form.

---

### C6.4 — Empty state
**Tasks**
- If one of the three variants is the empty state, render it when the API returns zero items.
- Primary CTA: "Add your first item".

**Acceptance**
- Mock returning empty list renders the empty design.

---

## Definition of Done — Phase 6

- All three Catalog frames are implemented (after disambiguation).
- A partner can list, search, add, edit, and remove catalog items, all mocked.

## Delivered

_Add PR links here as tickets land._
