# Phase 4 — Stores & Shop Profile (Scoped)

> **Goal:** Implement the 5-step Add Store wizard, the Shop Profile read/edit surface, and the topbar Multi-Location dropdown. After this phase, every later feature (orders, catalog, wallet) has a real store to scope to.
>
> **Depends on:** Phase 3 (dashboard's "Add Store" / "Complete Setup" CTAs enter this phase).
>
> **Unblocks:** Phases 5, 6, 7 (orders/catalog/wallet are scoped per store).
>
> **Total effort:** ~21 hours, sliced into 3 independently reviewable PRs.

---

## Pre-flight discoveries

This is the largest phase by frame count (12). Pulling Figma context revealed several places where the original plan's assumptions need correcting.

### ✅ Already in place

- **`/api/v1/stores/*` MSW handler stubs** ([src/mocks/handlers/stores.ts](../../../src/mocks/handlers/stores.ts)) — list, create, read, plus per-store sub-resources for locations / hours / photos. Phase 4 fleshes them out as needed.
- **`mockLocations`** fixture in [src/mocks/data/index.ts](../../../src/mocks/data/index.ts) with two locations (Broad Street Store + Sinkor Branch). Each has full address, hours grid, photos, status, item count.
- **Topbar store-switcher BUTTON** is already in the layout (PR-3A) with the active location's name + chevron. Phase 4's S4.9 wires the dropdown menu it should open.
- **`/locations` placeholder route** restored in PR-3A. Phase 4 decides what page it actually renders.
- **`useLocationStore`** has `setLocations`, `switchLocation`, `updateLocation`, and the `useActiveLocation` derived helper.

### ❌ Real work — and several surprises

1. **Frame `1382:2312` is misnamed.** It's labelled "Add New Store - Empty (entry/landing)" but the actual content is **Step 1 of the wizard with the form already visible**. Heading: "Add a new store" + subtitle "Step 1 of 5: Store Details". Fields: Store Name, Category, Email, Phone, Description. Footer: Cancel + Next (Next disabled). **There is no separate empty-state landing page.** Reduces the wizard from 7 screens to 6 (5 steps + 1 success).

2. **Step 1 includes Email + Phone**, which overlaps with what I'd call Contact Information (Step 2). Either Step 1 captures the *shop's* email/phone and Step 2 captures the *contact person's* details, or there's overlap. **Designer question** — pull Step 2 (`1382:13461`) at ticket-start time to disambiguate fields.

3. **Frame `1380:9654` "Add New Store (overview)"** is in the inventory but its purpose is unclear given Step 1 already shows the form. **Decision:** treat it as an alias for Step 1 unless the designer confirms otherwise. Drop it from the screen count (6 screens, not 7).

4. **The Multi-Location dropdown is an OVERLAY, not a page.** Frame `1080:2968` shows the Shop Profile page *with* the dropdown menu open over it. The dropdown is anchored to the topbar's "Main Street Store" trigger. It lists 3 stores with numeric chips (selected one in orange `#ffebd9` + dark text; others muted gray). Single CTA at the bottom: **"Add Store"**.

5. **`/locations` sidebar route has NO corresponding designed page.** The dashboard frame includes `Locations` as a nav item (PR-3A reinstated it on that basis), but no separate locations-index frame exists. The topbar dropdown is the *only* multi-location UI surface in the design. **Decision options:** (a) link `/locations` to `/shop-profile` (since Business Location lives in Shop Profile), (b) build a custom locations index page, (c) remove the sidebar item again. **Recommendation:** (a) — `/locations` redirects to `/shop-profile`, the sidebar entry remains as a top-level affordance. Raise as a designer question.

6. **Shop Profile is a single scrolling page, not tabs.** Six sections top-to-bottom: Page Header (avatar + name + role pill + "Your shop is LIVE" toggle), Business Information, Contact Information, Business Location, Business Hours, Storefront Photos. Each section has its own "Edit Info" button.

7. **Business Hours support split shifts.** The design's Monday row shows TWO time slots (9 AM–2 PM and 5 PM–10 PM) with an `add-01` "add slot" affordance per row. Not a single open/close pair per day.

8. **Per-section Edit affordance**, not a global Edit toggle. The frames don't disambiguate inline-edit vs. modal vs. separate route. Frames `1080:2213` and `1080:2593` are likely the edit-mode for Business Location specifically; the others are TBD.

9. **Photos: no drag/drop reorder visible** in the Shop Profile or wizard frames. The design shows just "Upload Photo" + a row of 5 thumbnails. The original plan's drag-to-reorder + per-photo progress is over-spec'd. Simplify to upload + remove (no reorder).

10. **Phone country dropdown inconsistency.** The wizard's Step 1 phone field shows `+231` with a chevron-down icon (suggesting a dropdown), where login's Phone tab uses a static `+231` per Phase 1's M2/M6 decision. Either the wizard intends multi-country support, or the chevron is decorative. Match login's static prefix for now; flag for designer.

11. **Address Line 2 placeholder bug** in the design — frame shows `Address Line 2 = "Hardware & Building Materials"` (the category text). Likely a designer typo. Use a generic placeholder ("Apt / suite / unit").

### 🤔 Decisions to make up front

1. **Wizard shell** — render each step at its own URL (`/stores/new/step-1`, etc.) so a refresh resumes correctly. Persist in-progress state to `sessionStorage` keyed by `partner.id`.
2. **Step indicator** — header reads "Step N of 5: <Title>" rather than a numbered chip strip. Simpler.
3. **Routes** — `/stores/new` redirects to `/stores/new/step-1`. `/stores/new/success` is a terminal page after submit.
4. **Cancel CTA** — returns to `/dashboard` (or wherever `from` was set in route state).
5. **Save & exit** — original plan suggested it; not in the design. Ship without; sessionStorage already preserves state on accidental nav-away. Add later if asked.
6. **Multi-country phone in wizard** — match login (static `+231`). Designer can clarify.
7. **`/locations` route** — redirects to `/shop-profile`. Sidebar entry remains.
8. **Business Hours** — implement single open/close per day for PR-4B; defer split shifts to a follow-up unless required by a real partner.
9. **Photos** — upload + remove only. No reorder. Up to 5 (matching the design's thumbnail row).
10. **Edit affordance** — per-section opens an in-place form swap (no modal). Form mirrors the wizard step's fields; on save, PATCHes the store and reverts to read-only.
11. **`Roles` pill** in Page Header has no visible text in the export — render it as the partner's role label (`Owner` / `Manager`).

---

## Cross-refs to audit backlog

This phase resolves or directly touches:

- [H4 — `location.store` reads localStorage at module load](../high.md#h4) — fix while wiring the topbar dropdown (S4.9).
- [L5 — API client timeout hardcoded at 15s](../low.md#l5) — Photos step needs a longer timeout for slow Liberian connections.

---

## Recommended PR sequencing

Phase 4 splits into **3 PRs** that can land sequentially.

| PR | Tickets | Effort | Touches |
|---|---|---|---|
| **PR-4A** | S4.1, S4.2, S4.3 — wizard shell + Steps 1-3 + success page | ~8h | new `wizard-shell.tsx`, 3 step components, `success-page.tsx`, routes, MSW POST `/stores` |
| **PR-4B** | S4.4, S4.5 — Step 4 (Hours grid) + Step 5 (Photos upload) + L5 timeout | ~6h | 2 step components, MSW POST photos, `api-client.ts` timeout config |
| **PR-4C** | S4.6, S4.7, S4.8 — Shop Profile (read + per-section edit) + Multi-Location dropdown + H4 fix + `/locations` redirect | ~7h | `shop-profile-page.tsx` rewrite, 6 section components, edit modals, `partners-layout.tsx` (dropdown), `location.store.ts` (H4), routes |

PR-4A first because it's the user's primary entry into store creation. PR-4B fills the more complex steps (grid + upload). PR-4C handles the post-creation surfaces (view + manage existing stores).

---

## Tickets — concrete scope

### S4.1 — Wizard infrastructure [PR-4A]
**Why:** all 5 steps share the same shell, header, footer, and persistence behaviour. Build once.

**Concrete changes**
- New file `src/features/stores/wizard/wizard-shell.tsx`:
  - Layout: centred 499px column with the Kadû icon + heading "Add a new store" + subtitle "Step N of 5: <Title>" + `<Outlet />` for the step content + a footer row with Cancel (returns to dashboard) and Next (disabled until step is valid).
  - Wizard state lives in a context provider (`WizardContext`) with shape: `{ data: Partial<StorePayload>, setStep<K>(key, value), markStepValid(step), goNext(), goPrev() }`.
  - Persist `data` in `sessionStorage` keyed by `kadu_partners_wizard_${partner.id}`. Hydrate on mount; clear on success or explicit cancel.
  - Per-step Zod validation — each step component declares its schema; the shell holds the cumulative result.
- New routes in [src/routes/index.tsx](../../../src/routes/index.tsx) under the partners-layout group:
  - `/stores/new` → redirect to `/stores/new/step-1`
  - `/stores/new/step-:n` (1–5) → `<WizardShell />` with the appropriate step component
  - `/stores/new/success` → `<StoreCreatedPage />` (S4.7)
- The shell uses the dashboard's "+ Add Store" CTA + the topbar dropdown's "Add Store" CTA as entry points.

**Acceptance**
- Refreshing during step 3 keeps the user on step 3 with previously-entered fields preserved.
- Cancel returns to `/dashboard` and clears the in-progress state.
- Direct navigation to `/stores/new/step-3` without prior steps either redirects to step 1 or renders blank — pick one (recommend redirect-to-1 if `data` is empty in sessionStorage).

**Effort:** ~3h.

---

### S4.2 — Step 1: Store Details [PR-4A]
**Why:** first wizard step. Frame `1382:2312`.

**Concrete changes**
- New file `src/features/stores/wizard/step-1-details.tsx`.
- Fields per design: **Store Name** (text input), **Category** (KaduPillSelect with options from `BusinessType` enum in [src/types/partner.ts](../../../src/types/partner.ts)), **Email Address** (email input), **Phone** (text input with static `+231` prefix), **Description** (textarea — design shows a bottom-bordered text field, not a rounded pill).
- Zod schema: name min 2 chars, category required, email valid, phone digits-only ≥7 chars, description ≤500 chars.
- The "Next" button enables only when the schema validates.

**Acceptance**
- Submitting valid data populates the wizard context and advances to step 2.
- Visual diff vs `1382:2312` within ~4px.

**Effort:** ~2h.

**Notes**
- Phase plan originally said Step 1 was Store Details (name/type/description). Reality: Email + Phone are also here. Pull `1382:13461` (Step 2) at start of S4.3 to confirm what Step 2 captures and avoid field overlap.

---

### S4.3 — Steps 2 + 3 + Success page [PR-4A]
**Why:** group three smaller pieces in one PR to ship a working invite-flow → wizard → success path.

**Concrete changes**
- Pull `get_design_context` for `1382:13461` (Step 2) and `1383:13832` (Step 3) at ticket start. Confirm field sets.
- New `src/features/stores/wizard/step-2-contact.tsx` — likely fields: contact person name, contact email, contact phone (separate from store email/phone if Step 1 captured the store-level contacts).
- New `src/features/stores/wizard/step-3-locations.tsx` — address fields: Address Line 1, Address Line 2, City, County / State, Country (default Liberia). No live map for this PR; embed a static greyscale "map placeholder" SVG. Integration with a real map service is a separate effort.
- New `src/features/stores/store-created-page.tsx` (frame `1394:13015`) — success card with "Go to dashboard" + "Add another store" CTAs. The latter clears wizard state and restarts at step 1.
- MSW: tighten the existing `POST /stores` to validate the body shape minimally and return the new store with status SETUP_INCOMPLETE.

**Acceptance**
- Steps 2 + 3 fields match Figma after the design pulls.
- Step 5's submit (in PR-4B) lands the user on `/stores/new/success` and clears sessionStorage.

**Effort:** ~3h.

---

### S4.4 — Step 4: Hours grid [PR-4B]
**Why:** non-trivial UI — 7 days, each with open toggle + start/end picker. Frame `1383:14023`.

**Concrete changes**
- Pull design context for `1383:14023` to confirm exact picker shape.
- New `src/features/stores/wizard/step-4-hours.tsx` — 7-row grid (Mon–Sun), each row:
  - `Open` / `Closed` toggle (Radix `Switch` would be ideal; Phase 0 removed `radix-ui`, can re-add the specific package or build a CSS-only toggle).
  - Start time picker (native `<input type="time">`, styled).
  - End time picker.
  - Disabled when row is "Closed".
- "Apply Mon–Fri" helper: copies Monday's open/closed + times to Tue–Fri.
- Zod schema: at least one day open; for open days, `endTime > startTime`.
- **Split shifts** (Monday's 2-slot pattern in the design) — defer to a future ticket. Single open/close per day for now.

**Acceptance**
- Schema rejects "all closed" and "end ≤ start".
- Visual diff within ~4px (modulo split-shift omission, flagged).

**Effort:** ~3h.

---

### S4.5 — Step 5: Photos + L5 fix [PR-4B]
**Why:** last wizard step. Frame `1383:14243`.

**Concrete changes**
- New `src/features/stores/wizard/step-5-photos.tsx`:
  - Drag-and-drop area + "Browse files" button. `<input type="file" multiple accept="image/*" />`.
  - Up to 5 photos (per design's thumbnail row count).
  - Each thumbnail shows: image preview + small "remove" button (`X` icon top-right).
  - Per-upload progress indicator on the thumbnail (Recharts not needed; just a CSS bar).
  - **No reorder** — design doesn't show one.
- POST each file to `/api/v1/stores/${tempId}/photos` (existing handler echoes a fake URL). Real backend would use presigned uploads.
- **Fix [L5](../low.md#l5)** in [src/lib/api-client.ts](../../../src/lib/api-client.ts):
  - Bump default timeout from 15_000 to 60_000 for `multipart/form-data` requests, OR expose `apiUpload(path, file, opts)` helper that uses 90s timeout.
  - **Recommendation:** new `apiUpload` helper for clarity; keep main client at 15s for normal requests.
- On final "Create Store" CTA: POST `/stores` with the assembled wizard data (steps 1–5), then navigate to `/stores/new/success`.

**Acceptance**
- A 20-second mock upload doesn't abort.
- Up to 5 photos can be uploaded; each shows progress then a thumbnail.
- "Create Store" submits the full wizard payload.

**Effort:** ~3h.

---

### S4.6 — Shop Profile (read-only) [PR-4C]
**Why:** the partner needs to see and edit existing store info. Frame `1080:1876`.

**Concrete changes**
- Replace [src/features/shop-profile/shop-profile-page.tsx](../../../src/features/shop-profile/shop-profile-page.tsx) (currently placeholder).
- Six sections, each as its own component under `src/features/shop-profile/sections/`:
  - `<PageHeaderCard>` — avatar + shop name + role pill + "Your shop is LIVE" toggle. Toggle hits `PATCH /stores/:id { shopEnabled: bool }`.
  - `<BusinessInformationCard>` — read-only field list with leading icons. Edit Info button → in-place swap to a form with the same fields.
  - `<ContactInformationCard>` — same pattern.
  - `<BusinessLocationCard>` — address lines + direction + city/state/country.
  - `<BusinessHoursCard>` — 7-row read-only schedule. Edit swaps to the wizard's Hours grid (S4.4) reused as a sub-component.
  - `<StorefrontPhotosCard>` — Upload Photo button + thumbnail row. Edit reuses S4.5's gallery.
- TanStack Query against `GET /stores/:id` (id from `useActiveLocation`).
- Per-section "Edit Info" toggles in-place swap to the form. Save patches via `PATCH /stores/:id`. Cancel reverts.

**Acceptance**
- Each section renders with mocked data from the active store.
- Per-section edit + save round-trips to the MSW handler.
- Visual diff vs `1080:1876` within ~4px.

**Effort:** ~4h.

---

### S4.7 — Multi-Location dropdown [PR-4C]
**Why:** the topbar trigger from PR-3A doesn't open a menu yet. Frame `1080:2968`.

**Concrete changes**
- Re-add `@radix-ui/react-dropdown-menu` (or hand-build a click-outside-aware menu — Radix is cleaner).
- Update [src/layouts/partners-layout.tsx](../../../src/layouts/partners-layout.tsx) topbar:
  - Wrap the existing store-switcher button in `DropdownMenu.Root` + `Trigger`.
  - `Content` panel: list of stores from `useLocationStore`, each row with numeric chip (orange for active, gray otherwise) + store name. Click → `switchLocation(storeId)`.
  - Bottom row: "+ Add Store" link → `/stores/new`.
  - `aria-haspopup="menu"` + `aria-expanded` reinstated on the trigger.
- TanStack Query invalidation: when `activeLocationId` changes, invalidate scoped queries (orders, catalog, wallet — they don't exist yet but pre-wire the invalidation pattern).

**Acceptance**
- Clicking the trigger opens a panel listing all of `partner.locations`.
- Selecting a different store updates the topbar label and the auth-store's `activeLocationId`.
- Keyboard: Tab to trigger, Enter opens, arrow keys navigate options, Escape closes.
- axe-core: zero critical/serious violations on the open menu state.

**Effort:** ~2h.

---

### S4.8 — H4 fix + `/locations` redirect [PR-4C]
**Why:** audit cleanup; both small.

**Concrete changes**
- **H4** ([src/stores/location.store.ts:23-25](../../../src/stores/location.store.ts#L23-L25)): the store reads `localStorage.getItem(ACTIVE_LOCATION_KEY)` at module-load time. Refactor to:
  - Initial state `{ activeLocationId: null, locations: [] }`.
  - New `hydrate()` action that reads localStorage and sets state.
  - Call `hydrate()` from `App.tsx` next to the existing auth-store hydrate.
- Add `localStorage.clear()` to [src/test/setup.ts](../../../src/test/setup.ts) (already present per PR-0d, verify).
- Update [src/routes/index.tsx](../../../src/routes/index.tsx) `/locations` route to render a `<Navigate to="/shop-profile" replace />` element. Sidebar nav still points at `/locations`; the redirect handles the rest.
- Vitest spec for the location store: empty state by default, hydrate populates from localStorage, switchLocation persists.

**Acceptance**
- Vitest can import location.store without polluting jsdom localStorage.
- Visiting `/locations` lands on `/shop-profile`.
- Tests added (3+ specs).

**Effort:** ~1h.

---

## Risks & unknowns

1. **Step 2 / Step 3 / Step 4 / Step 5 Figma frames not yet pulled.** Each ticket's first task is to pull the frame. Field-set surprises are likely (Step 1 already had unexpected Email/Phone overlap).
2. **Frame 1380:9654 "Add New Store (overview)"** is in the inventory but its purpose is unclear. The scope assumes it's a duplicate of Step 1; if it's a separate landing screen, add a 4th step before Step 1.
3. **`/locations` redirect to `/shop-profile`** is a defensible default but could surprise users who expect a multi-store grid. Designer review needed; if rejected, build a simple stores grid (separate ticket, ~2h).
4. **Map preview** in Step 3 — design ambiguous. Defer real maps; ship a static SVG. If the designer wants Mapbox / Leaflet, add a later phase.
5. **Split-shift hours** (Monday's two slots in the design) — deferred to keep Step 4 simple. Real partners with split shifts will need it; mark a TODO.
6. **Drag-to-reorder photos** — not in design. If a real partner asks for it, add later.
7. **Radix re-add** — `@radix-ui/react-dropdown-menu` only (~30KB gzipped, much smaller than the full `radix-ui` package we removed in PR-0a). Document in PR-4C.
8. **Per-section Edit modals** — the design doesn't disambiguate inline-swap vs. modal. Going with inline-swap; designer can flag if a modal is preferred.
9. **`shopEnabled` toggle** in the Page Header is a sensitive operation (turns the shop visible / invisible to customers). Should there be a confirmation dialog? Frame doesn't show one. Ship without; defer to designer review.
10. **Address Line 2 placeholder bug** — design shows the category text in Address Line 2. Use a generic placeholder.

---

## Designer questions to raise

1. Is frame `1380:9654` distinct from Step 1, or a duplicate?
2. Why does Step 1 capture Email + Phone if Step 2 is "Contact Information"? What does Step 2 ask for that Step 1 doesn't?
3. The Phone field in Step 1 shows `+231` with a chevron — is this a multi-country dropdown or static (matching login)?
4. `/locations` sidebar item — what page should render? (Recommend redirect to `/shop-profile`.)
5. Address Line 2 default value `"Hardware & Building Materials"` looks like a copy/data bug — confirm placeholder text.
6. Business Hours — is split-shift support (multiple time slots per day) required for v1, or can we ship single-slot first?
7. Photos — drag-to-reorder + remove buttons aren't in the design. Should they be?
8. Edit Info button — opens an inline form swap, a side panel, or a modal?
9. "Your shop is LIVE" toggle in the Page Header — does flipping it off need a confirmation dialog?
10. Role pill colour `#ffebd4` — what role text fills it? (Owner? Manager?)
11. Saturday + Sunday hours rows in the design have inconsistent rendering (no time pickers). Closed-by-default, or a designer omission?

---

## Definition of Done — Phase 4

- A user can: create a store end-to-end (5 steps + success), see it in the topbar dropdown, switch to it, view it in Shop Profile, edit any section, and toggle "shop is LIVE".
- H4 closed; L5 closed (or partially via `apiUpload` helper).
- `/locations` route resolves to a real destination (redirect to `/shop-profile` recommended).
- `npm run lint`, `npm test`, `npm run test:coverage`, `npm run build` all green.
- Phases 5/6/7 can start.

## Delivered

_Add PR links here as tickets land._

- [x] PR-4A — Wizard shell + Steps 1-3 + success (commit `4fd6f49`)
- [x] PR-4B — Step 4 (Hours) + Step 5 (Photos) + L5 fix
- [x] PR-4C — Shop Profile + Multi-Location dropdown + H4 + /locations redirect
