# Phase 1 — Auth

> **Goal:** Replace the existing inline-country-code login with the design's two-tab Email/Phone login flow, and add the missing Forgot Password flow.
>
> **Depends on:** Phase 0 (fonts, tokens, layout shell, MSW).
>
> **Unblocks:** Phase 2 (onboarding requires a working session).

## Cross-refs to audit backlog

This phase resolves or directly touches:

- [C1 — Auth hydrate trusts localStorage without server validation](../critical.md#c1) — wire `/auth/partner/me` validation into `hydrate()` while we're in the auth code.
- [C3 — Refresh-token race in axios interceptor](../critical.md#c3) — fix while in `api-client.ts`.
- [H1 — Login mutation uses loose error & location types](../high.md#h1) — type-tighten while rewriting login.
- [H2 — API envelope unwrap is unsafe](../high.md#h2) — start the typed `apiGet<T>` helper here, since login is the first real consumer.
- [M1 — `from` redirect path validation](../medium.md#m1) — validate while rewriting login.
- [M2 + M6 — country-code dropdown a11y / extraction](../medium.md#m2) — **deleted, not fixed.** Design uses tabs.
- [M5 — `location` naming collision](../medium.md#m5) — clean up while rewriting.
- [L1 — Eye-icon polarity](../low.md#l1) — flip while rewriting.

## Screens

| ID | Screen | Figma | Status |
|---|---|---|---|
| 1080:481 | 1. Log In - Email | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1080-481) | ☐ |
| 1080:670 | 1.1 Log In - Phone Number | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1080-670) | ☐ |
| 1080:591 | 2. Forgot Password? (entry) | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1080-591) | ☐ |
| 1080:609 | 2.1 Forgot Password? (sent state) | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1080-609) | ☐ |

## Tickets

### A1.1 — Refactor login to two-tab Email/Phone screen
**Tasks**
- Rewrite [src/features/auth/login-page.tsx](../../../src/features/auth/login-page.tsx):
  - Replace the inline country-code dropdown with two tabs ("Log in with Email", "Log in with Phone") matching the Figma. Active tab uses `border-b-[1.5px] border-kadu-text`, inactive uses `text-kadu-description`.
  - Email tab: Email input + Password input + Log In button + "Forgot password?" link.
  - Phone tab: Phone input (with +231 prefix shown inline as a static affix, *not* a dropdown — confirm with designer in Phase 1.1 review) + Password input + Log In button + "Forgot password?" link.
  - Single submit form, but the field set switches with the tab.
- Page background `bg-kadu-bg`, page title `text-kadu-text` Geist, subtitle `text-kadu-muted` Satoshi.
- Type-tighten: `import type { Location } from "react-router-dom"`, use `AppError` for the mutation error type (H1).
- Validate `from.pathname` before redirecting (M1).
- Rename `location` variable → `routerLocation` to remove the collision (M5).
- Flip eye-icon polarity (L1).

**Acceptance**
- Visual diff against Figma frame `1080:481` and `1080:670` is within 4px on the desktop breakpoint.
- The country-code dropdown code is fully deleted (`grep -r "showCodes" src/` returns nothing).
- Existing Playwright login spec passes after selectors are updated to match the new structure.
- No use of `font-['…']` arbitrary classes (uses tokens from F0.1).

**Notes**
- The Phone screen design shows just a phone number field. If the designer expects multi-country, raise it; for Liberia-only an inline `+231` prefix is enough.

---

### A1.2 — Build Forgot Password flow
**Tasks**
- Create `src/features/auth/forgot-password-page.tsx` matching frame `1080:591`:
  - Same layout as login (logo + heading + subtitle).
  - Single Email-or-Phone input.
  - Primary CTA: "Send reset link".
  - Secondary link: "Back to log in".
- Create the sent state matching frame `1080:609`:
  - Either a separate route or an in-page state toggle (preferred: in-page state — same component, swap content on success).
  - Confirmation heading + secondary text + "Resend" link + "Back to log in".
- Add route `/forgot-password` in [src/routes/index.tsx](../../../src/routes/index.tsx) under the auth layout.
- Wire the "Forgot password?" link in login to `/forgot-password`.

**Acceptance**
- `/forgot-password` renders the entry state.
- Submitting fires `POST /auth/partner/forgot-password` (mock returns 200 after a 500ms delay).
- After success, the page swaps to the sent state without a route change.
- "Resend" re-fires the request.
- "Back to log in" links navigate correctly from both states.

**Notes**
- Reuse `KaduPillInput` and `KaduPillButton` — the design clearly uses the same primitives.
- Add an MSW handler for `/auth/partner/forgot-password` in [src/mocks/handlers/auth.ts](../../../src/mocks/handlers/auth.ts) (returns 200 OK, ignores email validity at first).

---

### A1.3 — Wire `/auth/partner/me` validation into hydrate (C1)
**Tasks**
- In [src/stores/auth.store.ts](../../../src/stores/auth.store.ts), turn `hydrate()` into an async action:
  - If a token exists in localStorage, fire `apiGet<Partner>("/auth/partner/me")`.
  - On success, set `isAuthenticated: true` and `partner` to the response.
  - On 401 / failure, run `forceLogout()`.
  - Set an `isHydrating` flag on the store while in flight.
- In [src/App.tsx](../../../src/App.tsx), gate the router on `!isHydrating` — render a centred spinner using the brand token until hydration resolves.

**Acceptance**
- Pasting a known-bad token into localStorage and reloading lands on `/login` with no flash of authenticated chrome.
- A valid token loads the dashboard with no flicker.
- Vitest spec covers the happy path and the 401 path.

---

### A1.4 — Fix refresh-token race (C3)
**Tasks**
- In [src/lib/api-client.ts](../../../src/lib/api-client.ts), introduce a module-scoped `let refreshInFlight: Promise<string> | null = null;`.
- On the first 401 with a token, set `refreshInFlight` to the refresh request.
- Subsequent 401s `await refreshInFlight` instead of starting their own.
- Resolve with the new access token; clear `refreshInFlight` in both success and error branches.
- Re-attach `Authorization: Bearer <newToken>` to retried originals.

**Acceptance**
- A test (Vitest with mocked axios) firing 5 concurrent 401s results in exactly **one** call to `/auth/partner/refresh` and 5 retried originals.
- A failed refresh logs everyone out cleanly without unhandled rejections.

---

### A1.5 — Update login e2e + add forgot-password e2e
**Tasks**
- Update [e2e/login.spec.ts](../../../e2e/login.spec.ts) selectors to the new tab structure: prefer `getByRole("tab", { name: "Log in with Email" })`, `getByLabel("Email")`, `getByLabel("Password")`.
- Add a new spec: load `/forgot-password`, fill an email, submit, assert the sent state heading shows up, click "Resend".
- Run the axe-core scan on `/forgot-password` too.
- Tackle [L9 — E2E mixes `getByRole` and raw `#id`](../low.md#l9) by removing the remaining `#credential` locator (depends on L2 / KaduPillInput accepting a label prop).

**Acceptance**
- Both specs pass headlessly.
- No `#id`-only locators remain in the e2e suite.

---

## Definition of Done — Phase 1

- All four design frames are implemented and routed.
- A user can log in via Email tab, log in via Phone tab, click "Forgot password?", get the reset email, and return to login.
- C1, C3, H1, M1, M5, L1 are closed.
- L9 is closed (e2e a11y selectors clean).
- Phase 2 can start.

## Delivered

_Add PR links here as tickets land._
