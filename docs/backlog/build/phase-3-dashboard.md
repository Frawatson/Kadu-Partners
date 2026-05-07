# Phase 3 — Dashboard (Scoped)

> **Goal:** Replace the dashboard placeholder with the designed home screen — setup banner, KPI cards, revenue chart, low-stock alerts, and recent orders — plus the topbar redesign + per-section empty states.
>
> **Depends on:** Phase 2 (an authenticated, onboarded partner exists).
>
> **Unblocks:** Phase 4 (the dashboard's "Complete Setup" CTA + low-stock "Update" links jump into store/catalog flows).
>
> **Total effort:** ~20 hours, sliced into 3 independently reviewable PRs.

---

## Pre-flight discoveries

The dashboard is materially larger than the original phase plan suggested. Pulling Figma frames `1080:711` (filled) and `1258:19101` (empty) reveals several departures from prior assumptions.

### ✅ Already in place

- **Dashboard MSW handler stub** ([src/mocks/handlers/dashboard.ts](../../../src/mocks/handlers/dashboard.ts)) returns a `DashboardSummary` shape from PR-0c. Shape is wrong, but the route exists.
- **`mockOrders` and `mockWallet`** fixtures exist in [src/mocks/data/index.ts](../../../src/mocks/data/index.ts).
- **`partners-layout.tsx`** has a working sidebar + topbar shell. Sidebar styling is close enough to the design.

### ❌ Real work — and several surprises

1. **Topbar is wrong.** Today: search input + notification bell + initial-letter avatar. Design: **store-switcher button** (icon + name + chevron) on the left, notification bell + avatar icon-button on the right. **No search input anywhere on the dashboard.** This finally closes audit M3 (search) — by deletion. Audit M4 (bell) stays as an open question (icon present, no panel).
2. **`Locations` sidebar item RETURNS.** PR-0b removed it because I thought multi-location lived inside Shop Profile. The design's sidebar in the dashboard frame **clearly includes a separate `Locations` nav item** between Shop Profile and Reviews. That contradicts the Phase 0 decision. Need to add it back, plus a `/locations` placeholder until Phase 4 fills it. (The topbar store-switcher is a separate thing — both exist.)
3. **Sidebar active-state colour is wrong.** Current code uses `text-[#292929]` for active item; design uses `text-[#01132b]` (`kadu-navy` / `kadu-text`). Inactive uses `text-[#7a7a7a]` (`kadu-description` from PR-0b) which matches.
4. **Fonts: design uses "Inter Display"** for the 32px KPI numbers. We have `Inter Variable` (`font-inter`) from PR-0b. Inter Variable scales fine at display sizes, so use it; don't add a third Inter sub-family.
5. **Empty state is per-section, not whole-page.** The original phase plan imagined a "Dashboard - Empty" rendered as one alternative page with a single CTA. Reality: setup banner + KPI cards + chart container + lists are all *always* rendered; only the chart / list / table BODY swaps for a per-section "Beach illustration + No X! + description" placeholder when there's no data. So D3.3 isn't a separate page — it's empty handling embedded in each section component.
6. **Setup banner is a real component.** Heading "Complete your shop setup", `20%` progress bar (orange `#e97007`), 4-step checklist (`Profile`, `Hours`, `Photos`, `Catalog Item`), `Complete Setup` CTA. Shown until `setupProgress.percentComplete === 100`. Banner is part of *both* loaded and empty states.
7. **Revenue Trend uses a line chart.** The design has X labels Mon–Sun, Y labels `$0/$1K/$2K/$5K/$10K`, dot tooltip showing `$1K · +13%`, and a 7-day / 30-day range toggle. **Recharts was removed in PR-0a as unused; needs re-adding.** Empty state replaces the chart with a centred "Beach + No Revenue Trends!" block.
8. **Recent Orders is a TABLE, not an activity feed.** 6 columns: checkbox, ORDER ref, CONTRACTOR (avatar + name + email), ITEMS (name ×qty + "+N more"), TOTAL, STATUS, DATE. Header row tinted `#eff1f3`. No pagination — just a centred outline `View All` button below.
9. **Low Stock Alerts** is a list (4 rows), each with product name + red "Only N left" + outline `Update` button. Same per-section empty state (Beach + "No Alerts for now!").
10. **Dashboard MSW handler shape is wrong.** Current shape (`{ kpis: {activeOrders, pendingPayouts, rating, totalEarned}, recentOrders }`) doesn't match design needs. New shape (rewrite in PR-3A) covers setup progress, 4 KPIs (pending orders / today's revenue + change% / low-stock count / rating + review count), revenue trend (range + points), low-stock list, recent-orders rows.
11. **`H5` (boundary remount)** — Phase 3 introduces real local state (revenue range toggle, table row selection). Time to fix.

### 🤔 Decisions to make up front

1. **Topbar store-switcher behaviour** — for Phase 3, render the active store name + chevron but make the dropdown a stub (no menu opens). Phase 4 (S4.9, multi-location dropdown) wires the actual switching.
2. **Notification bell** — icon button present in design but no panel exists. **Decision:** keep the icon, no badge/panel; click opens a stub or no-ops. Re-evaluate when Phase 9 (Settings → Notifications) lands. Closes audit M4 as "icon-only stub".
3. **Search input** — gone. Audit M3 closed by deletion.
4. **Locations sidebar item** — restored. Add `/locations` placeholder route (Phase 4 builds the real page). Updates the Phase 4 plan accordingly (S4.9 ships under Shop Profile / topbar dropdown; the standalone `/locations` page remains a placeholder).
5. **Setup banner visibility** — render when `partner.setupProgress.percentComplete < 100`. The 4 checklist items in the design are `Profile`, `Hours`, `Photos`, `Catalog Item` — map to `setupProgress.{profileComplete, …}` (note: existing type doesn't have an `hoursComplete` field; it has `profileComplete`, `photosUploaded`, `catalogHasItems`, `payoutMethodSet`). Map best-fit; flag for designer.
6. **Recharts re-add** — `npm install recharts`. We removed it in PR-0a. Re-adding here.
7. **Empty illustration ("Beach" SVG)** — drop into `public/illustrations/empty-beach.svg`. Inline-rendered until checked in.
8. **KPI #2 sub-label** ("+15%" green text) — design says "Today's revenue" / "+15%" without baseline. **Decision:** treat as "+vs yesterday"; backend will return `todaysRevenueChangePct`. If 0 or absent, hide the percentage. Document.
9. **H5 fix landing** — embed in PR-3A (whole-layout PR). After this, the boundary stays mounted across nav and resets via `useEffect` in the boundary component.
10. **Dashboard handler stale time** — TanStack Query default 30s `staleTime` (set in Phase 0c's query-client). No per-query override needed.

---

## Cross-refs to audit backlog

This phase resolves or directly touches:

- [M3 — Topbar search noise](../medium.md#m3) — closed by deletion (search isn't in design).
- [M4 — Notification bell red-dot](../medium.md#m4) — partial. Bell stays as an icon button; the always-on red dot is gone (no badge in design). Full notification panel deferred to Phase 9.
- [H5 — Layout remounts the error boundary](../high.md#h5) — fix lands in PR-3A as we're touching the layout.
- [L8 — `tw-animate-css` unused](../low.md#l8) — already closed in PR-0a; non-issue.

(The other audit items affecting auth code were closed in earlier phases.)

---

## Recommended PR sequencing

Phase 3 splits into **3 PRs**. Each builds on the previous but is independently mergeable.

| PR | Tickets | Effort | Touches |
|---|---|---|---|
| **PR-3A** | D3.1, D3.2, D3.3, D3.4 — layout overhaul + dashboard handler reshape + skeleton page | ~5h | `partners-layout.tsx`, `routes/index.tsx`, `mocks/handlers/dashboard.ts`, restored `locations-page.tsx`, `dashboard-page.tsx` (skeleton with placeholder for sections that PR-3B/C fill in) |
| **PR-3B** | D3.5, D3.6, D3.7 — setup banner + 4 KPI cards + recent orders table | ~7h | new `<SetupBanner>`, `<KpiCard>`, `<RecentOrdersTable>`, `<EmptyState>`, dashboard-page wires them in |
| **PR-3C** | D3.8, D3.9, D3.10 — revenue chart (Recharts) + low-stock alerts + e2e | ~7h | re-add `recharts` dep, new `<RevenueTrendCard>`, `<LowStockAlertsCard>`, `e2e/dashboard.spec.ts`, axe scan |

PR-3A first because every later piece sits on the new layout and handler shape. PR-3B before PR-3C because the simpler text-rendering sections (banner, KPIs, table) verify the data plumbing works before the chart re-introduces a heavy dep.

---

## Tickets — concrete scope

### D3.1 — Topbar redesign + sidebar tidy [PR-3A]
**Concrete changes**
- In [src/layouts/partners-layout.tsx](../../../src/layouts/partners-layout.tsx):
  - **Remove** the search `<input>` and its surrounding container (audit M3 closed).
  - **Remove** the always-on red dot on the bell.
  - **Replace** the top-bar with a 72px-tall white bar containing:
    - Left: a `<button>` styled as the design's store-switcher — `store-04` icon (use lucide `Store` until HugeIcons land), partner business name (or active location), chevron, `border-[#e7e7e7]`, `rounded-[8px]`. Click opens nothing for now (Phase 4 wires the menu).
    - Right: notification bell icon-button (40×40, `rounded-[8px]`), avatar icon-button (40×40, `rounded-[8px]` — use partner initials in the existing circle or a generic `User` icon).
  - **Update sidebar active-state** colour from `text-[#292929]` to `text-kadu-text`. Inactive stays `text-kadu-description`.
  - **Restore `Locations`** in `navItems`. Add to the `Operations` section between `Shop Profile` and `Reviews`. Icon: lucide `MapPin`.

**Acceptance**
- Topbar visual diff vs `1080:712` is within ~4px.
- Sidebar nav has 8 items including Locations.
- No search input or red bell-dot in the DOM.

**Effort:** ~1.5h.

---

### D3.2 — Reinstate `/locations` route + placeholder page [PR-3A]
**Concrete changes**
- New file `src/features/locations/locations-page.tsx` — shallow placeholder using `<PlaceholderPage>` (same as before its removal in PR-0b).
- In [src/routes/index.tsx](../../../src/routes/index.tsx), add `<Route path="/locations" element={<LocationsPage />} />` inside the partners-layout group.
- **Update [docs/backlog/build/phase-4-stores.md](phase-4-stores.md)** to note that the standalone `/locations` page is a real route now and Phase 4's S4.9 (Multi-Location dropdown) is in addition, not replacement.
- Update README's routes table to add `/locations` back.

**Acceptance**
- `/locations` renders the placeholder.
- Phase 4 plan reflects the dual-existence (sidebar Locations + topbar store-switcher).

**Effort:** ~30min.

---

### D3.3 — Reshape the dashboard MSW handler [PR-3A]
**Concrete changes**
- Rewrite [src/mocks/handlers/dashboard.ts](../../../src/mocks/handlers/dashboard.ts) to return a richer shape:
  ```ts
  interface DashboardSummary {
    setup: {
      percentComplete: number;
      items: { key: "profile" | "hours" | "photos" | "catalog"; label: string; done: boolean }[];
    };
    kpis: {
      pendingOrders: number;
      todaysRevenue: number;          // cents
      todaysRevenueChangePct: number | null; // null = hide
      lowStockItems: number;
      rating: number;                 // 0–5
      reviewCount: number;
    };
    revenueTrend: {
      range: "7d" | "30d";
      points: { date: string; value: number }[]; // value in cents
    };
    lowStockAlerts: {
      itemId: string;
      name: string;
      quantityRemaining: number;
    }[];
    recentOrders: MaterialsOrder[]; // existing type, top 4
  }
  ```
- Add a `?empty=1` query param the handler honours: when present, returns zero-state (empty arrays + zero KPIs + 20% setup) so the e2e can exercise per-section empty states without mutating module state.
- Derive `setup.items` from `mockPartner.setupProgress` for the "loaded" partner; for the non-onboarded variant, all four `done: false`.

**Acceptance**
- `GET /api/v1/dashboard/summary` returns the new shape with realistic values.
- `GET /api/v1/dashboard/summary?empty=1` returns the zero-state shape.
- Existing handler tests (none yet) don't break.

**Effort:** ~1.5h.

---

### D3.4 — Layout boundary fix (audit H5) [PR-3A]
**Concrete changes**
- In [src/layouts/partners-layout.tsx](../../../src/layouts/partners-layout.tsx), drop `key={location.pathname}` from `<PageErrorBoundary>`.
- In [src/components/page-error-boundary.tsx](../../../src/components/page-error-boundary.tsx), add a `componentDidUpdate(prevProps)` (or convert to a hook + class wrapper) that resets `hasError` when the wrapped route changes. Simplest path: pass `pathname` as a prop and reset state when it changes.
- Vitest spec: a child throws once, the boundary renders fallback, then the route changes — boundary resets and renders the next page's children.

**Acceptance**
- Switching routes after an error clears the error.
- Switching routes WITHOUT an error doesn't unmount/remount (verifiable via a console-logged effect cleanup count).
- The boundary spec lands in `src/components/page-error-boundary.test.tsx`.

**Effort:** ~1.5h.

---

### D3.5 — `<SetupBanner>` component [PR-3B]
**Concrete changes**
- New file `src/features/dashboard/components/setup-banner.tsx`:
  - Props: `percentComplete: number`, `items: SetupItem[]`, `onComplete: () => void`.
  - Layout: heading "Complete your shop setup" (24px Geist), `{percent}%` text + 342px progress bar (filled width = `342 × percent/100`, orange `#e97007`), description "Almost there!…", checklist of 4 items (each: 16px circle (filled green when done, outline gray when not) + label), and a 170px "Complete Setup" dark pill button.
  - Hide when `percentComplete >= 100`.
- The dashboard page renders this above the KPI grid.

**Acceptance**
- Visual diff vs banner region in `1080:711` and `1258:19101` within ~4px.
- Banner hides at 100%.

**Effort:** ~2h.

---

### D3.6 — `<KpiCard>` component + 4 instances [PR-3B]
**Concrete changes**
- New file `src/features/dashboard/components/kpi-card.tsx`:
  - Props: `icon: LucideIcon`, `title: string`, `value: string`, `subLabel?: string`, `subLabelTone?: "muted" | "positive" | "warning"`.
  - Card: `bg-[#fafafa]`, `rounded-[8px]`, `flex-1`. Header: icon + uppercase title (`text-[12px] tracking-[-0.24px] text-kadu-description`). Body: white inset card, 32px number + 12px sub-label.
  - Sub-label tones: `muted` = gray, `positive` = `#10b981` (success), `warning` = `#e97007` (orange).
- Dashboard page renders four cards in a row:
  - Pending Order — hourglass icon, `kpis.pendingOrders`, "Orders" muted.
  - Today's Revenue — dollar-circle icon, `formatCents(todaysRevenue)`, `+{change}%` positive (or hidden if null/0).
  - Low Stock Item — alert-02 icon, `kpis.lowStockItems`, "Low Stock Alert!" warning (or "Item" if zero).
  - Rating — star icon, `kpis.rating.toFixed(1)`, `{reviewCount} Reviews` muted.

**Acceptance**
- Vitest spec covers props → rendered output for each tone.
- Visual diff within ~4px against KPI row.

**Effort:** ~1.5h.

---

### D3.7 — `<RecentOrdersTable>` component + per-section empty state [PR-3B]
**Concrete changes**
- New file `src/features/dashboard/components/recent-orders-table.tsx`:
  - Props: `orders: MaterialsOrder[]`. Empty array → render `<EmptyState>` ("No Orders!", description) inside the same `bg-[#fafafa]` 386px card.
  - Header row: checkbox, ORDER, CONTRACTOR, ITEMS, TOTAL, STATUS, DATE.
  - Up to 4 rows. Each row: row checkbox, order reference, contractor avatar + name + email (avatar is a fallback initials circle for now), items as "{first item name} ×{qty} +{N} more", total via `formatCents`, status pill (reuse existing `<StatusBadge>` from `src/components/ui.tsx` if it covers OrderStatus; otherwise inline pill), date via `formatDate`.
  - Below the table, a centred outline pill button "View All" → `navigate("/orders")`.
- New shared file `src/components/ui/empty-state.tsx`:
  - Props: `title: string`, `description: string`, `icon?: ReactNode`. Default icon is a Beach SVG (placeholder via lucide `Palmtree` or similar until the real Figma SVG export lands).
  - Render: 48px icon + title (Inter Medium 16px) + description (Inter Regular 14px, `text-kadu-description`).

**Acceptance**
- Vitest covers EmptyState render + the table component (renders rows; renders empty state when given `[]`).
- Visual diff vs the Recent Orders table in `1080:711` and the empty card in `1258:19101`.

**Effort:** ~3h.

---

### D3.8 — Re-add Recharts + `<RevenueTrendCard>` [PR-3C]
**Concrete changes**
- `npm install --legacy-peer-deps recharts` (re-add the dep removed in PR-0a).
- New file `src/features/dashboard/components/revenue-trend-card.tsx`:
  - Props: `range: "7d" | "30d"`, `points: { date: string; value: number }[]`, `total: number`, `onRangeChange: (next: "7d" | "30d") => void`.
  - Header: dollar-circle icon + "Revenue Trend".
  - Range toggle: two pill buttons, active dark border. The range is local state in the dashboard page (not passed to the server in PR-3C; backend always returns 7d). PR-4+ can wire the request param.
  - Empty `points` → `<EmptyState title="No Revenue Trends!" description="…" />`.
  - Chart: Recharts `<LineChart>` with `<XAxis dataKey="date" />`, `<YAxis tickFormatter={formatCents}>`, single `<Line dataKey="value" stroke="#01132b" />`, `<Tooltip />` formatted via `formatCents`. Big-number `{formatCents(total)}` (32px) + sub-label "Last {range === "7d" ? "7 days" : "30 days"}" above the chart.

**Acceptance**
- Re-adding Recharts succeeds; bundle size delta documented in the PR.
- Range toggle changes the local state; chart re-renders.
- Empty array shows the empty state.

**Effort:** ~3h.

---

### D3.9 — `<LowStockAlertsCard>` [PR-3C]
**Concrete changes**
- New file `src/features/dashboard/components/low-stock-alerts-card.tsx`:
  - Props: `alerts: { itemId: string; name: string; quantityRemaining: number }[]`.
  - Header: package-out-of-stock icon + "Low Stock Alerts".
  - Up to 4 rows. Each: product name (left) + red "Only N left" (middle) + outline "Update" button (right). Click → `navigate("/catalog/${itemId}")` (Phase 6 builds the catalog detail; for now navigates to /catalog).
  - Empty array → `<EmptyState title="No Alerts for now!" description="…" />`.

**Acceptance**
- Vitest covers render + empty state.
- "Update" buttons navigate.

**Effort:** ~1.5h.

---

### D3.10 — E2E for the dashboard [PR-3C]
**Concrete changes**
- New file `e2e/dashboard.spec.ts`:
  - Auth via existing helper (login as the canonical mock partner).
  - "renders the topbar with store switcher" — assert "Main Street Store" or `partner.businessName` is visible; no search input present.
  - "renders all four KPI cards" — assert each title and that the value is non-empty.
  - "renders setup banner when partner isn't fully set up" — set the mock partner's `percentComplete` < 100, render, assert banner is visible. (Use the `?empty=1` flag or a separate test partner.)
  - "renders the recent orders table" — assert at least one row.
  - "renders the revenue trend chart" — assert a chart `svg` is present (Recharts renders `<svg>`).
  - "empty state replaces sections" — `page.goto("/dashboard?mock=empty")` (or equivalent). Verify "No Orders!", "No Revenue Trends!", "No Alerts for now!" all visible. (This requires the dashboard page to forward the URL param to the handler — quick wiring.)
  - axe-core scan.

**Acceptance**
- All scenarios pass headlessly.
- axe-core reports zero critical/serious violations.

**Effort:** ~2h.

---

## Risks & unknowns

1. **Beach illustration asset** — empty-state SVG isn't checked in. Stub with lucide `Palmtree` until the real export arrives (designer asset request).
2. **Setup checklist key mismatch** — design's checklist labels: Profile / Hours / Photos / Catalog Item. `setupProgress` type fields: `profileComplete`, `photosUploaded`, `catalogHasItems`, `payoutMethodSet`. **No `hoursComplete`.** Either:
   (a) Add `hoursComplete: boolean` to the type (touches many places), or
   (b) Map `Hours` to `payoutMethodSet` (semantic mismatch but simplest), or
   (c) Hard-code the four labels in the handler response and ignore the type's field set.
   **Recommendation:** (c) — handler returns `setup.items` literally; client just renders. Cleaner separation.
3. **Recharts re-add** — PR-0a removed it. Re-adding bumps lockfile + bundle size (~50KB gzipped). Document in PR-3C.
4. **Inter Display vs Inter Variable** — design uses "Inter Display" font-family for 32px numbers. We have Inter Variable. Inter Variable scales fine; visual difference is sub-pixel. Skip the extra font family.
5. **Topbar store-switcher dropdown** — clicking does nothing in Phase 3. Acceptable per design (Phase 4 wires the menu).
6. **Dashboard handler `?empty=1` flag** — using a query param to switch zero-state vs filled is a test-ergonomics shortcut. The real backend wouldn't have this. Document as mock-only.
7. **"View All" routes** — Recent Orders → `/orders` (Phase 5 builds it; placeholder until then). Low-Stock Update → `/catalog` (Phase 6). Both fall through to placeholder pages today. Acceptable.
8. **`PageErrorBoundary` reset** — H5 fix needs careful handling so a route change without an error doesn't trigger spurious re-renders. Use `prevProps.pathname !== pathname && hasError` guard.

---

## Definition of Done — Phase 3

- All sections of `1080:711` (loaded) and `1258:19101` (empty) implemented within ~4px tolerance.
- A new partner (with low `percentComplete`) sees the setup banner; an established partner (100%) doesn't.
- The empty/loaded toggle works via the MSW `?empty=1` flag.
- Topbar has store switcher + bell + avatar; no search input.
- Sidebar has 8 items including Locations, with active-state colour `text-kadu-text`.
- Audit M3 closed; M4 partial-closed (icon-only); H5 closed.
- `npm run lint`, `npm test`, `npm run test:coverage`, `npm run build` all green.
- Phase 4 can start.

## Delivered

_Add PR links here as tickets land._

- [ ] PR-3A — Layout overhaul + Locations restore + handler reshape + H5
- [ ] PR-3B — Setup banner + KPI cards + Recent Orders table
- [ ] PR-3C — Revenue chart + Low Stock Alerts + e2e
