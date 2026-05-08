# Medium

UX, accessibility, missing tests, and ergonomics. Most are small enough to bundle with adjacent feature tickets.

---

## M1
**`from` redirect has no path validation (open-redirect risk)**

- **Area:** auth
- **Refs:** [src/features/auth/login-page.tsx:36-37](../../src/features/auth/login-page.tsx#L36-L37)

### Problem
`from` is read straight from `location.state` and passed to `navigate(from, { replace: true })`. Since `state` is user-controllable through deep links and `<Navigate state={...}>`, a crafted state could send the user to an unexpected route. If the app ever migrates to absolute URLs in `navigate`, this becomes an open-redirect.

### Fix
- Validate before redirecting:
  - `from.pathname` must be a non-empty string starting with `/`.
  - Reject `//` (protocol-relative) and `/login` (loop) targets.
  - Fall back to `/` on failure.

### Acceptance
- A login with `state={{ from: { pathname: "//evil.com" } }}` lands on `/`, not on `//evil.com`.
- Normal post-login redirects still work.

---

## M2
**Country-code dropdown lacks click-outside / Escape / kbd nav**

- **Area:** a11y · ui
- **Refs:** [src/features/auth/login-page.tsx:86-131](../../src/features/auth/login-page.tsx#L86-L131)

### Problem
`showCodes` is toggled by the trigger only. There's no listener to close on outside click or Escape. The menu items are not exposed as a `listbox`/`option` set and aren't reachable via arrow keys. Positioned with `z-50` and no portal, so any future overflow-hidden ancestor will clip it.

### Fix
Use Radix `DropdownMenu` (already a dep) or implement:
- `useEffect` listener on `keydown` for Escape.
- Outside-click via a ref + document listener.
- Roving `tabindex` and arrow-key navigation across options.
- Render in a portal.

### Acceptance
- `axe-core` reports no a11y violations on the dropdown.
- Tab + Enter + arrows fully drives the dropdown without a mouse.
- Clicking outside closes it.

---

## M3
**Topbar search input is decorative noise**

- **Area:** ui · a11y
- **Refs:** [src/layouts/partners-layout.tsx:217-224](../../src/layouts/partners-layout.tsx#L217-L224)

### Problem
`<input placeholder="Search orders…">` is uncontrolled, has no label (placeholder is not a label per WCAG 2.5.3), no `aria-label`, no form, no submit handler, and its state is not tracked anywhere.

### Fix
- Either implement search (likely a TanStack Query against the orders endpoint, debounced) with a proper `<label>` and `aria-label`.
- Or remove it from the layout until a feature ticket lands.

### Acceptance
- The input either does something or isn't there.
- If implemented, screen readers announce its purpose.

---

## M4
**Notification bell red-dot is misleading**

- **Area:** ui · a11y
- **Refs:** [src/layouts/partners-layout.tsx:227-230](../../src/layouts/partners-layout.tsx#L227-L230)

### Problem
The bell icon shows a red dot at all times, with no `aria-label` and no click handler. Users will learn to ignore it; once notifications ship, the indicator is meaningless.

### Fix
- Hide the dot until there is at least one unread notification.
- Wire the button to open a notifications panel (or remove until then).
- Add `aria-label` and `aria-live="polite"` semantics.

### Acceptance
- No dot when there are zero unread notifications.
- Screen readers announce "Notifications, N unread".

---

## M5
**`location` naming collision in login page**

- **Area:** ui
- **Refs:** [src/features/auth/login-page.tsx](../../src/features/auth/login-page.tsx)

### Problem
The file uses `useLocation` (React Router), a local `location` variable, and `useLocationStore` (Zustand). Every "location" reference becomes ambiguous to a reader.

### Fix
Rename:
- Router hook result → `routerLocation` or destructure to `from`.
- Keep store import as `useLocationStore`.

### Acceptance
- A reader can tell which "location" is which without a re-read.

---

## M6
**Country-code selector should be extracted before complexity grows**

- **Area:** ui
- **Refs:** [src/features/auth/login-page.tsx:85-131](../../src/features/auth/login-page.tsx#L85-L131)

### Problem
The inline IIFE-style JSX builder for the country-prefix UI is borderline against the SonarJS `cognitive-complexity: 15` rule. Adding a forgot-password flow or a third country will trip it.

### Fix
Extract `<CountryCodeSelect value onChange options />` to `src/components/ui/country-code-select.tsx` (likely useful in onboarding too).

### Acceptance
- `login-page.tsx` no longer contains the inline dropdown JSX.
- The new component has its own simple Vitest spec.

---

## M7
**Type-aware ESLint rules not enabled**

- **Area:** build
- **Refs:** [eslint.config.js](../../eslint.config.js), [src/main.tsx:29](../../src/main.tsx#L29)

### Problem
ESLint uses `@typescript-eslint/recommended` (non-type-checked). High-value rules (`no-floating-promises`, `no-misused-promises`, `prefer-nullish-coalescing`) require `parserOptions.project`. As a concrete consequence: `bootstrap()` is invoked without a `.catch()` in `main.tsx` — a rejection during MSW startup or the dynamic import would crash silently.

### Fix
- Add `parserOptions.project: "./tsconfig.json"` and the `recommended-type-checked` config (or selectively enable the rules above).
- Fix the resulting lint errors. At minimum add `.catch((err) => { /* show fatal error UI */ })` in `bootstrap()`.

### Acceptance
- `npm run lint` runs the type-checked rules.
- `bootstrap()` cannot reject without surfacing the error.

---

## M8
**Zero Vitest tests; coverage thresholds disabled**

- **Area:** tests
- **Refs:** [vite.config.ts:47-49](../../vite.config.ts#L47-L49), [src/lib/utils.ts](../../src/lib/utils.ts), [src/lib/money.ts](../../src/lib/money.ts)

### Problem
No `*.test.ts` files exist despite Vitest, RTL, and a coverage script being wired up. Coverage thresholds are commented with a TODO. Two specific footguns in pure code:
- `getInitials(" ")` calls `parts[0][0]` on an empty string and crashes on `undefined.toUpperCase()`.
- `parseToCents` returns `NaN` silently on bad input.

### Fix
- Add Vitest specs for `money.ts` (parse/format edge cases) and `utils.ts` (`getInitials` empty/whitespace/single-name cases).
- Fix the bugs surfaced.
- Re-enable coverage thresholds with a starting target, e.g. 60% lines.

### Acceptance
- `npm run test` shows passing specs.
- `getInitials("   ")` returns `"?"` (or your chosen sentinel) without throwing.
- `parseToCents("abc")` either throws with a clear message or returns a tagged failure.

---

## M9 — RESOLVED (PR-5A)
**`ReturnsPage` exists but is unrouted**

- **Area:** layout
- **Refs:** [src/routes/index.tsx](../../src/routes/index.tsx)

### Problem
A `ReturnsPage` component exists but is not imported in the route tree and not in `navItems`. Users cannot reach it.

### Fix
- Either delete the file (defer the feature) or wire it up: add the route under the partners layout and add a sidebar entry.
- Decide alongside the Figma roadmap whether Returns is in scope for the first build.

### Acceptance
- `ReturnsPage` is either reachable from the sidebar or removed from the repo.

### Resolution
PR-5A deleted `src/features/returns/returns-page.tsx` (and the empty
parent directory). Returns is the third tab inside the Orders list per
the design (frame `1258:9424`), not a separate page — so there's no
route or sidebar entry to add.

---

## M10 — RESOLVED (PR-5B)
**`ConfirmDialog` is not a real dialog**

- **Area:** a11y · ui
- **Refs:** [src/components/ui/kadu-dialog.tsx](../../src/components/ui/kadu-dialog.tsx)

### Problem
A floating div without `role="dialog"`, `aria-modal`, focus trap, focus restore, or Escape-to-close. The README explicitly calls out pickup-confirmation flows as "immutable, requires strong confirm dialog". Today's component is unsafe for that.

### Fix
- Replace with Radix `Dialog` (already a dep): handles focus management, scroll lock, Escape, and aria automatically.
- Provide a thin `<KaduConfirmDialog>` wrapper that styles it consistently.

### Acceptance
- `axe-core` reports no a11y violations on the dialog.
- Tab is trapped inside the dialog while open.
- Closing returns focus to the trigger.

### Resolution
PR-5B added `@radix-ui/react-dialog` as a direct dep and built
`KaduDialog` + `KaduConfirmDialog` in
[src/components/ui/kadu-dialog.tsx](../../src/components/ui/kadu-dialog.tsx).
The old fake `ConfirmDialog` in `src/components/ui.tsx` was deleted (no
consumers). First real usages are the Cancel-Order confirmation
(destructive variant) and the Confirm-Pickup flow on the Order Detail
page. Radix gives us focus trap, scroll lock, Escape-to-close, focus
return, and aria-modal/labelledby/describedby wiring out of the box.
