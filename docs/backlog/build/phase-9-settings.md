# Phase 9 — Settings (Scoped)

> **Goal:** Replace the Settings placeholder with a proper shell that has a sub-nav and three working tabs — **General** (display name, language, timezone, default currency, password change), **Team** (list + invite + role change + remove), and **Notifications** (toggle matrix per channel × event type).
>
> **Depends on:** Phase 4 (team membership is per-store). Phase 5's `KaduDialog` primitive for the invite dialog. Phase 1's `password-strength-meter` + `MIN_PASSWORD_LENGTH` for the password-change section.
>
> **Unblocks:** nothing structurally. Final phase.
>
> **Total effort:** ~10 hours, sliced into 3 PRs.

---

## Pre-flight discoveries

The phase doc lists 4 Figma frames. **Figma MCP is rate-limited** (same blocker hit during PR-7B/7C and Phase 8 scoping); all four frames are described below from the existing handler shape + earlier-phase conventions. Pull them at PR-start when the limit resets to lock pixel detail.

| Frame | Decoded as | Notes |
|---|---|---|
| `1562:6601` | **Settings — General** | Display name + business email (read-only) + language + timezone + default currency + a separate "Change password" section (current / new / confirm). Bottom-right Save CTA. |
| `1591:9410` | **Settings — Team** | Top-right "Invite team member" CTA. Card list — initials avatar + name (or `"—"` for pending) + email + role pill + last-active + status pill (Active / Pending) + actions (change-role + remove). Owner row's actions are disabled. |
| `1592:10189` | **Settings — Team — Invite Team Member** | `KaduDialog` overlay. Email input + Role select (Manager / Accountant) + Cancel + Send invite. After success, the new row appears with "Pending" status. |
| `1592:10605` | **Settings — Notifications** | Two channel groups (Email · SMS), each a list of event-type rows with a switch on the right. Auto-save on toggle. |

> Pull all four frames at PR-9A start to confirm the shell layout (sub-nav rail vs. top-tab) + the toggle styling. Scope decisions below stand independent of pixel-level details.

### ✅ Already in place

- **Route** `/settings` wired in [src/routes/index.tsx](../../../src/routes/index.tsx) and rendered inside `PartnersLayout`.
- **Sidebar entry** "Settings" with the lucide `Settings` icon at [src/layouts/partners-layout.tsx](../../../src/layouts/partners-layout.tsx).
- **Placeholder page** at [src/features/settings/settings-page.tsx](../../../src/features/settings/settings-page.tsx) (replaceable).
- **MSW handlers** registered in [src/mocks/handlers/settings.ts](../../../src/mocks/handlers/settings.ts):
  - `GET / PATCH /api/v1/settings/general`
  - `GET /api/v1/settings/team`
  - `POST /api/v1/settings/team/invitations`
  - `GET / PATCH /api/v1/settings/notifications`
  - All shapes are inline `interface`s in the handler file (no `src/types/settings.ts`). PATCH and POST handlers **do not mutate** the in-memory state — same no-op-persistence bug fixed for reviews in PR-8B. PR-9A/9B/9C all need to mutate-in-place.
- **Inline mock data** for `general`, `team` (Emmanuel Kollie as the lone OWNER row), `notifications` lives in the handler file. Move to [src/mocks/data/index.ts](../../../src/mocks/data/index.ts) so tests can snapshot/restore (matches the pattern from PR-7C and PR-8A/B).
- **`KaduDialog` + `KaduDialogFooter`** (PR-5B) for the invite dialog.
- **`password-strength-meter`** primitive at [src/components/ui/password-strength-meter.tsx](../../../src/components/ui/password-strength-meter.tsx) and `MIN_PASSWORD_LENGTH = 8` (currently inlined at [src/features/auth/create-account-page.tsx:27](../../../src/features/auth/create-account-page.tsx#L27); promote to a shared constant).
- **Invite landing flow** already wired: `/invite/:token` → `create-account-page.tsx` → `onboarding-profile-page.tsx`. The auth handler `POST /auth/partner/invite/accept` exists but does not validate the token against any stored invitation. Phase 9 generates an invite token; **wiring the auth handler to validate against the team-invitation store is out of scope for v1** (see Risks #5).
- **`apiClient`** already does envelope-unwrap + AppError normalisation. Settings mutations use the standard pattern.

### ❌ Real work

1. **No `Settings`/`TeamMember`/`Invitation` types.** Add [src/types/settings.ts](../../../src/types/settings.ts) with all four shapes and replace the inline interfaces in the handler.
2. **Mock data lives in the handler file.** Move to `src/mocks/data/index.ts` as `mockSettingsGeneral`, `mockTeam`, `mockInvitations`, `mockNotificationPrefs`.
3. **Settings shell** with a left sub-nav and three sub-routes. `/settings` redirects to `/settings/general`.
4. **General page**: form for display name + language + timezone + default currency. Separate password-change section. Promote `MIN_PASSWORD_LENGTH` to `src/lib/auth-constants.ts` (or similar) so create-account + reset-password + the new change-password form all import from one source.
5. **Password change endpoint** doesn't exist. Add `POST /api/v1/auth/password-change` to the auth handler — body `{ currentPassword, newPassword }`. 401 `INVALID_CURRENT_PASSWORD` mock-validates against the canonical mock partner's password (since H7 will tighten that handler too).
6. **PATCH /settings/general** must mutate in place + validate inputs (currency ∈ ISO-4217 set; timezone non-empty IANA-ish string; display name length ≥ 2 ≤ 80).
7. **Team list** — replace placeholder with the card list. Owner-row actions disabled (defence-in-depth + UX clarity).
8. **POST /settings/team/invitations** must:
   - Mutate `mockTeam` in place (append a `PENDING` row).
   - Generate an invite token + URL (`/invite/<token>`).
   - Persist the invitation in `mockInvitations` so a future audit fix can wire `/auth/partner/invite/accept` to validate it.
   - Return `{ member: TeamMember, invitation: { token, url, expiresAt } }`.
9. **PATCH /settings/team/:id** for role changes. Reject any change of the last `OWNER` to a non-owner (400 `LAST_OWNER`).
10. **DELETE /settings/team/:id** for remove. Reject removing the last `OWNER` (400 `LAST_OWNER`). Pending rows can be revoked freely.
11. **Notifications page** — toggle matrix. Each toggle PATCHes its own field optimistically; rolls back on error.
12. **Toggle component** — new `KaduSwitch` primitive backed by a styled `<input type="checkbox">` (no Radix Switch dep — keeps the bundle tight, the checkbox is fully a11y-correct out of the box).
13. **Tests** — integration tests with snapshot/restore for each tab + the cross-cutting shell.

### 🤔 Decisions to make up front

1. **Sub-route shape.** `/settings` (default) **redirects** to `/settings/general` so every tab has an explicit URL. Avoids the "is `/settings` general or the shell?" ambiguity. Sidebar item points at `/settings` (which redirects) so deep-linkers and the sidebar agree.
2. **Sub-nav layout.** Vertical left rail with three items (General / Team / Notifications). Active item highlighted. Shell renders the rail + an `<Outlet />` for the sub-routes. On mobile, collapses to a horizontal tab strip — defer if Figma doesn't show it.
3. **Type names.** `SettingsGeneral`, `TeamMember`, `TeamRole = "OWNER" | "MANAGER" | "ACCOUNTANT"`, `TeamMemberStatus = "ACTIVE" | "PENDING"`, `Invitation`, `NotificationPrefs`, `EmailNotificationKey` / `SmsNotificationKey` (literal unions so toggle keys stay exhaustive).
4. **Password change UX.** Three fields stacked (Current / New / Confirm) inside a "Change password" `<section>` below the general form. Submit is a separate button (don't mix into the general Save CTA — different endpoint, different validation). Reuse `password-strength-meter`. Same `MIN_PASSWORD_LENGTH = 8` rule.
5. **Promote `MIN_PASSWORD_LENGTH`** to `src/lib/auth-constants.ts` (or `src/types/auth.ts`) — three callers will now share it. Prevents future drift.
6. **Timezone field.** Hardcoded list: `Africa/Monrovia` (default), `UTC`, `Africa/Accra`, `Africa/Lagos`, `Europe/London`, `America/New_York`. Flag for designer to confirm canonical list. Typeahead deferred.
7. **Currency field.** Dropdown: `USD` (default), `LRD`. Backend may add more later; mirror the wallet's currency type. Phase 7's `formatCents` already handles arbitrary ISO codes.
8. **Roles in v1.** `OWNER` / `MANAGER` / `ACCOUNTANT` (matches existing handler). Invite dialog only offers MANAGER + ACCOUNTANT. Owner is set on partner-creation, not via team management.
9. **Last-owner rule.** Server (handler) is authoritative — the UI also disables the action client-side for clarity, but the 400 error is the source of truth.
10. **Invite dialog flow.** Email + role inputs → POST → close dialog → list shows the new PENDING row. Token + URL are returned in the response and surfaced in a **post-invite confirmation card** (or copy-link state) so the partner can hand-deliver the link until email is wired. v1 just `console.info`s the URL with a TODO; v2 uses a copy-to-clipboard affordance.
11. **Auto-save vs. Save button.** General page → explicit Save (matches form convention). Notifications → auto-save per toggle (matches expected toggle UX). Tests cover both.
12. **Optimistic updates on toggles.** Flip immediately, PATCH in the background, roll back + show a tiny inline error if the server rejects. Default to optimism because the server is single-tenant + low-latency for this surface.
13. **Toggle primitive.** Build `KaduSwitch` (styled checkbox) inside `src/components/ui/kadu-switch.tsx`. No Radix dep. Native `<input type="checkbox">` keeps a11y semantics correct without ARIA gymnastics.
14. **H7 cross-ref.** The phase doc claims H7 closes here. **It doesn't, exactly** — H7's core fix (auth handler validating against canonical credentials) is independent of Phase 9. What Phase 9 *does* is ensure the team-management surface uses the same canonical mock partner identity, which is a pre-condition for H7's credential reconciliation. Track H7 closure in a separate hygiene PR after Phase 9 lands.
15. **Notification key catalogue.** Mirror the existing handler shape:
    - Email: `orderUpdates`, `payoutAlerts`, `reviews`.
    - SMS: `pickupReminders`, `returnRequests`.
    - Flag for designer to confirm. Easy to extend.
16. **Form validation patterns.** Same pattern as Phase 4 wizard (inline error labels under each field; submit disabled until valid; server errors surface inline below the field they apply to).
17. **Pending invite revoke vs. remove member.** Both DELETE the member row but the confirm dialog copy differs ("Revoke invitation?" vs. "Remove team member?"). Same handler.

---

## Cross-refs to audit backlog

- [H7 — Test credentials drift](../high.md#h7) — **partially addressed.** Phase 9 ensures the team-management UI uses the canonical mock partner, but the auth-handler hardening (the actual H7 fix) is decoupled. Schedule a separate hygiene PR.

---

## Recommended PR sequencing

| PR | Tickets | Effort | Touches |
|---|---|---|---|
| **PR-9A** | G9.1 (shell + sub-nav) + G9.2 (General) | ~4h | new types file, move general mocks, replace `settings-page.tsx` with shell, new `settings-general-page.tsx`, password-change form, new `POST /auth/password-change` mock, promote `MIN_PASSWORD_LENGTH`. |
| **PR-9B** | G9.3 (Team list + invite + remove + role change) | ~4h | new `settings-team-page.tsx` + `invite-team-member-dialog.tsx`, MSW PATCH (`/team/:id`) + DELETE handlers + invitation token generation, mutate-in-place `mockTeam` + new `mockInvitations`. |
| **PR-9C** | G9.4 (Notifications) | ~2h | new `settings-notifications-page.tsx` + `KaduSwitch` primitive, mutate-in-place PATCH handler, optimistic toggle pattern with rollback-on-error, snapshot/restore tests. |

PR-9A first because the shell is a prerequisite for PR-9B/9C. PR-9B + PR-9C are independent of each other after the shell exists.

---

## Tickets — concrete scope

### G9.1 — Settings shell with sub-nav [PR-9A]
**Why:** routes the three tabs and provides a consistent header + rail.

**Concrete changes**
- New [src/types/settings.ts](../../../src/types/settings.ts):
  ```ts
  export type Language = "en";
  export type Timezone = string;
  export type CurrencyCode = "USD" | "LRD";
  export interface SettingsGeneral {
    displayName: string;
    businessEmail: string;
    language: Language;
    timezone: Timezone;
    defaultCurrency: CurrencyCode;
  }
  export type TeamRole = "OWNER" | "MANAGER" | "ACCOUNTANT";
  export type TeamMemberStatus = "ACTIVE" | "PENDING";
  export interface TeamMember {
    id: string;
    name: string;
    email: string;
    role: TeamRole;
    status: TeamMemberStatus;
    lastActiveAt?: string;
  }
  export interface Invitation {
    token: string;
    memberId: string;
    url: string;          // e.g. /invite/<token>
    expiresAt: string;    // ISO
    createdAt: string;
  }
  export type EmailNotificationKey = "orderUpdates" | "payoutAlerts" | "reviews";
  export type SmsNotificationKey = "pickupReminders" | "returnRequests";
  export interface NotificationPrefs {
    email: Record<EmailNotificationKey, boolean>;
    sms: Record<SmsNotificationKey, boolean>;
  }
  export interface InviteResponse {
    member: TeamMember;
    invitation: Invitation;
  }
  ```
- Replace [src/features/settings/settings-page.tsx](../../../src/features/settings/settings-page.tsx) with a shell that renders:
  - Header (`<h1>Settings</h1>`).
  - Two-column body: left rail (sub-nav) + right `<Outlet />`.
- New routes in [src/routes/index.tsx](../../../src/routes/index.tsx):
  - `/settings` → `<Navigate to="/settings/general" replace />`.
  - `/settings/general` → `<SettingsGeneralPage />`.
  - `/settings/team` → `<SettingsTeamPage />`.
  - `/settings/notifications` → `<SettingsNotificationsPage />`.
  - All four nested under the shell so the rail stays mounted across tab swaps.
- New components under `src/features/settings/components/`:
  - `settings-shell.tsx` — header + rail + outlet.
  - `settings-nav.tsx` — left rail (or top tabs on mobile).

**Acceptance**
- Sub-nav highlights the active sub-route (compares `useLocation().pathname` against each item's path).
- Direct-loading any of the three sub-routes works without a flash of "wrong tab".
- `/settings` redirects to `/settings/general`.
- Sidebar item still points at `/settings` and works.

**Effort:** ~1.5h.

---

### G9.2 — Settings: General [PR-9A]
**Why:** the most-used Settings tab. Frame `1562:6601`.

**Concrete changes**
- New [src/features/settings/settings-general-page.tsx](../../../src/features/settings/settings-general-page.tsx):
  - Top section: form for `displayName` (text, 2–80 chars), `businessEmail` (read-only, sourced from `mockPartner.email`), `language` (select with single "English" option for now — flag the i18n gap), `timezone` (select from the hardcoded list above), `defaultCurrency` (USD / LRD select).
  - Submit "Save changes" → PATCH `/settings/general`. Disabled until any field changes (track dirty state).
  - Inline error alert on server failure; success "toast"-equivalent (small inline banner since no toast primitive exists yet — defer toasts).
  - Bottom section: `<ChangePasswordSection>` with three inputs (Current / New / Confirm) + reuse `<PasswordStrengthMeter>`. Submit "Update password" → POST `/auth/password-change`. Disabled until: all three fields populated, new ≥ `MIN_PASSWORD_LENGTH`, new === confirm, current ≠ new.
- New helper [src/lib/auth-constants.ts](../../../src/lib/auth-constants.ts):
  ```ts
  export const MIN_PASSWORD_LENGTH = 8;
  ```
  Update `create-account-page.tsx` + `reset-password-page.tsx` to import from here. Drop the inlined `27`-line declaration.
- Update [src/mocks/handlers/settings.ts](../../../src/mocks/handlers/settings.ts) `PATCH /settings/general`:
  - Validate `displayName` length 2–80; reject with 400 `INVALID_DISPLAY_NAME`.
  - Validate `defaultCurrency ∈ {"USD","LRD"}`; reject with 400 `INVALID_CURRENCY`.
  - **Mutate `mockSettingsGeneral` in place** (currently spreads but doesn't write).
- Add new `POST /api/v1/auth/password-change` to [src/mocks/handlers/auth.ts](../../../src/mocks/handlers/auth.ts):
  - Body `{ currentPassword: string; newPassword: string }`.
  - 401 `INVALID_CURRENT_PASSWORD` if `currentPassword` is wrong (until H7 lands, "wrong" === any value with `currentPassword.length < 8`; flag).
  - 400 `WEAK_PASSWORD` if `newPassword.length < MIN_PASSWORD_LENGTH`.
  - 200 with empty body otherwise. Doesn't actually rotate any token in v1.

**Acceptance**
- Display name change persists across a refetch (proves mutate-in-place).
- Currency change downstream is observable in the wallet (the wallet reads `defaultCurrency` from the mock — check the seam still works after the move).
- Password change happy-path returns 200 + clears the form + shows an inline success banner.
- Password change with a wrong current returns 401 and surfaces inline.
- Password change with a too-short new password disables the submit button (client-side) before the server even sees it.
- Visual diff vs. `1562:6601` within 4px.

**Effort:** ~2.5h.

---

### G9.3 — Settings: Team (list + invite + role + remove) [PR-9B]
**Why:** lets the partner staff their shop. Frames `1591:9410` + `1592:10189`.

**Concrete changes**
- New [src/features/settings/settings-team-page.tsx](../../../src/features/settings/settings-team-page.tsx):
  - Top-right `Invite team member` CTA → opens `<InviteTeamMemberDialog>`.
  - Card list of `mockTeam`. Each card:
    - Initials avatar (reuse the `Avatar` pattern from the review row, factor it into a shared primitive if it crosses a third caller — `src/components/ui/avatar.tsx`).
    - Name (or `"Pending invite"` muted for `status === "PENDING"`).
    - Email.
    - Role pill (color-coded per role).
    - Last-active timestamp via `timeAgo` (omitted for `PENDING` rows).
    - Status pill (`Active` green / `Pending` amber).
    - Actions:
      - **Change role** dropdown (only for non-OWNER, non-PENDING rows).
      - **Remove** trash. Owner: disabled with a `title="The shop owner can't be removed"` hint.
- New [src/features/settings/components/invite-team-member-dialog.tsx](../../../src/features/settings/components/invite-team-member-dialog.tsx):
  - `KaduDialog` two-step:
    - Step 1: Email input + Role select (Manager / Accountant) + Cancel + Send invite.
    - Step 2 (post-success): "Invitation sent" card with the invite URL + a copy button. CTA "Done" closes.
  - On submit: POST `/settings/team/invitations`, on success swap to step 2.
- Update [src/mocks/handlers/settings.ts](../../../src/mocks/handlers/settings.ts):
  - Mutate `mockTeam` in place on POST (currently builds the row but doesn't append).
  - On POST, also push to `mockInvitations` with a token (`inv-${Date.now()}-${rand}`) + URL (`/invite/<token>`) + `expiresAt` 7 days out.
  - Return `{ member, invitation }`.
  - New `PATCH /api/v1/settings/team/:id` — body `{ role: TeamRole }`. Reject 400 `LAST_OWNER` if it would leave zero owners. Mutate in place.
  - New `DELETE /api/v1/settings/team/:id` — 204 on success. Reject 400 `LAST_OWNER` if it's the only owner. Splice from `mockTeam` + matching invitation from `mockInvitations`.
- Confirm dialog (`KaduConfirmDialog`, destructive) for remove:
  - Active row: "Remove team member?" / "Yes, remove".
  - Pending row: "Revoke invitation?" / "Yes, revoke".

**Acceptance**
- A partner can invite a Manager, see the new PENDING row, copy the invite URL.
- A partner can change a Manager → Accountant; persists across refetch.
- A partner can remove a Manager; row disappears.
- The OWNER row's Remove + Change-role controls are disabled.
- Server refuses LAST_OWNER mutations (test by trying to change the only OWNER's role).
- Visual diff vs. `1591:9410` + `1592:10189` within 4px.

**Effort:** ~4h.

---

### G9.4 — Settings: Notifications [PR-9C]
**Why:** lets the partner mute noise. Frame `1592:10605`.

**Concrete changes**
- New [src/features/settings/settings-notifications-page.tsx](../../../src/features/settings/settings-notifications-page.tsx):
  - Two `<section>` groups: "Email" + "SMS".
  - Each group renders a list of `<NotificationToggleRow>`s — label + helper-text + `<KaduSwitch>` on the right.
  - Toggle change → optimistic update (UI flips first) → PATCH `/settings/notifications` with the partial `{ email: { orderUpdates: true } }` body for just the changed field → on error: roll back UI + show a tiny inline error pill.
- New [src/components/ui/kadu-switch.tsx](../../../src/components/ui/kadu-switch.tsx):
  - Styled `<input type="checkbox">` rendered as a switch. `aria-label` required prop. Disabled state. Native checkbox semantics for keyboard + AT.
- Update [src/mocks/handlers/settings.ts](../../../src/mocks/handlers/settings.ts):
  - Mutate `mockNotificationPrefs` in place on PATCH (currently builds + returns but doesn't write).
  - Validate the partial against the known key catalogue. Unknown keys → 400 `INVALID_NOTIFICATION_KEY`.

**Acceptance**
- Toggling any switch persists across reload (proves mutate-in-place).
- Server error rolls the toggle back + shows inline error.
- Unknown key (e.g. malicious client) returns 400 from the handler.
- Each switch has an accessible name; keyboard `Space` toggles.
- Visual diff vs. `1592:10605` within 4px.

**Effort:** ~2h.

---

## Risks & unknowns

1. **Frame designs not pulled** — Figma MCP rate-limited (same as PR-7B/7C and Phase 8). Pull all four at PR-9A start to lock pixel detail. Layout decisions above (vertical sub-nav, two-step invite dialog, switch styling) are most-likely interpretations of the screen names; expect minor visual deltas.
2. **No toast primitive** — Phase 9's success states use inline banners. If a toast lands later, swap them in.
3. **Invite token not validated by auth** — `POST /auth/partner/invite/accept` currently logs anyone in as `mockNonOnboardedPartner` regardless of token. Phase 9 generates real tokens but doesn't wire validation. Defer to a follow-up audit PR (which also closes H7's auth handler hardening).
4. **Password change doesn't rotate session** — v1 returns 200 + leaves the access token alone. Real backend will rotate; flag.
5. **H7 partial closure** — Phase 9 makes team membership consistent with the canonical mock partner, but doesn't tighten the auth handler. Schedule a separate H7 PR after Phase 9 lands.
6. **Last-owner enforcement** — server-side rule. Client also disables the relevant controls but the server is authoritative.
7. **Optimistic toggle rollback** — if the user fires multiple toggles in quick succession and one fails mid-batch, only that toggle rolls back. The others stay because the PATCHes are independent. Real risk only if the network is partitioned mid-batch; acceptable for v1.
8. **Timezone catalogue** — hardcoded short list. Real backend may want IANA-complete typeahead; defer.
9. **Email channel auth** — sending a real invite email is out of scope. v1 logs the invite URL + offers copy-to-clipboard so the partner can DM it. Flag for product.
10. **Translations** — `language` field has only "en" today. The whole app is en-LR / en-US. i18n is a separate epic; defer.

---

## Designer questions to raise

1. Sub-nav layout — vertical rail (assumed) or top tabs?
2. Timezone field — hardcoded short list, IANA typeahead, or just `Africa/Monrovia` baked in?
3. Notification key catalogue — confirm the set + copy for each row.
4. Invite confirmation step — is the post-invite "Copy URL" card in the design, or does the dialog just close?
5. Role change UX — inline dropdown on the row, or a dedicated dialog?
6. Toast vs. inline banner for the General page Save success — confirm.
7. Mobile breakpoint — does the rail collapse to a tab strip, or stay vertical?
8. Password-change "logout other sessions" affordance — in v1 or deferred?

---

## Definition of Done — Phase 9

- A partner can edit general preferences, change their password, manage team (invite + role + remove), and toggle notification preferences end-to-end against mocks.
- All four mock data buckets live in `src/mocks/data/index.ts` and are snapshot/restore-friendly.
- All mutations persist across a `queryClient.invalidateQueries` + refetch (proves mutate-in-place).
- `MIN_PASSWORD_LENGTH` lives in one place; three callers import it.
- `npm run lint`, `npm test`, `npm run test:coverage`, `npm run build` all green.

## Delivered

- [x] PR-9A — Settings shell + General + password-change (G9.1 + G9.2)
- [x] PR-9B — Team management (G9.3)
- [x] PR-9C — Notifications (G9.4) — **Phase 9 complete**
