# Phase 1 — Auth (Scoped)

> **Goal:** Replace the existing inline-country-code login with the design's two-tab Email/Phone login flow, add the missing Forgot Password → Reset Password flow, and close the auth-security gaps from the audit (hydrate validation, refresh-token race).
>
> **Depends on:** Phase 0 (fonts, tokens, layout shell, MSW handlers, vitest baseline).
>
> **Unblocks:** Phase 2 (onboarding requires a working session and a non-buggy login).
>
> **Total effort:** ~12 hours, sliced into 2 independently reviewable PRs.

---

## Pre-flight discoveries

After reading the existing code and pulling the four Figma frames, several assumptions in the original phase plan are wrong. Adjusting scope accordingly.

### ✅ Already in place

- **Login page already has Email/Phone tabs** ([src/features/auth/login-page.tsx](../../../src/features/auth/login-page.tsx)) — the current implementation is much closer to the design than I credited. The work is *cleanup*, not a rewrite.
- **Pill input + button + logo + auth-layout components** all exist and match the design specs.
- **MSW handlers exist** for login, `/me`, refresh, **forgot-password**, **invite/accept**, and onboarding ([src/mocks/handlers/auth.ts](../../../src/mocks/handlers/auth.ts)). Phase 1 only needs to add a `reset-password` handler.
- **Eye-toggle UI works** but icon polarity is inverted (audit L1).
- **`from` redirect logic** exists but is unsafe ([login-page.tsx:36-37](../../../src/features/auth/login-page.tsx#L36-L37) — see audit M1, M5).
- **E2E spec passes** today ([e2e/login.spec.ts](../../../e2e/login.spec.ts)).

### ❌ Real work (in priority order)

- **Frame `1080:609` is a *password-reset form*, not a "sent" confirmation.** This is the biggest scope shift. It contains three password fields (Current / New / Confirm), a 3-segment strength meter, and a 5-rule checklist. There is **no** designed "we sent you an email" state — Phase 1 implements that as an in-page success message.
- **Country-code dropdown is out-of-spec.** The design's Phone tab shows a static `+231` with a decorative chevron. Current code has a working LR/US dropdown ([src/features/auth/login-page.tsx:85-131](../../../src/features/auth/login-page.tsx#L85-L131)). Replace with a static prefix (matches Liberia-only target).
- **`hydrate()` doesn't validate the token** ([src/stores/auth.store.ts:77-93](../../../src/stores/auth.store.ts#L77-L93)). Audit C1.
- **Refresh-token race condition** ([src/lib/api-client.ts:58-82](../../../src/lib/api-client.ts#L58-L82)). Audit C3.
- **`KaduPillInput` hand-lists props and has no `<label>` support** ([src/components/ui/kadu-pill-input.tsx](../../../src/components/ui/kadu-pill-input.tsx)). Audit L2 — needed by both login refactor and the new forgot-password screens.
- **No `/forgot-password` or `/reset-password` routes**.

### 🤔 Frame `1080:609` ambiguity (designer question)

The reset form has **three** password fields: `Current password`, `New password`, `Confirm password`. That's the standard *change-password* shape (used from settings), not a *reset* shape (the user forgot their password — they don't have a current one).

Three readings:

1. **Designer mistake** — the screen was authored for Phase 9 (Settings → Change Password) and ended up under Auth by accident. The Forgot-Password flow should only have New + Confirm.
2. **"Current password" = the temporary password from the reset email.** Some systems email a one-time password the user types in to authorize the reset.
3. **It's intentionally the change-password screen, used both from settings and as the post-reset flow with a pre-filled token.**

**Decision:** implement *as designed* (3 fields) so we don't drift from the canvas. Raise the question with the designer; if reading 1 is correct, removing one input is a 5-line change.

The subtitle "Enter your email to receive a password reset link" is **also** suspect on this frame (it's identical to frame `1080:591` and doesn't match the field set). Mirror the Figma copy literally; expect it to change after designer review.

### 🤔 Other decisions to make up front

1. **Phone tab country code** → **Static `+231`** with decorative chevron. Drops the existing dropdown entirely. Audit M2/M6 become moot. If multi-country is ever needed, re-add as Radix `DropdownMenu` from Phase 0's deps (now removed; would re-add).
2. **Forgot Password "sent" state** → **In-page success message** with "Resend" link. No new route. Stays on `/forgot-password`.
3. **Reset Password URL** → `/reset-password?token=<jwt-or-uuid>`. Token validated server-side on submit; if invalid, return error (mock returns 200 always for now).
4. **Password rules from frame 2.1** are 12 chars, 1 lowercase, 1 uppercase, 1 special character, 1 number. The MSW login handler currently accepts 8+ chars — leave it (login validates *existing* passwords, not new ones).
5. **Strength meter** → 3 segments coloured by passing-rule count: 0–1 = red (1 segment), 2–3 = orange (2 segments), 4–5 = green (3 segments). Label: "Weak" / "Good" / "Strong" (matches the "Good password" copy in the canvas).
6. **Typed `apiGet<T>` helper** (audit H2) → **deferred**. The current api-client unwrap works for login. Address as a stand-alone micro-PR or roll into Phase 5/7 when more endpoint variety surfaces.

---

## Cross-refs to audit backlog

This phase resolves or directly touches:

- [C1 — Auth hydrate trusts localStorage without server validation](../critical.md#c1) — wire `/auth/partner/me` validation into `hydrate()`.
- [C3 — Refresh-token race in axios interceptor](../critical.md#c3) — singleton in-flight refresh promise.
- [H1 — Login mutation uses loose error & location types](../high.md#h1) — type-tighten while in the file.
- [H7 — Test credentials drift](../high.md#h7) — reconcile [docs/TEST_CREDENTIALS.md](../../../docs/TEST_CREDENTIALS.md) with the canonical mock partner during e2e cleanup.
- [M1 — `from` redirect path validation](../medium.md#m1) — reject `//` and non-`/`-prefixed paths.
- [M2 + M6 — country-code dropdown a11y / extraction](../medium.md#m2) — **closed by deletion** (design uses static prefix).
- [M5 — `location` naming collision](../medium.md#m5) — rename to `routerLocation`.
- [L1 — Eye-icon polarity](../low.md#l1) — flip while rewriting.
- [L2 — `KaduPillInput` props + label](../low.md#l2) — extend native props, add label support.
- [L9 — E2E mixes `getByRole` and raw `#id`](../low.md#l9) — switch to `getByLabel` once L2 lands.

---

## Recommended PR sequencing

Phase 1 splits into **2 PRs**. PR-1A is server-state-touching work that must land cleanly before any UX iteration; PR-1B is purely additive (new pages + routes + handler).

| PR | Tickets | Effort | Touches |
|---|---|---|---|
| **PR-1A** | A1.1, A1.2, A1.3, A1.4, A1.5 — auth security + login cleanup | ~6h | `auth.store.ts`, `api-client.ts`, `login-page.tsx`, `kadu-pill-input.tsx`, `e2e/login.spec.ts`, `App.tsx` |
| **PR-1B** | A1.6, A1.7, A1.8, A1.9, A1.10 — forgot/reset password flow | ~6h | new `forgot-password-page.tsx`, new `reset-password-page.tsx`, new `password-strength-meter.tsx`, `routes/index.tsx`, `mocks/handlers/auth.ts`, new `e2e/forgot-password.spec.ts` |

PR-1A first because:
- Several of its fixes (C1, C3, H1, M5) are bug-shaped — easy to review independently from new UI.
- L2 (`KaduPillInput` refactor) is a prerequisite for PR-1B's new forms; landing it once avoids re-edits to PR-1B during review.
- The login spec gets re-pointed to the cleaner DOM in PR-1A; PR-1B then adds new specs without re-touching login's.

---

## Tickets — concrete scope

### A1.1 — Hydrate validates the session against `/me` [PR-1A]
**Why:** audit C1 — today a stale/forged token in localStorage gives an unbounded "logged-in" UX until the next 401.

**Concrete changes**
- In [src/stores/auth.store.ts](../../../src/stores/auth.store.ts):
  - Add `isHydrating: boolean` to the state (default `true`).
  - Make `hydrate()` async. If a token exists, fire `apiClient.get("/auth/partner/me")`. On success: set `partner` + `isAuthenticated: true`. On 401 / failure: clear storage and set `isAuthenticated: false`. Always end with `isHydrating: false`.
  - Keep the optimistic `partner` from localStorage as a "loading from cache" signal so the dashboard doesn't flash empty before the response.
- In [src/App.tsx](../../../src/App.tsx):
  - Render a centred spinner (using brand tokens) while `isHydrating === true`. Don't mount the router under StrictMode-safe behaviour.
- Existing MSW handler `GET /api/v1/auth/partner/me` already returns the partner — no handler changes.

**Acceptance**
- Pasting a known-bad token (e.g. `localStorage.setItem("kadu_partners_access_token", "bad")`) and reloading lands on `/login` with no flash of authenticated chrome.
- A valid token loads the dashboard with no flicker.
- Logging out and back in works as before.
- Vitest spec covers happy path + 401 path of `hydrate()`.

**Effort:** ~1h.

---

### A1.2 — Singleton refresh-token interceptor [PR-1A]
**Why:** audit C3 — concurrent 401s each fire their own refresh and overwrite tokens N times.

**Concrete changes**
- In [src/lib/api-client.ts](../../../src/lib/api-client.ts):
  - Introduce a module-scoped `let refreshInFlight: Promise<string> | null = null;`.
  - On the first 401 with a refresh token, set `refreshInFlight` to the refresh request that resolves with the new access token.
  - Subsequent 401s `await refreshInFlight` instead of starting their own request.
  - Clear `refreshInFlight` in both success and failure branches.
  - Re-attach `Authorization: Bearer <new>` to retried originals.
  - Replace `forceLogout()`'s `window.location.href = "/login"` with a less-destructive path (event-based or store action) — defer if scope grows; the `window.location.href` is acceptable for now.
- Optional micro-cleanup: drop the dead `kadu_partners_identity` localStorage key reference in `forceLogout()` (the key is read in `auth.store.hydrate()` but `setSession` writes it; the line in `forceLogout` itself is fine, but the comment trail can be tightened).

**Acceptance**
- A Vitest spec firing 5 concurrent 401s results in **exactly one** call to `/auth/partner/refresh` and 5 retried originals, all using the same new token.
- A failing refresh logs the user out cleanly with no unhandled rejections.

**Effort:** ~1.5h.

---

### A1.3 — `KaduPillInput` refactor [PR-1A]
**Why:** audit L2 — needed by both login cleanup (A1.4) and the new forgot/reset screens (A1.7, A1.8).

**Concrete changes**
- Extend `React.InputHTMLAttributes<HTMLInputElement>` so `name`, `onBlur`, `onKeyDown`, `pattern`, `disabled`, `aria-*` all forward.
- Accept a `label` prop. When `id` + `label` are both present, render a visually-hidden `<label htmlFor={id}>`.
- Provide both `onChange` (native `(e: ChangeEvent) => void`) and `onValueChange` (string-only `(value: string) => void`). Existing login uses `onChange={setX}` with the string form — switch those to `onValueChange={setX}` so the native `onChange` is free for forms that need the event.
- Forward a `ref` via `React.forwardRef`.

**Acceptance**
- Existing login still works (or is updated in the same PR).
- A consumer can write `<KaduPillInput id="email" label="Email" name="email" type="email" autoComplete="email" />` and have screen readers announce "Email".
- New unit test covers the label-rendering branch.

**Effort:** ~1h.

---

### A1.4 — Login page cleanup [PR-1A]
**Why:** audit H1, M1, M5, L1, M2/M6 — close several small audit items in one pass while we're already in the file.

**Concrete changes**
- In [src/features/auth/login-page.tsx](../../../src/features/auth/login-page.tsx):
  - **H1**: type the mutation's `onError` as `AppError` (not `{ message?: string }`); `import type { Location } from "react-router-dom"` so `from?: Location` references router's `Location`, not the DOM global.
  - **M1**: validate `from.pathname` before redirecting — must be a non-empty string starting with `/` and not `//`. Fall back to `/dashboard`.
  - **M5**: rename the `location` variable to `routerLocation` to remove the collision with `useLocationStore`.
  - **L1**: flip eye-icon polarity. Hidden password → open `Eye` ("click to show"). Visible password → `EyeOff` ("click to hide").
  - **M2/M6 — drop the dropdown**: replace the `countryPrefix` IIFE-style block with a static `+231` prefix on the Phone tab, matching frame `1080:670`. Remove `COUNTRY_CODES`, `countryIdx`, `showCodes`, the dropdown markup, and the `ChevronDown` import (or keep the chevron icon as a static visual element if the design treats it that way — keep it).
  - Update the `subtitle` rendering to use `text-kadu-description` (PR-0b's new `#7a7a7a` token) — currently uses `text-kadu-gray` (`#686b6a`).
- Drop the now-unused `useLocationStore` import if `setLocations` isn't used after the cleanup. (Note: it currently IS used post-login to seed locations into the store. Keep.)

**Acceptance**
- Visual diff against Figma frames `1080:481` (Email tab) and `1080:670` (Phone tab) is within ~4px.
- The country-code dropdown code is fully deleted (`grep -r "showCodes\|COUNTRY_CODES\|countryIdx" src/` returns nothing).
- The mutation's `onError` exposes `code` / `status` from `AppError`.
- Eye-icon polarity matches platform convention.
- The `from` redirect rejects `//evil.com` and falls back to `/dashboard`.

**Effort:** ~1.5h.

---

### A1.5 — E2E updates [PR-1A]
**Why:** the dropdown-removal and `KaduPillInput` label refactor change the DOM the existing spec asserts against.

**Concrete changes**
- In [e2e/login.spec.ts](../../../e2e/login.spec.ts):
  - Drop the "shows country code selector on phone tab" test (the dropdown is gone).
  - Replace `page.locator("#credential")` and `page.locator("#password")` with `page.getByLabel("Email")` / `page.getByLabel("Phone number")` / `page.getByLabel("Password")` (labels added by L2).
  - Update the email-tab "active by default" test to assert the `aria-selected` attribute or the underline border, not the placeholder string.
  - Add an `expect(page.getByText("+231")).toBeVisible()` on the Phone tab to ensure the static prefix renders.
- In [e2e/helpers/auth.ts](../../../e2e/helpers/auth.ts):
  - The phone value `5550005555` is currently fed verbatim and the +231 prefix is implicit. Confirm with the designer whether the input should accept just the local digits (with `+231` rendered as a non-input prefix) or the full `+231...` string. **Default:** local-only, prefix is presentational.
  - Update `TEST_CREDENTIALS` if H7 (canonical credentials) is reconciled here — point to the mock partner phone `+231770001234` (local: `770001234`).

**Acceptance**
- All login specs pass headlessly.
- No `#id`-only locators remain in `e2e/login.spec.ts` (audit L9).
- The axe-core scan still reports zero critical/serious violations.

**Effort:** ~1h.

---

### A1.6 — Password strength meter component [PR-1B]
**Why:** the reset-password form needs it; extracting up-front lets it be unit-tested and reused.

**Concrete changes**
- New file `src/components/ui/password-strength-meter.tsx`:
  - Props: `password: string`, `requirements?: PasswordRule[]`. Default rules (matching Figma `1080:609`):
    - At least 12 characters
    - Include 1 lowercase letter
    - Include 1 uppercase letter
    - Include 1 special character
    - Include 1 number
  - Renders three rounded bars + a "Weak" / "Good" / "Strong" label + a checklist with tick (`Check`) / cancel (`X`) icons per rule.
  - Pure: derives state from `password` only. No internal state.
  - Bar colours: 0–1 rules pass → 1 red bar; 2–3 → 2 orange bars; 4–5 → 3 green bars.
- Export a helper `evaluatePassword(password, rules)` returning `{ passed, failed, score, label }` so `<KaduPillButton disabled>` can gate on `score >= 5`.

**Acceptance**
- Vitest spec covers all 5 rule branches + edge cases (empty string, all rules pass, single rule passes).
- Visual diff against `1080:609` strength-meter region within ~4px.

**Effort:** ~1.5h.

---

### A1.7 — Forgot Password page [PR-1B]
**Why:** new screen — frame `1080:591`. The MSW handler already exists.

**Concrete changes**
- New file `src/features/auth/forgot-password-page.tsx`:
  - Layout matches `1080:591`: KaduLogo with title "Forgot Password?" and subtitle "Enter your email to receive a password reset link", an email pill input, and a "Get Password Reset Link" CTA.
  - On submit: `apiClient.post("/auth/partner/forgot-password", { email })`.
  - On success (mock returns `{ sent: true }`): swap the form for an in-page success state — heading "Check your email", body "If an account exists for {email}, we've sent a password reset link.", a "Resend" link that re-fires the mutation, and a "Back to log in" link. Stay on `/forgot-password`.
- Add the route under the existing `<AuthLayout>` wrapper in [src/routes/index.tsx](../../../src/routes/index.tsx).
- Wire the "Forgot password?" link in [login-page.tsx](../../../src/features/auth/login-page.tsx#L243) to `/forgot-password` (currently a styled `<p>` that doesn't navigate).

**Acceptance**
- Visual diff vs `1080:591` within ~4px.
- Submitting fires `POST /auth/partner/forgot-password` (verifiable via Network tab).
- Success state renders without a route change. "Resend" re-fires the request. "Back to log in" navigates.
- Empty / invalid emails show inline validation; submit disabled until valid.

**Effort:** ~2h.

---

### A1.8 — Reset Password page [PR-1B]
**Why:** new screen — frame `1080:609`.

**Concrete changes**
- New file `src/features/auth/reset-password-page.tsx`:
  - Route: `/reset-password` with the token read from `useSearchParams().get("token")`. If absent or empty, render an error state with a "Request a new link" CTA pointing at `/forgot-password`.
  - Three pill inputs: "Current password", "New password", "Confirm password". Each with eye-toggle (using L1-corrected polarity).
  - Render `<PasswordStrengthMeter password={newPassword} />` between the inputs and the CTA.
  - Validation:
    - All three fields non-empty.
    - `newPassword === confirmPassword`.
    - All 5 rules pass (`evaluatePassword(newPassword).score === 5`).
    - Submit button enables only when all true.
  - On submit: `apiClient.post("/auth/partner/reset-password", { token, currentPassword, newPassword })`. (Field set as designed; see "Frame 2.1 ambiguity" above.)
  - On success: navigate to `/login` with a `state: { resetSuccess: true }` flag; login-page shows a one-time success banner ("Password updated. Sign in with your new password.").
- Add a new MSW handler in [src/mocks/handlers/auth.ts](../../../src/mocks/handlers/auth.ts):
  - `POST /api/v1/auth/partner/reset-password` — accepts the body, validates that `token` is non-empty, returns `{ ok: true }` after a 600ms delay. Returns 400 if the token is missing.

**Acceptance**
- Visual diff vs `1080:609` within ~4px (modulo the designer-question fields).
- Strength meter and rule checklist update live as the user types.
- Submitting POSTs to the new handler and lands on `/login` with the success banner.
- A missing `?token=` query param renders the error state.

**Effort:** ~2.5h.

---

### A1.9 — Routes wire-up + login banner [PR-1B]
**Concrete changes**
- In [src/routes/index.tsx](../../../src/routes/index.tsx), under the `<AuthLayout>` route, add:
  - `<Route path="/forgot-password" element={<ForgotPasswordPage />} />`
  - `<Route path="/reset-password" element={<ResetPasswordPage />} />`
- In [login-page.tsx](../../../src/features/auth/login-page.tsx), at the top of the form, render a one-time success banner when `useLocation().state?.resetSuccess === true`. Clear the state after first render via `navigate(".", { replace: true, state: null })` so a refresh doesn't re-show it.

**Acceptance**
- Direct-loading `/forgot-password` and `/reset-password` works.
- The login banner appears once after a successful reset and is gone on refresh.

**Effort:** ~30min.

---

### A1.10 — E2E for forgot/reset flow [PR-1B]
**Concrete changes**
- New file `e2e/forgot-password.spec.ts`:
  - "renders entry form": loads `/forgot-password`, asserts heading + email input + CTA.
  - "shows success state after submit": fills email, clicks CTA, asserts success heading visible. Clicks "Resend" — assert request fires twice.
  - "Back to log in returns to /login": from success state.
  - axe-core scan on both states.
- New file `e2e/reset-password.spec.ts`:
  - "shows error without token": loads `/reset-password` (no `?token`), asserts error CTA.
  - "submit disabled until rules pass": loads `/reset-password?token=ok`, fills weak password, asserts CTA disabled. Fills strong password matching all rules, fills confirm to match, asserts CTA enabled.
  - "submits and redirects to /login with banner": completes form, expects `/login` URL and the success banner text.
  - axe-core scan.

**Acceptance**
- Both specs pass headlessly.
- axe-core scans report zero critical/serious violations.

**Effort:** ~1.5h.

---

## Risks & unknowns

1. **Frame `1080:609` field set** — see "Designer question" above. If the designer confirms reading 1 (mistake), drop "Current password" from the form and the handler. 5-line change.
2. **Phone tab — multi-country dropdown** — the design's chevron may indicate an intended dropdown. If a partner from outside Liberia ever uses the app, a static `+231` is wrong. Defer until the backend actually supports non-LR partners.
3. **`forceLogout()` behaviour** — A1.2 considers replacing `window.location.href` but defers it. Watch for: refresh flow that throws away unsaved form state (currently login is the only route that has a form → low risk).
4. **MSW `/auth/partner/forgot-password` handler** — currently always returns 200, regardless of whether the email exists. A1.7's success state implicitly relies on this enumeration-resistance ("If an account exists for {email}…") — keep it.
5. **`KaduPillInput` back-compat in A1.3** — splitting `onChange` (native) from `onValueChange` (string-only) means existing call sites need a tiny update. Fewer than 5 call sites today; trivial.
6. **Login banner state cleanup** — `navigate(".", { replace: true, state: null })` in an effect can race with React 19 StrictMode's double-invoke. Test carefully or guard with a `useRef` flag.

---

## Definition of Done — Phase 1

- All four design frames are implemented and routed.
- A user can: log in via Email tab, log in via Phone tab, click "Forgot password?", get the reset link, set a new password, return to login, sign in with the new credentials.
- C1, C3, H1, M1, M5, L1, L2 are closed; M2/M6 are closed by deletion.
- L9 (e2e selectors) is closed.
- `npm run lint`, `npm test`, `npm run test:coverage`, `npm run build` all green.
- Phase 2 can start.

## Delivered

_Add PR links here as tickets land._

- [ ] PR-1A — Auth security + login cleanup
- [ ] PR-1B — Forgot/Reset Password flow
