# Phase 2 — Onboarding (Scoped)

> **Goal:** Cover the partner-creation path: invite link → set password → tell us about yourself → land on the dashboard.
>
> **Depends on:** Phase 1 (auth must work; onboarding ends with an authenticated session). KaduPillInput's L2 refactor already shipped in PR-1A.
>
> **Unblocks:** Phase 3 (dashboard is the post-onboarding landing).
>
> **Total effort:** ~10 hours, sliced into 2 independently reviewable PRs.

---

## Pre-flight discoveries

After pulling the Figma frames the original phase plan needs material adjustment.

### ✅ Already in place (from earlier phases)

- **`KaduPillInput` refactor (audit L2)** — already shipped in PR-1A. Native props, label support, `onValueChange`, ref. The original O2.1 ticket is dropped from this scope.
- **`mockNonOnboardedPartner`** fixture exists in [src/mocks/data/index.ts](../../../src/mocks/data/index.ts) with `setupProgress.profileComplete: false` (added in PR-0c). Phase 2 wires the redirect that consumes it.
- **MSW handlers exist** for both onboarding endpoints in [src/mocks/handlers/auth.ts](../../../src/mocks/handlers/auth.ts):
  - `POST /auth/partner/invite/accept` → returns `{ accessToken, refreshToken }` (note: does NOT currently return `partner` — see real-work item below).
  - `POST /auth/partner/onboarding` → returns `{ partner: mockPartner }`.
- **Eye-toggle pattern + EyeToggle component pattern** from Phase 1B is reusable — same shape used here.
- **Tokens (`rounded-pill`, `rounded-button`, `rounded-card`, `text-kadu-description`, `font-inter`)** from PR-0b are ready for use.

### ❌ Real work (in priority order)

- **Invite Landing is simpler than the original plan said.** The frame is *generic* — no inviter name, no business name, no role displayed. It's a static welcome screen with a single "Join Kadu Partners" CTA. No `GET /auth/partner/invite/:token` fetch is needed for it to render; the token is only validated when the user submits a password on the next screen.
- **Create Account has NO strength meter.** Different from the Reset Password screen that DID have one (Phase 1B). Frame `1080:503` shows two pill inputs (Enter password, Confirm Password) with eye toggles, a Continue CTA, and the footer. Validation is simpler: non-empty + match + minimum length (≥ 8 per the existing MSW handler).
- **"Tell us about yourself" has FOUR fields, not three.** Frame `1080:524` shows: First Name, Last Name, Phone (with `+231` static prefix matching login), and **Role** (a dropdown — not in the original plan).
- **No `<select>`-style component exists in the codebase.** The Role field needs one. Build a thin `<KaduPillSelect>` over a native `<select>` (cheap, accessible) rather than reaching for Radix.
- **`accept-invite` MSW handler doesn't return `partner`.** Today it only returns tokens. Auth flow needs the partner so we can `setSession()`. Tighten the handler to also return `mockNonOnboardedPartner`.
- **No onboarding gate in `RequireAuth`.** Today it only checks `isAuthenticated`. Phase 2 adds: if authenticated AND `partner.setupProgress.profileComplete === false`, redirect to `/onboarding/profile`.
- **No new `onboardingComplete` field needed.** The original plan suggested adding one, but `partner.setupProgress.profileComplete` already exists on the type and the mock data. Use it.

### 🤔 Decisions to make up front

1. **Invite landing fetch?** **No.** The design is generic; render statically. If the backend later wants to display "Hi {inviter name}, you've been invited by {business}", we add the fetch then. The token only needs to be validated *server-side* when the user submits the password.
2. **Phone-tab country code on "Tell us about yourself"** → **Static `+231`** (matches frame and matches Phase 1's login decision).
3. **Role dropdown options** — confirm with the designer. Looking at `PartnerProfile["role"]`: `"OWNER" | "MANAGER"`. The mock partner is `OWNER`. **Default**: ship with `Owner` and `Manager` options; revisit if the designer wants additional roles like Accountant (which appears in the type used by Phase 9 settings).
4. **Route shape**:
   - `/invite/:token` → Invite Landing.
   - `/invite/:token/create-password` → Create Account password.
   - `/onboarding/profile` → Tell us about yourself.
   The token rides the URL until accept-invite consumes it; once authenticated, no token in subsequent URLs. **Decision:** keep as path params (cleaner than query strings, easier route matching).
5. **Onboarding gate** — gate on `partner?.setupProgress?.profileComplete === false`, not a new boolean. **Reason:** existing field; no schema/type change.
6. **`KaduPillSelect` component** — native `<select>` styled as pill, with a chevron. Don't pull in Radix Select (overkill for two-option dropdowns).
7. **Logo on onboarding screens** — design uses the *horizontal* logo (`kadu-logo horizontal`), not the round icon used by login. Either ship the horizontal SVG separately or leave a TODO and use a placeholder. **Decision:** use existing `/kadu-icon.svg` for now, raise the asset request as a designer question. Onboarding screens can swap to the horizontal logo when the SVG lands.
8. **Footer terms/privacy text** — present on Invite Landing, Create Account, and (per close inspection of frames). Hard-code copy for now; link the policies once we have URLs from the legal team.
9. **Skip button on profile?** Original plan said "Skip / Save & continue per design". The frame I pulled (`1080:524`) shows only "Continue". **Decision:** no skip button — Continue is required. If the designer adds Skip later, easy to add.

---

## Cross-refs to audit backlog

This phase resolves or directly touches:

- [H7 — Test credentials drift](../high.md#h7) — finalised in Phase 1's e2e helper. Phase 2 reinforces by routing through the non-onboarded partner; document the dual-fixture state in `docs/TEST_CREDENTIALS.md` if not already done.

(Other audit items affecting auth code were closed in Phase 1.)

---

## Recommended PR sequencing

| PR | Tickets | Effort | Touches |
|---|---|---|---|
| **PR-2A** | O2.1, O2.2, O2.3 — invite landing + create-account password + routes | ~5h | 2 new pages, MSW handler tweak, routes, auth-store partner-onboarding gate |
| **PR-2B** | O2.4, O2.5, O2.6 — Tell-us page + KaduPillSelect + onboarding gate + e2e | ~5h | 1 new page, 1 new component, RequireAuth update, partner profile update flow, e2e for the full invite→profile flow |

PR-2A is the "open-ended" front half — at the end of PR-2A, accept-invite sets a session for a partner with `profileComplete: false` and tries to navigate to `/onboarding/profile`. That route doesn't exist yet, so a user would land on the catch-all redirect. Acceptable mid-flight for review purposes; the spec acknowledges this state is not user-facing until PR-2B lands.

---

## Tickets — concrete scope

### O2.1 — Invite Landing screen [PR-2A]
**Why:** new screen — frame `1529:8168`. Entry point for invited partners.

**Concrete changes**
- New file `src/features/auth/invite-landing-page.tsx`:
  - Reads `:token` from URL params (just to forward it to the next route). No fetch on mount.
  - Renders the design literally: horizontal logo (use `/kadu-icon.svg` for now), 193×193 brand illustration (stub with the icon at larger size or leave a `<div>` placeholder until the asset is exported), heading "You've been invited to join Kadû Partners", subtitle "Start selling tools & materials for real service jobs", primary CTA "Join Kadu Partners" (note: button is wider in the design — 600px — but for layout sanity and consistency with the rest of the auth screens, ship at the standard 499px and confirm with designer).
  - Footer copy: "By continuing, you're agreeing to our Customer Terms of Service, Privacy Policy, and Cookie Policy." Plain text for now; wrap in `<Link>`s once URLs land.
  - CTA navigates to `/invite/:token/create-password`.
- Add the route in [src/routes/index.tsx](../../../src/routes/index.tsx) under `<AuthLayout>`.

**Acceptance**
- Visit `/invite/abc-123-token` → renders the landing screen.
- Click "Join Kadu Partners" → navigate to `/invite/abc-123-token/create-password`.
- Visit `/invite` (no token) → catch-all redirects (acceptable; backend would never link without a token).

**Effort:** ~1.5h.

---

### O2.2 — Create Account password screen [PR-2A]
**Why:** new screen — frames `1080:503` (empty) and `1531:10067` (filled).

**Concrete changes**
- New file `src/features/auth/create-account-page.tsx`:
  - Reads `:token` from URL params; if absent, render the same kind of "Invalid invite link" state used by `reset-password-page.tsx` (Phase 1B).
  - Two pill inputs: "Enter password" + "Confirm Password". Both with the eye-toggle component. Reuse the `<EyeToggle>` pattern from `reset-password-page.tsx` (extract into `src/components/ui/eye-toggle.tsx` so both pages share one definition).
  - Validation:
    - both non-empty
    - `password.length >= 8` (matches the existing MSW login handler's accept threshold)
    - `password === confirmPassword`
  - Show "Passwords don't match" alert when both fields non-empty and unequal.
  - **No strength meter** — the design doesn't show one for this screen. Reset Password (Phase 1B) keeps its meter; Create Account ships without.
  - Submit posts `{ token, password }` to `/auth/partner/invite/accept`. On success, the response includes the partner now (see O2.3) — call `setSession(tokens, partner)`, then `navigate("/onboarding/profile")`.
  - Footer terms/privacy copy as on the landing page.
- Extract `src/components/ui/eye-toggle.tsx` from the inline `EyeToggle` component in `reset-password-page.tsx`. Update reset-password-page.tsx to import the shared one.

**Acceptance**
- Visit `/invite/abc/create-password` with a valid token → form renders.
- Visit `/invite//create-password` (empty token) → invalid-link state.
- Submit with mismatched passwords → submit disabled, "Passwords don't match" alert.
- Submit valid form → 600ms delay (mock) → session set in auth store → navigate to `/onboarding/profile`.

**Effort:** ~2.5h.

---

### O2.3 — Tighten the accept-invite MSW handler to return the partner [PR-2A]
**Why:** the create-account page calls `setSession(tokens, partner)` which requires both. Today the mock handler only returns tokens.

**Concrete changes**
- In [src/mocks/handlers/auth.ts](../../../src/mocks/handlers/auth.ts), update the accept-invite handler:
  - Validate body parses as `{ token: string; password: string }`.
  - Reject empty token (400 INVALID_TOKEN) and short password (< 8 chars, 400 WEAK_PASSWORD).
  - Return `{ accessToken: MOCK_TOKEN, refreshToken: MOCK_REFRESH, partner: mockNonOnboardedPartner }` so the partner lands on the profile step with `setupProgress.profileComplete: false`.
- Import `mockNonOnboardedPartner` from `@/mocks/data` (already exported from PR-0c).

**Acceptance**
- POSTing `{ token: "abc", password: "12345678" }` returns 200 with `{ accessToken, refreshToken, partner }`.
- The partner's `setupProgress.profileComplete` is `false`.
- Empty token returns 400 INVALID_TOKEN; password under 8 chars returns 400 WEAK_PASSWORD.

**Effort:** ~30min.

---

### O2.4 — `KaduPillSelect` component [PR-2B]
**Why:** the "Tell us about yourself" page needs a Role dropdown. Native `<select>` is the cheapest accessible option.

**Concrete changes**
- New file `src/components/ui/kadu-pill-select.tsx`:
  - Wraps a native `<select>` styled to match the pill input shape (`h-[58px]`, `rounded-full`, `bg-kadu-white`, font satoshi).
  - Props: extends `React.SelectHTMLAttributes<HTMLSelectElement>`. Optional `label` (visually-hidden), `placeholder` (rendered as a disabled first option), `options: readonly { value: string; label: string }[]`, `hasError`, `onValueChange`.
  - A chevron (`ChevronDown` from lucide) absolutely positioned on the right.
  - Forwards a `ref` via `React.forwardRef`.
- Vitest spec covering: renders the placeholder option, renders all options, fires `onValueChange` on change.

**Acceptance**
- A consumer can `<KaduPillSelect id="role" label="Role" placeholder="Role" options={[{value:"OWNER",label:"Owner"},…]} value={role} onValueChange={setRole} />`.
- Native dropdown opens on click; keyboard arrow keys navigate options.
- axe-core reports no violations.

**Effort:** ~1.5h.

---

### O2.5 — "Tell us about yourself" page [PR-2B]
**Why:** new screen — frames `1080:524` (empty) / `1531:10405` (filled, dup-confirmed).

**Concrete changes**
- New file `src/features/auth/onboarding-profile-page.tsx`:
  - Route: `/onboarding/profile`. Wrapped by `RequireAuth` (we want an authenticated session here).
  - Form fields:
    - **First Name** — KaduPillInput, `name="firstName"`, autoComplete="given-name", required.
    - **Last Name** — KaduPillInput, `name="lastName"`, autoComplete="family-name", required.
    - **Phone** — KaduPillInput with `phonePrefix` slot showing the static `+231` (reuse the JSX pattern from login-page; consider extracting `<PhonePrefix>` if pattern repeats a third time).
    - **Role** — KaduPillSelect with options `Owner`, `Manager`. Required; placeholder "Role".
  - Submit posts `{ firstName, lastName, phone, role }` to `/auth/partner/onboarding`. Server returns updated partner; client calls `updatePartner({ ownerName: firstName + " " + lastName, role: role, businessPhone: …, setupProgress: { …existing, profileComplete: true } })`.
  - On success: navigate to `/dashboard`.
- Note about server contract: today's MSW `onboarding` handler returns `{ partner: mockPartner }` (the FULLY-onboarded mock partner). Update it to echo the submitted body merged with the non-onboarded mock so the response matches what the client sent.

**Acceptance**
- Authenticated non-onboarded partner navigates to `/onboarding/profile` → renders form.
- Filling all fields enables Continue. Submitting calls the onboarding handler.
- After success, partner state has `setupProgress.profileComplete: true` and `ownerName`/`role`/phone fields updated; user lands on `/dashboard`.

**Effort:** ~2.5h.

---

### O2.6 — Onboarding gate in `RequireAuth` [PR-2B]
**Why:** if a user reloads mid-onboarding, they should resume on `/onboarding/profile`, not the dashboard.

**Concrete changes**
- Update [src/routes/require-auth.tsx](../../../src/routes/require-auth.tsx):
  - Read `partner` from `useAuthStore`.
  - If `isAuthenticated && partner && partner.setupProgress.profileComplete === false`:
    - If current path is `/onboarding/profile` → render children (so the user can complete the form).
    - Otherwise → redirect to `/onboarding/profile`.
  - If onboarded → render children as today.
- Make sure the redirect doesn't loop on `/onboarding/profile` itself — the path check above handles this.

**Acceptance**
- Visit `/dashboard` while non-onboarded → redirect to `/onboarding/profile`.
- Visit `/onboarding/profile` while non-onboarded → renders the form.
- Visit any other authenticated route while non-onboarded → redirect to `/onboarding/profile`.
- Once `profileComplete: true`, all routes render normally.

**Effort:** ~45min.

---

### O2.7 — E2E for the full invite flow [PR-2B]
**Concrete changes**
- New file `e2e/onboarding.spec.ts`:
  - "invite landing renders": visits `/invite/test-token-1`, asserts heading + CTA visible.
  - "invite landing → create-password": click CTA → URL is `/invite/test-token-1/create-password` → form renders.
  - "create-account validates passwords match": fill mismatched passwords → submit disabled, alert visible.
  - "create-account submits and lands on /onboarding/profile": fill matching passwords → expect `/onboarding/profile` URL after submit. Form renders.
  - "onboarding/profile redirect for non-onboarded user navigating to /dashboard": after the create-account submit completes, manually `page.goto("/dashboard")` → expect URL bounces back to `/onboarding/profile`.
  - "profile submission lands on /dashboard": fill all fields → submit → expect `/dashboard` URL.
  - axe-core scan on each of the three new pages.
- No changes to `e2e/login.spec.ts` — that flow is unchanged.

**Acceptance**
- All scenarios pass headlessly.
- axe-core scans report zero critical/serious violations on all three onboarding pages.

**Effort:** ~1.5h.

---

## Risks & unknowns

1. **Brand illustration on Invite Landing** — the 193×193 graphic isn't in `public/`. Mitigation: ship with a placeholder (the existing kadu-icon at larger size, or a CSS-only shape), raise as a designer asset request.
2. **Horizontal logo SVG** — the design uses a horizontal "kadu-logo horizontal" lockup. Today only `kadu-icon.svg` (the round mark) is checked in. Mitigation: use `kadu-icon.svg` until the horizontal version lands.
3. **Role dropdown options** — only Owner + Manager from the type today. If the designer or backend adds Accountant or others, expand the options. Trivial change.
4. **`accept-invite` returning the partner** — this is a real backend-shape decision. Some backends prefer to keep that endpoint minimal and require a separate `/auth/partner/me` call after token set. If the real backend doesn't return the partner, the client falls back to a `me` fetch. Add a `// TODO(backend-shape)` comment in the create-account submit.
5. **`updatePartner` not merging deep** — today `updatePartner` does a shallow merge ([src/stores/auth.store.ts:50-57](../../../src/stores/auth.store.ts#L50-L57)). When O2.5 calls `updatePartner({ setupProgress: {...} })`, the entire `setupProgress` object is replaced. Currently fine because we pass the full object; document the shallow-merge behaviour or upgrade if a future caller wants to patch only `percentComplete`.
6. **Password rules drift between Create Account and Reset Password** — Reset Password requires 12 chars + 5 rules. Create Account requires 8 chars + match. This is intentional per the design (different screens, different complexity), but worth flagging if security policy shifts. The MSW handlers should agree with whatever the real backend mandates.
7. **600px-wide CTA on Invite Landing** — the design has a wider button (600px) than the rest of the form (499px). Off-axis with the form max-width. Defaulting to 499px in the implementation; raise as a designer question.
8. **Footer terms/privacy URLs** — design has plain text. Once URLs are provided by legal, swap to `<a>` tags.

---

## Definition of Done — Phase 2

- All five Figma frames implemented and routed (treating the duplicates as the same screens, per user direction).
- A new partner can: visit invite link → click Join → set password → land on profile → fill profile → land on dashboard.
- A reload mid-onboarding (between accept-invite and profile submission) keeps the user on `/onboarding/profile`.
- `npm run lint`, `npm test`, `npm run test:coverage`, `npm run build` all green.
- Phase 3 can start.

## Delivered

_Add PR links here as tickets land._

- [ ] PR-2A — Invite Landing + Create Account password
- [ ] PR-2B — Tell-us-about-yourself + onboarding gate
