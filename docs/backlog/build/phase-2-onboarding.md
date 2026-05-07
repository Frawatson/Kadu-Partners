# Phase 2 — Onboarding

> **Goal:** Cover the partner-creation path: an invite link → set password → tell us about yourself → land on the dashboard.
>
> **Depends on:** Phase 1 (auth must work; onboarding ends with an authenticated session).
>
> **Unblocks:** Phase 3 (dashboard is the post-onboarding landing).

## Cross-refs to audit backlog

- [H7 — Test credentials drift](../high.md#h7) — Phase 2 introduces multiple new mock partners (invitee vs. existing); this is the right time to settle on a canonical set.
- [L2 — `KaduPillInput` props + label](../low.md#l2) — onboarding adds many more inputs; do the prop refactor before duplicating the limitation everywhere.

## Screens

| ID | Screen | Figma | Status |
|---|---|---|---|
| 1529:8168 | Invite Landing Screen | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1529-8168) | ☐ |
| 1080:503 | Create Account - Password (Empty) | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1080-503) | ☐ |
| 1531:10067 | Create Account - Password (Filled) | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1531-10067) | ☐ |
| 1080:524 | Tell us about yourself - Empty | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1080-524) | ☐ |
| 1531:10405 | Tell us about yourself - Filled | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1531-10405) | ☐ |

> Note: the Figma file has duplicate frames for "Invite Landing", "Tell us about yourself - Empty/Filled" — confirmed with the user as the same screen, so we build once.

## Tickets

### O2.1 — Refactor `KaduPillInput` so onboarding forms are sane (L2)
**Tasks**
- Extend `React.InputHTMLAttributes<HTMLInputElement>` so `name`, `onBlur`, `onKeyDown`, `pattern`, `disabled`, `aria-*` all forward.
- Accept a `label` prop and render a visually-hidden `<label htmlFor={id}>` when both are present.
- Switch `onChange` to the native `(e) => void` signature (preserve a backward-compat path if needed for existing login).

**Acceptance**
- Existing login still works (or is updated in the same PR).
- A consumer can `<KaduPillInput id="email" label="Email" name="email" type="email" autoComplete="email" />` and screen readers announce "Email".

---

### O2.2 — Invite Landing Screen
**Tasks**
- Route: `/invite/:token` (auth layout).
- Page reads the `:token` param, fetches `/auth/partner/invite/:token` to get the inviter's name + business + role.
- Renders the welcome heading, description, and a single primary CTA "Get Started".
- CTA navigates to `/invite/:token/create-password`.
- Errors (token expired/invalid) render an error state — design doesn't show one explicitly, so reuse the page-error-boundary pattern with a clear message.

**Acceptance**
- A valid invite token renders the welcome card with the inviter's details.
- An invalid token shows an error and a "Back to log in" link.
- MSW handler returns a fixture invite for token `valid-invite-token`, 404 for anything else.

---

### O2.3 — Create Account - Password
**Tasks**
- Route: `/invite/:token/create-password`.
- Two password inputs: "Password" + "Confirm Password" (both pill, both with eye toggle).
- Real-time validation (matches design's filled-state hints):
  - At least 8 characters
  - One uppercase
  - One number
  - Both fields match
- Submit posts `{ token, password }` to `/auth/partner/accept-invite`, receives `{ partner, accessToken, refreshToken }`, sets the session, redirects to `/onboarding/profile`.
- Empty state matches `1080:503`; filled state with validation chips matches `1531:10067`.

**Acceptance**
- Submit is disabled until all rules pass.
- Validation chips reflect the current state of the password (green tick / gray dot per rule).
- A successful submit lands on the next screen with a session set.
- MSW handler at `/auth/partner/accept-invite` returns a session.

**Notes**
- This is the right place to confirm with the designer: is "Confirm Password" a separate input or inline matching? The current design list says "Password Empty/Filled" — pull design context for `1531:10067` to confirm fields when this ticket starts.

---

### O2.4 — Tell us about yourself
**Tasks**
- Route: `/onboarding/profile`.
- Form fields per design: First name, Last name, Phone number, (and any others that surface on inspection).
- Submit posts to `/partner/profile` and sets the partner state in the auth store, then `navigate("/")`.
- Empty state matches `1080:524`; filled-with-typed-values state matches `1531:10405`.
- Skip / "Save & continue" CTA per design.

**Acceptance**
- Form values persist on browser back/forward.
- Successful submit redirects to `/` (dashboard).
- MSW handler at `/partner/profile` echoes the body back wrapped in the envelope.

---

### O2.5 — Wire onboarding into auth store + routes
**Tasks**
- Add an `onboardingComplete: boolean` field to the partner shape (returned by `/auth/partner/me`).
- In [src/routes/require-auth.tsx](../../../src/routes/require-auth.tsx), if authenticated but `onboardingComplete === false`, redirect to `/onboarding/profile` (so a half-onboarded refresh resumes correctly).
- Update mock data + handlers to include this flag.

**Acceptance**
- A fresh invite-flow login lands on `/onboarding/profile`, not `/`.
- Reloading mid-onboarding keeps the user on the right step.
- A fully-onboarded partner reload still goes to `/`.

---

## Definition of Done — Phase 2

- A new partner can go from invite link → password set → profile → dashboard, fully mocked.
- All five Figma frames are matched within ~4px tolerance.
- L2 is closed.
- Phase 3 can start.

## Delivered

_Add PR links here as tickets land._
