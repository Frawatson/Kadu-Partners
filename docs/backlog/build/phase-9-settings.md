# Phase 9 — Settings

> **Goal:** General preferences, team management (invite team members), and notification preferences.
>
> **Depends on:** Phase 4 (team membership is scoped per store).
>
> **Unblocks:** nothing.

## Cross-refs to audit backlog

- [H7 — Test credentials drift](../high.md#h7) — team management surfaces multiple partner shapes (owner vs. team member). Final reconciliation of mock partners can land here.

## Screens

| ID | Screen | Figma | Status |
|---|---|---|---|
| 1562:6601 | Settings - General | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1562-6601) | ☐ |
| 1591:9410 | Settings - Team | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1591-9410) | ☐ |
| 1592:10189 | Settings - Team - Invite Team Member | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1592-10189) | ☐ |
| 1592:10605 | Settings - Notifications | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1592-10605) | ☐ |

## Tickets

### G9.1 — Settings shell with sub-nav
**Tasks**
- Replace [src/features/settings/settings-page.tsx](../../../src/features/settings/settings-page.tsx) with a shell page that has a left sub-nav (General / Team / Notifications) and an outlet for sub-routes.
- Routes: `/settings`, `/settings/team`, `/settings/notifications`.

**Acceptance**
- Sub-nav highlights the active sub-route.
- Direct-loading any of the three sub-routes works.

---

### G9.2 — Settings: General
**Tasks**
- Match `1562:6601`. Likely: business display name, language, timezone, default currency, password change.
- PATCH `/settings/general`.

**Acceptance**
- Visual diff within 4px.
- Submitting saves and shows a success toast.

---

### G9.3 — Settings: Team (list + invite)
**Tasks**
- Match `1591:9410`: list of team members with role pill, last-active, remove action.
- "Invite" CTA opens the dialog from `1592:10189`:
  - Fields: email, role.
  - On submit POSTs to `/settings/team/invitations`, returns an invite token (which Phase 2's invite landing screen consumes).
- Build using `<KaduDialog>` (Phase 5).

**Acceptance**
- A team member can be invited, appears as "Pending" in the list.
- A team member can be removed.
- Roles match what the design defines.

---

### G9.4 — Settings: Notifications
**Tasks**
- Match `1592:10605`. Toggle list per channel × event type (email order updates, SMS pickup reminders, etc.).
- PATCH `/settings/notifications` on each toggle (debounced) or via a "Save" button per design.

**Acceptance**
- Toggling persists across reload.
- Visual diff within 4px.

---

## Definition of Done — Phase 9

- All four Settings frames are implemented and routed.
- A partner can edit general preferences, manage team, and adjust notification preferences end-to-end against mocks.
- H7 is closed (mock partner data is consistent across docs, mocks, and the team management screen).

## Delivered

_Add PR links here as tickets land._
