# Phase 0 — Foundation (Scoped)

> **Goal:** Get the design system, fonts, layout shell, and mock-API scaffolding in place so every later phase can build screens without re-litigating tokens, fonts, or shared components.
>
> **Depends on:** nothing.
>
> **Unblocks:** every later phase.
>
> **Total effort:** ~11–13 hours, sliced into 4 independently reviewable PRs.

---

## Pre-flight discoveries

After reading the current state, several Phase 0 items are partially done. Adjusting scope accordingly.

### ✅ Already in place
- **Tailwind v4 with `@theme inline`** — tokens are wired up in [src/index.css](../../../src/index.css) using the v4 syntax. We extend, not replace.
- **`@font-face` for Geist (Regular/Medium/SemiBold) and Satoshi (Regular/Medium)** — the declarations exist; `font-geist` / `font-satoshi` Tailwind classes already work IF the woff2 files are present.
- **Background `--kadu-bg: #ececec`** matches the Figma. (The audit-backlog claim that we needed to change this was wrong — the README is what's stale.)
- **Canonical `PageErrorBoundary`** at [src/components/page-error-boundary.tsx](../../../src/components/page-error-boundary.tsx) already uses design tokens (`text-kadu-text`, `font-geist`, etc.).
- **MSW auth handlers** are richer than I credited — [src/mocks/handlers/auth.ts](../../../src/mocks/handlers/auth.ts) already has stubs for login, `/me`, forgot-password, accept-invite, onboarding, and refresh. Phase 1/2 won't need to add any of these.
- **API envelope unwrap** at [src/lib/api-client.ts:46-52](../../../src/lib/api-client.ts#L46-L52) and `AppError` shape are wired up; envelope shape `{ data, meta }` is consistent.

### ❌ Not in place (real work)
- **`public/fonts/` directory does not exist.** The `@font-face` rules reference files that aren't checked in. Fonts are silently falling back to `system-ui`. That's why the login screen renders generic-looking right now.
- **Inter is missing entirely.** The Figma uses Inter heavily (all tabs, primary buttons, sidebar nav) but neither the CSS nor the Tailwind tokens declare it. This is the single biggest font gap.
- **MSW only has auth handlers.** No partner / stores / dashboard / orders / catalog / wallet / reviews / settings handlers exist yet. Each Phase 1+ feature will 404 against MSW until we add stubs.
- **Sidebar nav has `Locations` as a top-level item** ([src/layouts/partners-layout.tsx:80](../../../src/layouts/partners-layout.tsx#L80)) and a placeholder page exists. Design has multi-location management as part of Shop Profile (frame `1080:2968`), not a separate nav destination. → remove.
- **Inline `PageErrorBoundary` in `partners-layout.tsx`** ([L29-L64](../../../src/layouts/partners-layout.tsx#L29-L64)) duplicates the canonical one with hardcoded hex (`#292929`, `#6B7280`, `#01132B`).
- **`utils.ts` has a real crash bug** — `getInitials("   ")` calls `undefined.toUpperCase()` because `"   ".trim().split(/\s+/)` returns `[""]`. Vitest seed will surface this.
- **README is duplicated and stale** ([README.md](../../../README.md) has two `## Stack`, two `## Getting started`, two `## Project structure` sections, lists handlers that don't exist, says brand color is `#132e69` when it's `#01132b`).

### 🤔 Decisions to make up front
1. **Sidebar order** — current is `Dashboard / Orders / Catalog / Wallet / Shop Profile / Locations / Reviews / Settings`. Design likely has a different order; we should pull the dashboard frame `1080:711` design context now to lock it in once. **Recommendation:** I'll pull this as ticket F0.4's first action.
2. **`/dashboard` vs `/`** — README + nav says `/dashboard` is the post-login landing. Keep as-is unless the Figma shows otherwise. **Recommendation:** keep.
3. **Inter font source** — install `@fontsource-variable/inter` (variable, well-maintained) vs self-host woff2. **Recommendation:** fontsource for Inter (variable, one import). Geist + Satoshi remain self-hosted because Satoshi has no fontsource package and we'll batch-download both from their canonical sources.
4. **`kadu_partners_identity` localStorage key** referenced in [api-client.ts:100](../../../src/lib/api-client.ts#L100) but never written anywhere. **Recommendation:** delete this dead reference.
5. **Locations nav item + page** — delete both; multi-location is in Shop Profile per Phase 4.
6. **MSW handler expansion** — stub return shapes only (no realism), or include realistic-enough data for the screens we're about to build? **Recommendation:** include realistic data for the screens in the *next two phases* (Auth, Onboarding, Dashboard) and stub-only for the rest. We'll fill them in as each later phase starts.

---

## Cross-refs to audit backlog

This phase resolves or starts on:

- [H6 — README & DEVELOPER_SETUP claim things that don't exist](../high.md#h6) — full README rewrite (delete duplicates, fix `#132e69` → `#01132b`, drop fictional handler list).
- [H3 — Duplicate `PageErrorBoundary`](../high.md#h3) — delete the inline copy in `partners-layout.tsx`.
- [L7 — Unused deps; `shadcn` CLI in `dependencies`](../low.md#l7) — remove `radix-ui`, `recharts`, `@hugeicons/*`, `class-variance-authority`. Move `shadcn` to `devDependencies`.
- [L8 — `tw-animate-css` imported but unused](../low.md#l8) — remove from `src/index.css`.
- [L10 — No `.env.example`](../low.md#l10) — add at repo root.
- [M8 — Zero Vitest tests; coverage thresholds disabled](../medium.md#m8) — seed with money + utils specs, fix `getInitials` crash, enable 60% threshold.

---

## Recommended PR sequencing

Phase 0 is broken into **4 PRs** that can land on consecutive days. Each is independently reviewable and revertable.

| PR | Tickets | Effort | Touches |
|---|---|---|---|
| **PR-0A** | F0.6, F0.3 — hygiene & README | ~2h | `package.json`, `README.md`, `.env.example`, `src/index.css` (one line), `public/` |
| **PR-0B** | F0.1, F0.2, F0.4 — fonts, tokens, layout shell | ~4h | `public/fonts/**`, `src/index.css`, `src/layouts/partners-layout.tsx`, `src/components/page-error-boundary.tsx` |
| **PR-0C** | F0.5 — MSW handler expansion | ~3h | `src/mocks/handlers/**`, `src/mocks/data/**` |
| **PR-0D** | F0.7 — Vitest baseline | ~2h | `src/lib/money.ts`, `src/lib/utils.ts`, new `*.test.ts` files, `src/test/setup.ts`, `vite.config.ts` |

PR-0A first because it's the cheapest signal that the project's hygiene is improving. PR-0B before PR-0C because a few of the new MSW handlers will return data that the layout shell renders. PR-0D last because Vitest specs covering pre-fixed code are uninteresting.

---

## Tickets (concrete scope)

### F0.1 — Fonts (Geist + Inter + Satoshi) [PR-0B]

**Concrete changes**
- `npm install @fontsource-variable/inter`
- Download Geist woff2 files from Vercel's [Geist repo](https://vercel.com/font) (Regular 400, Medium 500, SemiBold 600) → place in `public/fonts/`.
- Download Satoshi woff2 files from Fontshare (Regular 400, Medium 500) → place in `public/fonts/`.
- Add `import "@fontsource-variable/inter"` to [src/main.tsx](../../../src/main.tsx) (top of file, before `index.css` import).
- In [src/index.css](../../../src/index.css):
  - Add the Inter Tailwind token to the `@theme inline` block:
    ```css
    --font-inter: "Inter Variable", "Inter", system-ui, sans-serif;
    ```
  - Keep existing `--font-geist` and `--font-satoshi` tokens.
  - Add a `font-display: swap` audit pass (already correct on existing rules).

**Why this matters now**
Without these fonts present, every Phase 1 screen will render in `system-ui` and look wrong on the first PR. Doing this once saves visual diff churn across 50+ later screens.

**Acceptance**
- DevTools → Network shows woff2 fonts loading from `/fonts/` and Inter from `node_modules/@fontsource-variable/inter`.
- `font-geist`, `font-satoshi`, `font-inter` Tailwind classes all work.
- No FOUT visible on cold cache (font-display: swap).
- Login page (still in old form) renders with the correct fonts.

**Effort:** ~2h (including downloading + verifying license attribution).

---

### F0.2 — Design tokens (radii + cleanup) [PR-0B]

**Concrete changes**
- In [src/index.css](../../../src/index.css), add to the `:root` block:
  ```css
  --radius-pill: 100px;     /* inputs */
  --radius-button: 53px;    /* primary CTA */
  --radius-card: 16px;      /* surfaces, confirmed against more frames as Phase 3+ lands */
  ```
- Add to the `@theme inline` block:
  ```css
  --radius-pill: var(--radius-pill);
  --radius-button: var(--radius-button);
  --radius-card: var(--radius-card);
  ```
- Audit unused tokens — `--kadu-amber`, `--kadu-amber-light`, `--kadu-info`, `--kadu-success`, `--kadu-warning`, `--kadu-danger` are all declared but the Figma so far doesn't use them. **Decision:** keep `success`/`warning`/`danger` (status pills will need them in Orders); flag `--kadu-amber*` for removal pending designer confirmation.
- Add a `--kadu-description: #7a7a7a;` token (Figma "Description Gray") — this is distinct from `--kadu-gray: #686b6a` (subtitle) and we'll use both in the login refactor.

**Acceptance**
- A new screen can use `rounded-pill`, `rounded-button`, `text-kadu-description` without invented hex.
- `--kadu-amber*` either documented as reserved or deleted.

**Effort:** ~30min.

---

### F0.3 — Logo & remote asset hygiene [PR-0A]

**Concrete changes**
- Delete [public/kadu-logo-figma-export.png](../../../public/kadu-logo-figma-export.png) — the existing [public/kadu-icon.svg](../../../public/kadu-icon.svg) is the canonical asset.
- Add a one-paragraph "Asset policy" section to README: any image used in production lives in `public/` or `src/assets/`; the 7-day Figma asset URLs (`https://www.figma.com/api/mcp/asset/...`) are reference-only and never get committed in code.
- Grep `src/` for any `figma.com/api/mcp/asset` strings and remove (currently none — keep it that way).

**Acceptance**
- `grep -r "figma.com/api/mcp/asset" src/` returns nothing.
- Login still shows the logo correctly.

**Effort:** ~15min.

---

### F0.4 — Layout shell, sidebar nav, error boundary [PR-0B]

**Concrete changes**
- Delete the inline `class PageErrorBoundary` block from [src/layouts/partners-layout.tsx:29-64](../../../src/layouts/partners-layout.tsx#L29-L64).
- Add `import { PageErrorBoundary } from "@/components/page-error-boundary"` at the top.
- Update `navItems` ([L74-L83](../../../src/layouts/partners-layout.tsx#L74-L83)):
  - **Remove `Locations`** — multi-location belongs inside Shop Profile per Phase 4.
  - **Confirm order** by pulling `get_design_context` for dashboard frame `1080:711` first; reorder to match.
  - **Confirm icons** — current icons are Lucide; design may use HugeIcons or custom. Likely fine for now, can reconcile when each feature page lands.
- Delete the standalone Locations placeholder page ([src/features/locations/locations-page.tsx](../../../src/features/locations/locations-page.tsx)) and remove its route from [src/routes/index.tsx](../../../src/routes/index.tsx).
- Document but **do NOT** fix the topbar search (M3) and notification bell (M4) yet — those are Phase 3 decisions once we see the dashboard design.
- Document but **do NOT** fix the boundary remount (H5) yet — same reason; better to fix it when we have a screen with real local state to test against.

**Why split this**
Some of the audit items (M3, M4, H5) live in this layout file but should land in Phase 3 with full design context. Touching them now risks a guess-and-check loop.

**Acceptance**
- Only one `PageErrorBoundary` definition in the repo (`grep -rn "class PageErrorBoundary" src/` returns one match).
- Sidebar order matches the dashboard design within ~one nav pull.
- `/locations` route is gone; navigating there 404s through the router's catch-all.

**Effort:** ~1h.

---

### F0.5 — MSW handler expansion [PR-0C]

**Concrete changes**
- Add new handler files under [src/mocks/handlers/](../../../src/mocks/handlers/) — one per feature area:
  - `partner.ts` — `GET /partner/profile`, `PATCH /partner/profile` (Phase 2 will need these for "Tell us about yourself")
  - `dashboard.ts` — `GET /dashboard/summary` returning a realistic shape (KPIs, recent orders) for Phase 3
  - `stores.ts` — `GET /stores`, `POST /stores`, `GET /stores/:id`, `GET /stores/:id/locations`, `GET /stores/:id/hours`, `POST /stores/:id/photos` (Phase 4)
  - `orders.ts` — `GET /orders?status=…`, `GET /orders/:id`, `POST /orders/:id/confirm-pickup`, `POST /orders/:id/return-request/{approve|reject}` (Phase 5)
  - `catalog.ts` — `GET /catalog`, `POST /catalog`, `PATCH /catalog/:id`, `DELETE /catalog/:id` (Phase 6)
  - `wallet.ts` — `GET /wallet`, `GET /wallet/transactions`, `GET /wallet/payout-methods`, `POST /wallet/payout-methods`, `POST /wallet/withdrawals` (Phase 7)
  - `reviews.ts` — `GET /reviews`, `POST /reviews/:id/reply` (Phase 8)
  - `settings.ts` — `GET /settings/general`, `PATCH /settings/general`, `GET /settings/team`, `POST /settings/team/invitations`, `GET /settings/notifications`, `PATCH /settings/notifications` (Phase 9)
- Wire them into [src/mocks/handlers/index.ts](../../../src/mocks/handlers/index.ts):
  ```ts
  import { authHandlers } from "./auth";
  import { partnerHandlers } from "./partner";
  import { dashboardHandlers } from "./dashboard";
  // ...etc
  export const handlers = [
    ...authHandlers,
    ...partnerHandlers,
    ...dashboardHandlers,
    ...storesHandlers,
    ...ordersHandlers,
    ...catalogHandlers,
    ...walletHandlers,
    ...reviewsHandlers,
    ...settingsHandlers,
  ];
  ```
- Each handler returns the `{ data, meta }` envelope to match `ApiSuccessResponse<T>`.
- For **Phase 1/2/3 immediate consumers** (partner, dashboard), include realistic-enough fixtures. For everything else, return minimal stubs (an empty list or a single dummy item) — the relevant phase fills them out when it starts.
- Add at least one mock partner with a *non-onboarded* state in [src/mocks/data/index.ts](../../../src/mocks/data/index.ts) so Phase 2 has something to redirect.

**Acceptance**
- Every endpoint Phase 1 + Phase 2 needs returns 200 with a realistic body.
- Every endpoint Phase 3+ needs returns *something* (200 with stub or 200 empty) — no 404s.
- MSW worker boots without console warnings.

**Effort:** ~3h.

---

### F0.6 — Repo hygiene & README rewrite [PR-0A]

**Concrete changes**
- Edit [package.json](../../../package.json):
  - Remove from `dependencies`: `@hugeicons/core-free-icons`, `@hugeicons/react`, `class-variance-authority`, `radix-ui`, `recharts`. (We'll re-add `@radix-ui/react-dialog` in Phase 5 and `@radix-ui/react-tabs` whenever the first tabbed screen lands.)
  - Move `shadcn` from `dependencies` to `devDependencies` if kept; **recommend removing entirely** — we're not using a shadcn-based component library, just hand-built primitives.
- Remove `@import "tw-animate-css";` from [src/index.css:2](../../../src/index.css#L2). Remove the `tw-animate-css` devDependency.
- Add `.env.example` at repo root:
  ```
  # Base URL for the partners API. MSW intercepts /api/v1 in dev.
  VITE_API_BASE_URL=/api/v1
  ```
- **Rewrite [README.md](../../../README.md)** — full replacement. The current file has two `## Stack`, two `## Getting started`, two `## Project structure` sections, and lists handlers/pages/scripts that don't exist. Target shape:
  - 1× Stack, 1× Getting started, 1× Available commands, 1× Project structure (matching the *real* tree)
  - Replace the test-credentials block with a pointer to TEST_CREDENTIALS.md (which itself needs reconciling in Phase 1, see H7)
  - Replace the brand-color reference (`#132e69`) with `#01132b`
  - Replace the test-account block (`owner@broadstreet.lr` / `password123` — neither exists in mocks and `password123` would fail the 8-char gate)
  - Add a new "Build plan" section linking to [docs/backlog/build/README.md](README.md)

**Acceptance**
- `npm install` completes with no warnings about unused deps.
- `npx depcheck` reports no unused production deps (or only the ones we know are deferred to later phases).
- README has zero references to non-existent files / scripts / colors / accounts.
- A new contributor can `cp .env.example .env.local && npm install && npm run dev` and reach login.

**Effort:** ~1.5h.

---

### F0.7 — Vitest baseline + coverage threshold [PR-0D]

**Concrete changes**
- Add `localStorage.clear()` and `vi.clearAllMocks()` to [src/test/setup.ts](../../../src/test/setup.ts):
  ```ts
  import "@testing-library/jest-dom";
  import { afterEach, beforeEach, vi } from "vitest";
  import { cleanup } from "@testing-library/react";
  beforeEach(() => { localStorage.clear(); vi.clearAllMocks(); });
  afterEach(() => { cleanup(); });
  ```
- Fix [src/lib/utils.ts:14-19](../../../src/lib/utils.ts#L14-L19) `getInitials`:
  - Current bug: `getInitials("   ")` → `name.trim()` is `""` → falsy check passes (no, it's `""` which IS falsy → returns `"?"` ✓). **Wait — re-check.** `if (!name)` triggers on `""` but not on `"   "`. Then `"   ".trim()` is `""`, then `"".split(/\s+/)` is `[""]`, then `parts[0][0]` is `undefined`. Crash confirmed. Fix: check `if (!name?.trim())`.
- Fix [src/lib/money.ts:29-33](../../../src/lib/money.ts#L29-L33) `parseToCents`:
  - Current: returns `NaN` silently for bad input. Callers will pass NaN to `Math.round()` and store NaN cents. Fix: return `null` on invalid input, narrow the type to `number | null`, and surface the case at every call site (currently zero call sites — purely preventative).
- Add Vitest specs:
  - `src/lib/money.test.ts` — `formatCents`, `parseToCents`, `centsToInputValue` happy + edge cases (zero, negative, large, fractional input "3.5", garbage input "abc").
  - `src/lib/utils.test.ts` — `cn`, `formatDisplayId`, `getInitials` (single/multiple/whitespace/empty/null), `timeAgo`, `formatDateTime`, `formatDate`, `truncate`.
- Re-enable coverage thresholds in [vite.config.ts:47-49](../../../vite.config.ts#L47-L49) at a starting target:
  ```ts
  thresholds: { global: { branches: 60, functions: 60, lines: 60, statements: 60 } },
  ```
  This is achievable with the two seed files alone since `src/lib/` will be ~100% covered while everything excluded (mocks, types, test, main, App) is omitted.
- Optional but cheap: install `@axe-core/react` and wire it in `src/main.tsx` for dev only:
  ```ts
  if (import.meta.env.DEV) {
    const { default: axe } = await import("@axe-core/react");
    const { default: ReactDOM } = await import("react-dom");
    axe(React, ReactDOM, 1000);
  }
  ```
  This surfaces a11y issues in the console as we build screens. **Decision:** leave for Phase 1 if we want to keep PR-0D minimal.

**Acceptance**
- `npm run test` runs ≥ 12 specs, all passing.
- `getInitials("   ")`, `getInitials("")`, `getInitials(null as any)` all return `"?"` without throwing.
- `parseToCents("abc")` returns `null`, callers (currently zero) get a TS error if they don't handle it.
- `npm run test:coverage` passes the 60% threshold.

**Effort:** ~2h.

---

## Risks & unknowns

1. **Satoshi licensing** — Fontshare is free for commercial use but requires you accept the license. Confirm with whoever owns the Figma file that the company has accepted Fontshare's TOS for production use. (Geist is OFL — no issue.)
2. **`@axe-core/react` peer dep on `react-dom`** — React 19 may not be in axe-core's supported peer range yet. If install warns, defer to Phase 1.
3. **Sidebar order pull** — F0.4 needs `get_design_context` for `1080:711`. The MCP session has expired twice during this audit. Plan: pull at the start of PR-0B; if the call fails, fall back to the current order and reconcile when Phase 3 starts.
4. **Removing `Locations` placeholder** — if anyone has a feature branch off `dev` that renames it, they'll merge-conflict. Low risk in a one-developer repo, worth flagging.
5. **MSW handler shape lock-in** — every stub I write in F0.5 is a guess at the backend's eventual shape. As soon as the backend ships an OpenAPI spec, there will be churn. **Recommendation:** keep the stub data thin (no calculated fields) and add a `// TODO(backend-shape)` comment on every handler.

---

## Definition of Done — Phase 0

- All four PRs (0A, 0B, 0C, 0D) are merged.
- A new contributor can clone, install, and reach a styled login page in ≤ 5 minutes.
- The README is honest.
- `npm test` and `npm run lint` are green.
- Phase 1 can start without touching `package.json`, fonts, design tokens, or MSW scaffolding.

## Delivered

_Add PR links here as tickets land._

- [ ] PR-0A — Hygiene & README
- [ ] PR-0B — Fonts, tokens, layout shell
- [ ] PR-0C — MSW handler expansion
- [ ] PR-0D — Vitest baseline
