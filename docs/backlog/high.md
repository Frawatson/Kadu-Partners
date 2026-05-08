# High

Correctness, type safety, and doc/code drift. Each one will bite during feature work.

---

## H1
**Login mutation uses loose error & location types**

- **Area:** auth · types
- **Refs:** [src/features/auth/login-page.tsx:36-37](../../src/features/auth/login-page.tsx#L36-L37), [src/features/auth/login-page.tsx:66-68](../../src/features/auth/login-page.tsx#L66-L68)

### Problem
- `onError` is typed as `{ message?: string }` rather than the `AppError` that `apiClient` always rejects with. Useful fields like `code` and `status` (e.g. for rate-limit copy) are inaccessible.
- `location.state` is cast to `{ from?: Location }` where `Location` resolves to the global DOM `Location` type, not React Router's. Both happen to expose `.pathname` so the access type-checks by coincidence.

### Fix
- `import type { Location } from "react-router-dom"`.
- Type the mutation error as `AppError` (export the type from `api-client.ts` if not already).
- While here, narrow `from` to `{ pathname: string }` after validation (see M1).

### Acceptance
- TypeScript surfaces `code`/`status` on the error in `onError`.
- `location.state.from` no longer references the DOM `Location`.

---

## H2
**API envelope unwrap is unsafe and erases types**

- **Area:** api
- **Refs:** [src/lib/api-client.ts:46-52](../../src/lib/api-client.ts#L46-L52)

### Problem
The success interceptor checks `if (response.data && "data" in response.data)` and unwraps. Any legitimate endpoint whose payload happens to have a top-level `data` key (e.g. `{ data: csvString }`, paginated lists where `data` is the array) gets silently shredded. The cast to `ApiSuccessResponse<unknown>` then erases types — `res.data.accessToken` in `login-page.tsx` is effectively `any` at runtime.

### Fix
- Tighten the envelope detection: require both `meta` and `data` to exist (`"meta" in response.data && "data" in response.data`), or check a `meta.envelope === true` flag set by the backend.
- Provide a typed helper, e.g. `apiGet<T>(path): Promise<T>`, that wraps axios and returns the unwrapped payload typed as `T`. Have callers go through it instead of `apiClient.get` directly so generics survive end-to-end.

### Acceptance
- A response shaped `{ data: "abc" }` (no `meta`) reaches the caller untouched.
- `const res = await apiGet<LoginResponse>("/auth/partner/login")` types `res.accessToken` as `string`, not `unknown`.

---

## H3
**Duplicate, divergent `PageErrorBoundary` implementations**

- **Area:** layout
- **Refs:** [src/components/page-error-boundary.tsx](../../src/components/page-error-boundary.tsx), [src/layouts/partners-layout.tsx:29-64](../../src/layouts/partners-layout.tsx#L29-L64)

### Problem
A standalone `PageErrorBoundary` exists in `src/components/` and is never imported. `PartnersLayout` defines a second class with the same name inline, with hardcoded colors (`text-[#292929]`, etc.) that diverge from the design tokens (`text-kadu-text`). Future maintenance will only ever touch one of them.

### Fix
- Delete the inline class in `partners-layout.tsx`.
- `import { PageErrorBoundary } from "@/components/page-error-boundary"`.
- Confirm the standalone component uses the design tokens.

### Acceptance
- Only one `PageErrorBoundary` definition exists in the repo (`grep -r "class PageErrorBoundary"` returns one match).
- Layout still recovers from a thrown render error in the descendant tree.

---

## H4 — RESOLVED (PR-4C)
**`location.store` reads localStorage at module load**

- **Area:** store
- **Refs:** [src/stores/location.store.ts](../../src/stores/location.store.ts)

### Problem
`activeLocationId: localStorage.getItem(ACTIVE_LOCATION_KEY)` runs at module evaluation time. This breaks SSR, makes Vitest tests pollute each other (no `localStorage.clear()` in `setup.ts`), and re-runs unpredictably under HMR.

### Fix
- Initialize state to `null`.
- Add a `hydrate()` action mirroring `auth.store` and call it from `App` next to the existing hydrate.
- Add `beforeEach(() => localStorage.clear())` to `src/test/setup.ts`.

### Acceptance
- The store module can be re-imported in tests without seeing stale values.
- `activeLocationId` is correctly restored after a page reload.

### Resolution
PR-4C refactored the store: initial state is `{ activeLocationId: null,
locations: [] }`; `hydrate()` reads `kadu_partners_active_location` from
localStorage and updates state. `App.tsx` calls
`useLocationStore.getState().hydrate()` next to the auth-store hydrate.
`auth.store.hydrate()` also calls `setLocations(...)` with server data once
`/me` resolves, so the dropdown is populated after a page refresh. Storage
read/write helpers wrap try/catch so private-mode failures degrade
gracefully. `setLocations` now also rejects empty-string and unknown
`activeId` values (the non-onboarded fixture passes ""), falling back to
the persisted id or first location. 9 vitest specs cover the contract.

---

## H5
**Layout remounts the error boundary on every route change**

- **Area:** layout
- **Refs:** [src/layouts/partners-layout.tsx:240](../../src/layouts/partners-layout.tsx#L240)

### Problem
`<PageErrorBoundary key={location.pathname}>` causes the boundary (and therefore every descendant) to fully unmount on each navigation. Today nothing important holds local state — but as soon as a feature page mounts filters, drafts, or wizards inside this tree, those will be wiped on every nav.

### Fix
- Replace the `key` trick with an explicit `componentDidUpdate` / `useEffect` in the boundary that calls `reset()` when `pathname` changes.
- Alternatively, accept the trade-off but document it in a comment so it survives review.

### Acceptance
- Navigating between routes does not unmount sibling components inside the boundary (verifiable via a `useEffect(cleanup)` log in a sample child).
- A thrown error still recovers when navigating to a new route.

---

## H6
**README & DEVELOPER_SETUP claim things that don't exist**

- **Area:** docs
- **Refs:** [README.md](../../README.md), [docs/DEVELOPER_SETUP.md](../DEVELOPER_SETUP.md), [src/index.css:9](../../src/index.css#L9)

### Problem
The README advertises:
- MSW handlers `dashboard.ts`, `catalog.ts`, `orders.ts`, `wallet.ts` — only `auth.ts` exists.
- Pages `forgot-password-page.tsx`, `invite-accept-page.tsx`, `onboarding-wizard.tsx`, `order-detail-page.tsx` — none exist.
- A "Recharts revenue chart" — `recharts` is installed but not imported anywhere in `src/`.
- npm scripts `test:ui` and `coverage` — neither is in `package.json`.
- Brand color `#132e69` — actual is `#01132b` in `src/index.css`.

The README also has duplicated "Stack", "Getting started", and "Project structure" sections.

### Fix
- Rewrite the README to describe the *current* state honestly. Move aspirational sections under a labelled "Roadmap" or remove until the Figma roadmap lands.
- Reconcile the brand-color reference with `src/index.css`.
- Remove duplicated sections.

### Acceptance
- A new contributor can follow the README end-to-end and every step works.
- No unimplemented file path is listed as if it exists.

---

## H7
**Test credentials drift across docs and mock data**

- **Area:** docs · mocks
- **Refs:** [docs/TEST_CREDENTIALS.md:11-20](../TEST_CREDENTIALS.md#L11-L20), [src/mocks/data/index.ts:57-77](../../src/mocks/data/index.ts#L57-L77), [src/mocks/handlers/auth.ts](../../src/mocks/handlers/auth.ts)

### Problem
- `TEST_CREDENTIALS.md` shows the test user as "Miatta Konneh" / "Konneh Hardware & Supplies".
- The actual mock partner is "Emmanuel Kollie" / "Monrovia Hardware & Supply".
- The README mentions `owner@broadstreet.lr` / `password123` (which would not even pass the 8-char gate).
- The auth handler doesn't check the credential value at all — any 8+ char password logs you in as Emmanuel regardless of the email/phone entered.

### Fix
- Pick one canonical mock partner. Update mock data, both docs, and the e2e test fixtures to match.
- Make the handler actually validate against the mock partner's `phone`/`email` fields (return `INVALID_CREDENTIALS` otherwise) so docs and code can't silently diverge.

### Acceptance
- Every credential reference in docs corresponds to a partner in the mock data.
- Logging in with the wrong email returns `INVALID_CREDENTIALS` from the mock.
- The Playwright login spec uses the canonical credentials.
