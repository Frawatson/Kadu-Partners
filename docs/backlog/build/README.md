# Kadu-Partners — Build Backlog (Figma-driven)

This folder is the phased build plan derived from the Figma design at:
`https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/` (page node `540:3243`, "Partner - Web Platform").

Source inventory: **52 screens, 9 feature areas, all 1440px desktop.**

The build is split into 10 phases. Phase 0 is foundation work that everything else depends on. Phases 1–9 follow the natural product flow: a partner cannot use orders until they have a store, cannot have a store until they're onboarded, cannot onboard until auth works.

## Phase tracker

| # | Phase | Screens | Status | File |
|---|---|---|---|---|
| 0 | Foundation (fonts, tokens, layout, MSW) | — | 🟡 Not started | [phase-0-foundation.md](phase-0-foundation.md) |
| 1 | Auth | 4 | 🟡 Not started | [phase-1-auth.md](phase-1-auth.md) |
| 2 | Onboarding (Invite + Create Account + Profile) | 5 | 🟡 Not started | [phase-2-onboarding.md](phase-2-onboarding.md) |
| 3 | Dashboard | 2 | 🟡 Not started | [phase-3-dashboard.md](phase-3-dashboard.md) |
| 4 | Stores & Shop Profile | 8 | 🟡 Not started | [phase-4-stores.md](phase-4-stores.md) |
| 5 | Orders | 12 | 🟡 Not started | [phase-5-orders.md](phase-5-orders.md) |
| 6 | Catalog | 3 | 🟡 Not started | [phase-6-catalog.md](phase-6-catalog.md) |
| 7 | Wallet & Payouts | 5 | 🟡 Not started | [phase-7-wallet.md](phase-7-wallet.md) |
| 8 | Reviews | 2 | 🟡 Not started | [phase-8-reviews.md](phase-8-reviews.md) |
| 9 | Settings | 4 | 🟡 Not started | [phase-9-settings.md](phase-9-settings.md) |

**Status legend:** 🟡 Not started · 🔵 In progress · 🟢 Done · ⚪ Deferred

## Phase dependencies

```
Phase 0 (Foundation)
  └── Phase 1 (Auth)
        └── Phase 2 (Onboarding)
              └── Phase 3 (Dashboard)
                    └── Phase 4 (Stores)
                          ├── Phase 5 (Orders)
                          ├── Phase 6 (Catalog)
                          └── Phase 7 (Wallet)
                                ├── Phase 8 (Reviews)
                                └── Phase 9 (Settings)
```

Phases 5/6/7 can run in parallel once Phase 4 lands (a partner has at least one store). Phases 8/9 can be done any time after Phase 4 — they're not blocking.

## Conventions used in every phase ticket

Each phase file contains:

- **Goal** — what "done" looks like at the phase level.
- **Depends on** — earlier phases that must be complete.
- **Cross-refs to the audit backlog** — items from [../critical.md](../critical.md), [../high.md](../high.md), [../medium.md](../medium.md), [../low.md](../low.md) that should land inside this phase rather than as standalone tickets.
- **Screens** — every Figma frame in scope with its node ID and a link template.
- **Tickets** — one per screen (or one per logical unit), with **Tasks**, **Acceptance**, and **Notes**.

Figma link template: `https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=<NODE_ID>` (replace `:` with `-` in the node id).

## Audit-backlog reconciliation (resolved by this build plan)

Some items in the original audit are answered by the design and merge into the build phases:

- **M9 (ReturnsPage unrouted)** — Returns is a tab inside Orders, not a top-level page. Phase 5 deletes the standalone `src/features/returns/` folder.
- **M2 + M6 (country-code dropdown a11y / extraction)** — design uses two top-level screens for Email vs Phone, not an inline dropdown. Phase 1 deletes the dropdown.
- **L1 (eye-icon polarity)** — Phase 1 swaps it as part of the login refactor.
- **L4 (currency hardcoded)** — Phase 7 (Wallet) is the first phase where currency rendering matters; reconciled there.
- **L7/L8 (unused deps)** — Phase 0 cleans these out before the build expands.
- **M10 (ConfirmDialog)** — Phase 5 (Orders) is the first feature that needs a real dialog (Confirm Pickup); it lands there.

The audit items not absorbed (C1, C2, C3, H1–H7, M1, M3, M4, M5, M7, M8, L2, L3, L5, L6, L9, L10) remain in the original [../README.md](../README.md) and should be picked off opportunistically when a phase touches the relevant file.

## How to update this tracker

When you start a phase, change its status to 🔵 in the table above. When you finish a screen inside a phase, check it off in that phase's file. When the whole phase is done, change to 🟢 and note the PR(s) that delivered it at the bottom of the phase file.

If the design changes (designer adds/removes a screen, renames flows), update the affected phase file and bump the screen count in this README.
