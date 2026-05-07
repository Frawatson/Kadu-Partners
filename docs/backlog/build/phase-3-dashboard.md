# Phase 3 — Dashboard

> **Goal:** Replace the dashboard placeholder with the designed home screen, including the empty state for partners with no data yet.
>
> **Depends on:** Phase 2 (a real authenticated partner exists).
>
> **Unblocks:** Phase 4 (the dashboard's "Add new store" CTA jumps into the wizard).

## Cross-refs to audit backlog

- [M3 — Topbar search](../medium.md#m3) and [M4 — Notification bell](../medium.md#m4) — pull design context for the dashboard frame to confirm whether they're real features. Decide here, once.
- [H5 — Layout remounts the boundary on every route change](../high.md#h5) — once the dashboard has real local state (filters, time range), this becomes a real bug. Address now.

## Screens

| ID | Screen | Figma | Status |
|---|---|---|---|
| 1080:711 | Dashboard | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1080-711) | ☐ |
| 1258:19101 | Dashboard - Empty | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1258-19101) | ☐ |

## Tickets

### D3.1 — Pull dashboard design context
**Tasks**
- Run `get_design_context` on `1080:711` (the loaded Dashboard) and `1258:19101` (the empty state).
- Document in this file (under "Notes") the actual content blocks: typically KPIs, recent orders, charts, etc.
- From the Notes, decompose into reusable components (`<KpiCard>`, `<ActivityFeed>`, `<RevenueChart>` if a chart exists).

**Acceptance**
- This file's "Notes" section is updated with the real component breakdown before D3.2 starts.

---

### D3.2 — Build Dashboard (loaded state)
**Tasks**
- Replace [src/features/dashboard/dashboard-page.tsx](../../../src/features/dashboard/dashboard-page.tsx) (currently a placeholder).
- Build the layout to match the Figma frame.
- Wire to `GET /dashboard/summary` (mock returns realistic numbers).
- Use TanStack Query with a 30s stale time.
- Loading skeleton should preserve layout (same heights as filled state).

**Acceptance**
- Visual diff against `1080:711` is within 4px.
- Slow-network simulation shows skeletons, not layout shift.

**Notes**
- Update with the real component list after D3.1.

---

### D3.3 — Build Dashboard empty state
**Tasks**
- When `GET /dashboard/summary` returns the zero-state shape (or an empty array of orders / 0 stores), render the empty-state design from `1258:19101`.
- Primary CTA: "Add your first store" → navigates to `/stores/new` (route created in Phase 4, so guard with a TODO if Phase 4 hasn't landed).

**Acceptance**
- Forcing the mock to return empty state renders the empty design.
- CTA links navigate.

---

### D3.4 — Resolve topbar search & notifications (M3, M4)
**Tasks**
- Confirm from the dashboard design whether search and notification bell are present.
- If yes:
  - Implement search with debounced TanStack Query against `/orders?q=...` (orders is the documented target).
  - Wire bell to a `/notifications` panel or hide until Phase 9.
- If no: remove from the topbar in [src/layouts/partners-layout.tsx](../../../src/layouts/partners-layout.tsx).

**Acceptance**
- Either the topbar elements work end-to-end or they're gone.
- M3, M4 are closed.

---

### D3.5 — Address H5 (boundary remount) before adding stateful pages
**Tasks**
- In [src/layouts/partners-layout.tsx](../../../src/layouts/partners-layout.tsx), remove `key={location.pathname}` from `<PageErrorBoundary>`.
- Add a `useEffect(() => boundary.reset(), [pathname])` inside the boundary itself.

**Acceptance**
- A throwing child that's been recovered from doesn't lose sibling component state on the next nav.
- A new error after a route change still recovers.

---

## Definition of Done — Phase 3

- Dashboard loaded and empty states implemented and routed to from login.
- Topbar feature decision (M3, M4) is final.
- Layout boundary stops nuking child state.
- Phase 4 can start.

## Delivered

_Add PR links here as tickets land._
