# Phase 4 — Stores & Shop Profile

> **Goal:** Implement store creation (5-step wizard) and the shop-profile / multi-location management screens. After this phase, every later feature (orders, catalog, wallet) has a real store to scope to.
>
> **Depends on:** Phase 3 (dashboard's "Add Store" CTA enters this phase).
>
> **Unblocks:** Phases 5, 6, 7 (orders/catalog/wallet are scoped per store).

## Cross-refs to audit backlog

- [H4 — `location.store` reads localStorage at module load](../high.md#h4) — multi-location management exposes the active-store selector; fix the store hydration here.

## Heads-up from PR-3A

PR-3A re-instated `/locations` as a sidebar item (the dashboard frame's
sidebar shows it between Shop Profile and Reviews) and added a placeholder
page back. **Two location-related UI surfaces exist now:**

1. The topbar **store-switcher dropdown** — built in S4.9 below; matches
   frame `1080:2968` ("Multi-Location Management - Dropwdown").
2. The sidebar **`/locations` page** — placeholder today; this phase
   needs to decide what page it renders. Plausible options: (a) the
   "Multi-Location Management" detail view (also `1080:2968`), (b) the
   "Shop Profile - Business Location" view (frame `1080:2213` /
   `1080:2593`), or (c) a not-yet-designed dedicated index. **Designer
   question raised**; default to option (a) until clarified.

## Screens

### Add New Store
| ID | Screen | Figma | Status |
|---|---|---|---|
| 1382:2312 | Add New Store - Empty (entry/landing) | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1382-2312) | ☐ |
| 1380:9654 | Add New Store (overview) | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1380-9654) | ☐ |
| 1382:13267 | Step 1 of 5: Store Details | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1382-13267) | ☐ |
| 1382:13461 | Step 2 of 5: Contact Information | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1382-13461) | ☐ |
| 1383:13832 | Step 3 of 5: Locations | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1383-13832) | ☐ |
| 1383:14023 | Step 4 of 5: Hours | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1383-14023) | ☐ |
| 1383:14243 | Step 5 of 5: Photos | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1383-14243) | ☐ |
| 1394:13015 | Store Created! (success) | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1394-13015) | ☐ |

### Shop Profile
| ID | Screen | Figma | Status |
|---|---|---|---|
| 1080:1876 | Shop Profile | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1080-1876) | ☐ |
| 1080:2213 | Shop Profile - Business Location | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1080-2213) | ☐ |
| 1080:2593 | Shop Profile - Business Location (variant) | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1080-2593) | ☐ |
| 1080:2968 | Multi-Location Management | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1080-2968) | ☐ |

> Typo to flag with designer: `1080:2968` is named "Dropwdown" in the file.

## Tickets

### S4.1 — Wizard infrastructure
**Tasks**
- Build a `<WizardShell>` at `src/features/stores/wizard/wizard-shell.tsx`:
  - Holds the 5-step state (form state, current step, validation per step).
  - Renders the step indicator from the design (numbered chips with active/complete/upcoming states).
  - "Back" / "Continue" / "Save & exit" footer controls.
  - Supports per-step Zod validation.
- Persist the in-progress wizard state in `sessionStorage` under a key keyed by partner id, so a refresh resumes.
- Route: `/stores/new` (entry) → `/stores/new/step-1` … `/stores/new/step-5` → `/stores/new/success`.

**Acceptance**
- The shell can render a sequence of arbitrary step components.
- A refresh during step 3 keeps the user on step 3 with state preserved.

---

### S4.2 — Step 1: Store Details
**Tasks**
- Fields per design (pull `get_design_context` for `1382:13267` to confirm): store name, type, description, etc.
- Zod schema for the step.

**Acceptance**
- Visual diff vs Figma within 4px.
- Continue is disabled until the schema validates.

---

### S4.3 — Step 2: Contact Information
**Tasks**
- Fields: contact name, phone, email.
- Phone uses the same component used in login (Phase 1's inline-prefix style).

**Acceptance**
- Schema requires phone in `+231...` format.

---

### S4.4 — Step 3: Locations
**Tasks**
- Address-entry form. Likely fields per design: address line 1/2, city, county, postal code or coordinates.
- If the design shows a map preview (frame `1383:13832` may or may not), defer the live-map integration to a later ticket; render a static placeholder map for now.

**Acceptance**
- A user can add at least one location; if the design supports multiple, support multiple.

---

### S4.5 — Step 4: Hours
**Tasks**
- 7-day grid with open/closed toggle and time pickers per day.
- "Apply to all days" helper if the design has it.

**Acceptance**
- The schema enforces start < end and at least one day open.

---

### S4.6 — Step 5: Photos
**Tasks**
- Drag-and-drop area + "Browse files" button.
- Multi-file upload with thumbnails.
- Remove + reorder via drag.
- Per-photo upload progress (the api-client timeout per [L5](../low.md#l5) needs raising for this — fix L5 here).

**Acceptance**
- Up to N photos (per design — confirm) can be uploaded.
- An upload that takes 20s does not abort.

---

### S4.7 — Store Created! (success)
**Tasks**
- Match frame `1394:13015`.
- Two CTAs typically: "Go to dashboard" and "Add another store".

**Acceptance**
- POST `/stores` returns the new store and the page lands here.
- Both CTAs route correctly.

---

### S4.8 — Shop Profile (view + edit)
**Tasks**
- Replace [src/features/shop-profile/shop-profile-page.tsx](../../../src/features/shop-profile/shop-profile-page.tsx) (currently placeholder) with the design from `1080:1876`.
- Tabs or sections per design: Profile, Business Location, etc.
- Pull `get_design_context` to enumerate the actual sections.

**Acceptance**
- Each section renders with mocked data.
- Edit affordances work (modal or inline depending on design).

---

### S4.9 — Multi-Location Management dropdown (H4)
**Tasks**
- Build the active-store selector in [src/layouts/partners-layout.tsx](../../../src/layouts/partners-layout.tsx) topbar (or wherever `1080:2968` shows it).
- Wire to the existing `useLocationStore`.
- **Fix H4**: replace the `localStorage.getItem` at module load with a `hydrate()` action called from `App`. Add `localStorage.clear()` to test setup.

**Acceptance**
- Switching the active store re-fetches scoped queries.
- Vitest spec can import the store without polluting localStorage.

---

## Definition of Done — Phase 4

- A user can create a store end-to-end (5 steps + success), edit shop profile, and switch between stores from the topbar.
- H4 is closed.
- Phases 5/6/7 can start.

## Delivered

_Add PR links here as tickets land._
