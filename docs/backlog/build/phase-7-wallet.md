# Phase 7 — Wallet & Payouts

> **Goal:** Implement the wallet view, payout-method management (incl. Mobile Money), and the withdraw-funds flow.
>
> **Depends on:** Phase 4 (wallet balance is scoped per store/partner).
>
> **Unblocks:** nothing structurally; can run parallel with Phases 5/6.

## Cross-refs to audit backlog

- [L4 — Currency hardcoded to `en-US`/USD](../low.md#l4) — Wallet is the first place currency rendering matters. Fix the helper here so all numbers in this phase render correctly for Liberia (LRD) and any other currencies the backend may emit.

## Screens

| ID | Screen | Figma | Status |
|---|---|---|---|
| 1258:19529 | Wallet (overview) | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1258-19529) | ☐ |
| 1394:11538 | Add Payout Methods - Payout Methods | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1394-11538) | ☐ |
| 1394:11957 | Add Payout Methods - Mobile Money | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1394-11957) | ☐ |
| 1394:12445 | Withdraw Funds | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1394-12445) | ☐ |
| 1394:12837 | Withdraw Funds Requested (success) | [open](https://www.figma.com/design/RkThXRabMGpTJ2QTX8iMCS/?node-id=1394-12837) | ☐ |

## Tickets

### W7.1 — Currency / locale fix (L4)
**Tasks**
- Refactor [src/lib/money.ts](../../../src/lib/money.ts):
  - Take `(cents: number, currency: string, locale?: string)`.
  - Default locale derived from the partner's store country (e.g. Liberia → `en-LR`).
  - Currency code comes from API response; do not hardcode.
- Update existing callers to pass currency explicitly.
- Add Vitest cases covering LRD, USD, and zero-decimal currencies.

**Acceptance**
- Mock returning `currency: "LRD"` renders Liberian dollar formatting.
- Mock returning `currency: "USD"` renders US dollar formatting.
- All Vitest specs pass.

---

### W7.2 — Wallet overview
**Tasks**
- Replace [src/features/wallet/wallet-page.tsx](../../../src/features/wallet/wallet-page.tsx) (currently placeholder).
- Show: available balance (large), pending balance, recent transactions list, "Withdraw" CTA, "Manage payout methods" CTA.
- TanStack Query: `GET /wallet`, `GET /wallet/transactions`.

**Acceptance**
- Visual diff vs `1258:19529` within 4px.
- All amounts use the new `formatCents` from W7.1.

---

### W7.3 — Payout methods management
**Tasks**
- Route: `/wallet/payout-methods`.
- Match `1394:11538`: list of saved methods (Mobile Money accounts, bank accounts), each with edit/delete, plus an "Add payout method" CTA.
- "Add" opens a method-type chooser that branches to the Mobile Money form (`1394:11957`) or future bank flow.
- Mobile Money form fields: provider (MTN, Orange, etc. — confirm with designer), phone number tied to the account, account holder name.
- POST `/wallet/payout-methods`.

**Acceptance**
- A partner can add, list, and delete Mobile Money methods.
- Default method can be marked.

---

### W7.4 — Withdraw Funds
**Tasks**
- Route: `/wallet/withdraw`.
- Match `1394:12445`: amount input (with available-balance validation), payout method dropdown (defaults to default method), summary, "Withdraw" CTA.
- POST `/wallet/withdrawals` → on success render the success state from `1394:12837` (in-page).

**Acceptance**
- Withdraw is disabled if amount > available balance or no payout method selected.
- Success state shows the transaction reference + ETA.
- Back to Wallet shows the new pending withdrawal in the transactions list.

---

## Definition of Done — Phase 7

- Wallet overview, payout-method management, and withdraw flow all work end-to-end against mocks.
- L4 is closed.

## Delivered

_Add PR links here as tickets land._
