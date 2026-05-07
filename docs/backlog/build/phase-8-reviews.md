# Phase 8 — Reviews

> **Goal:** Read and reply to customer reviews.
>
> **Depends on:** Phase 4 (reviews are scoped per store).
>
> **Unblocks:** nothing.

## Screens

| ID | Screen | Figma | Status |
|---|---|---|---|
| 1258:20332 | Reviews | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1258-20332) | ☐ |
| 1501:10320 | Reply to Reviews | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1501-10320) | ☐ |

## Tickets

### R8.1 — Reviews list
**Tasks**
- Replace [src/features/reviews/reviews-page.tsx](../../../src/features/reviews/reviews-page.tsx) (currently placeholder).
- Match `1258:20332`. Likely: aggregate rating header (avg, distribution by stars), filter by rating, list of reviews with reviewer, date, rating, text.
- TanStack Query: `GET /reviews`.

**Acceptance**
- Visual diff within 4px.
- Filter by rating (1–5 stars) updates results.

---

### R8.2 — Reply to a review
**Tasks**
- Match `1501:10320`. Likely an inline reply form or a dialog beneath each review.
- POST `/reviews/:id/reply` → on success, the reply appears under the review.

**Acceptance**
- A partner can post a reply once per review.
- The reply persists in the mock (handler keeps an in-memory map).
- Editing an existing reply works (if shown in the design).

---

## Definition of Done — Phase 8

- Reviews list and reply both work end-to-end against mocks.
- Visual parity with the two design frames.

## Delivered

_Add PR links here as tickets land._
