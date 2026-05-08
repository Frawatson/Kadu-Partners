# Phase 5 — Orders

> **Goal:** Implement the orders workflow — list (with four lifecycle tabs), order detail (multiple states), pickup confirmation, contractor return requests, and item removal.
>
> **Depends on:** Phase 4 (orders are scoped to a store).
>
> **Unblocks:** nothing structurally; can run parallel with Phases 6/7.

## Cross-refs to audit backlog

- [M9 — `ReturnsPage` exists but is unrouted](../medium.md#m9) — **resolved by deletion.** Returns is the third tab inside Orders, not a separate route.
- [M10 — `ConfirmDialog` is not a real dialog](../medium.md#m10) — Confirm Pickup is the first real consumer; build the proper Radix-based dialog here.

## Screens

### Orders list (4 tabs)
| ID | Screen | Figma | Status |
|---|---|---|---|
| 1254:1525 | Orders - Active | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1254-1525) | ☐ |
| 1258:8808 | Orders - Picked up | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1258-8808) | ☐ |
| 1258:9424 | Orders - Returns | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1258-9424) | ☐ |
| 1258:9909 | Orders - Cancelled | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1258-9909) | ☐ |

### Order detail variants
| ID | Screen | Figma | Status |
|---|---|---|---|
| 1258:10664 | Order Detail Page | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1258-10664) | ☐ |
| 1562:2973 | Order Detail - Confirming Items | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1562-2973) | ☐ |
| 1258:18777 | Order Detail - Contractor Requested Return | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1258-18777) | ☐ |

### Pickup + return + removal flows
| ID | Screen | Figma | Status |
|---|---|---|---|
| 1258:12932 | Confirm Pickup (modal/screen) | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1258-12932) | ☐ |
| 1258:14082 | Pickup Confirmed (success) | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1258-14082) | ☐ |
| 1258:16857 | Item Removal Request | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1258-16857) | ☐ |

## Tickets

### O5.1 — Delete the standalone Returns page (M9)
**Tasks**
- Delete [src/features/returns/returns-page.tsx](../../../src/features/returns/returns-page.tsx).
- Remove any references in [src/routes/index.tsx](../../../src/routes/index.tsx) (it currently isn't routed; just confirm).
- Update the original audit backlog entry M9 to point to this PR.

**Acceptance**
- `grep -r "ReturnsPage" src/` returns nothing.

---

### O5.2 — Build a real dialog primitive (M10)
**Tasks**
- Re-add `radix-ui` (or specifically `@radix-ui/react-dialog`) — Phase 0 removed it as unused; this is its first real use.
- Build `<KaduDialog>` wrapper at `src/components/ui/kadu-dialog.tsx`:
  - Wraps `Dialog.Root` / `Dialog.Trigger` / `Dialog.Portal` / `Dialog.Overlay` / `Dialog.Content` / `Dialog.Title` / `Dialog.Description` / `Dialog.Close`.
  - Styling: pill-rounded surface, `bg-kadu-bg`, scrim with 40% opacity overlay.
  - Variants: `default`, `destructive` (red CTA).
- Replace the existing fake `ConfirmDialog` in [src/components/ui.tsx](../../../src/components/ui.tsx) with `<KaduDialog>` + a thin `<KaduConfirmDialog>` wrapper that takes `title`, `description`, `confirmLabel`, `onConfirm`.

**Acceptance**
- axe-core reports no violations on the dialog.
- Tab is trapped; Escape closes; focus returns to the trigger.

---

### O5.3 — Orders list shell with tabs
**Tasks**
- Replace [src/features/orders/orders-page.tsx](../../../src/features/orders/orders-page.tsx) (currently placeholder) with the design.
- Tabs: Active / Picked up / Returns / Cancelled. Use Radix `Tabs` (re-add as needed).
- Each tab fetches `GET /orders?status=<tab>` via TanStack Query, with shared filters (search, date range — confirm what's in design).
- Render an order row component shared across all four tabs (likely the same row with a different status pill).
- Empty states per tab — pull design context if shown explicitly.

**Acceptance**
- All four tabs render with mocked data.
- Switching tabs is instant after first fetch (cache-first).
- Visual diff against each frame within 4px.

---

### O5.4 — Order detail (default state)
**Tasks**
- Route: `/orders/:id`.
- Fetch `GET /orders/:id`. Show:
  - Header (order number, status pill, customer info).
  - Items list with quantities.
  - Totals breakdown.
  - Action buttons that switch by status (Confirm Pickup, Cancel, etc.).
- Match frame `1258:10664`.

**Acceptance**
- Visual diff within 4px.
- Status-based CTA visibility is correct.

---

### O5.5 — Order detail: Confirming Items
**Tasks**
- The "Confirming Items" variant (`1562:2973`) shows the partner picking which items to confirm before pickup.
- Add per-item checkboxes / quantity confirmation.
- "Confirm" CTA opens the Confirm Pickup dialog (O5.6).

**Acceptance**
- A partner can mark items as confirmed before triggering pickup.
- Submitting `POST /orders/:id/confirm-items` updates state.

---

### O5.6 — Confirm Pickup dialog + success
**Tasks**
- Confirm Pickup screen `1258:12932` is a modal (likely) — implement as `<KaduConfirmDialog>` from O5.2.
- On confirm: `POST /orders/:id/confirm-pickup` → on success render the "Pickup Confirmed" success state from `1258:14082` (in-page, not a separate route).
- The README's note that this action is "immutable, requires strong confirm" applies here — copy must be unambiguous.

**Acceptance**
- Confirm pickup is gated by the dialog.
- Success state renders without a route change.
- Back/forward in browser doesn't allow re-confirming.

---

### O5.7 — Contractor Requested Return
**Tasks**
- Frame `1258:18777` is the order detail when the contractor has filed a return request.
- Render the request panel: items requested, photos (if attached), contractor's reason.
- Approve/Reject CTAs → `POST /orders/:id/return-request/{approve|reject}`.

**Acceptance**
- A contractor-return state from the mock renders this view.
- Approving/rejecting updates the order status.

---

### O5.8 — Item Removal Request
**Tasks**
- Frame `1258:16857`. Likely a modal/sheet where the partner requests removal of an item from an order.
- Pull design context to confirm the exact fields (reason, quantity, photo evidence).
- Submit posts to `/orders/:id/item-removal-request`.

**Acceptance**
- The form validates and submits.
- The order detail page shows a "Pending removal request" state after submit.

---

## Definition of Done — Phase 5

- All 12 Figma frames are implemented and routed.
- M9 and M10 are closed.
- A partner can: see active orders → drill in → confirm items → confirm pickup → see success; review a contractor return request; submit an item removal request.

## Recommended PR sequencing

Sliced into three PRs to keep each landable:

| PR | Tickets | Effort | Touches |
|---|---|---|---|
| **PR-5A** | O5.1 + O5.3 — Cleanup + Orders list shell | ~4h | delete `returns/`, new `orders-page.tsx`, tabs/toolbar/table components, placeholder `order-detail-page.tsx`, tests |
| **PR-5B** | O5.2 + O5.4 + O5.5 + O5.6 — Dialog primitive + Order detail (default + confirming) + Pickup flow | ~8h | re-add `@radix-ui/react-dialog`, `kadu-dialog.tsx`, full order detail page, confirm-pickup dialog + success state |
| **PR-5C** | O5.7 + O5.8 — Returns + item removal | ~5h | contractor-return panel, item-removal modal, MSW handler updates |

## Delivered

- [x] PR-5A — Orders list (shell + 4 tabs + table) + cleanup (M9 closed)
- [x] PR-5B — Dialog primitive + order detail + pickup flow (M10 closed)
- [x] PR-5C — Returns + item removal review
