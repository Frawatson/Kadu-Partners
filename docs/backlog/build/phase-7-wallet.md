# Phase 7 — Wallet & Payouts (Scoped)

> **Goal:** Implement the wallet overview, payout-method management (Mobile Money first; Bank Transfer deferred), and the withdraw-funds flow with success state.
>
> **Depends on:** Phase 4 (wallet is per-store). Phase 5's `KaduDialog` primitive is reused. Phase 6's pagination component is candidate for reuse on the transaction history.
>
> **Unblocks:** nothing structurally; can run parallel with completed phases.
>
> **Total effort:** ~14 hours, sliced into 3 PRs.

---

## Pre-flight discoveries

The phase doc lists 5 Figma frames. Pulled the **Wallet overview** (`1258:19529`); the remaining 4 are described below from the existing data-model + MSW handler shapes + earlier-phase conventions.

| Frame | Decoded as | Notes |
|---|---|---|
| `1258:19529` | **Wallet overview** | Header + "Payout Methods" outline CTA + "Request Withdrawal" navy CTA. Three KPI cards (Available / Pending / Total Earned). Toolbar (search by order id or description · date range · Credit/Debit filter). Transaction History table: DATE · DESCRIPTION · AMOUNT (green positive / red negative) · BALANCE AFTER. |
| `1394:11538` | **Payout Methods page** | List of saved methods with edit/delete + "Add Payout Method" CTA. Inferred from existing `PayoutMethod` union type. |
| `1394:11957` | **Add Mobile Money** | Provider / phone / account-holder form. Inferred from existing `MobileMoneyMethod` shape. |
| `1394:12445` | **Withdraw Funds** | Amount input · payout method dropdown · fee/net summary · Withdraw CTA. |
| `1394:12837` | **Withdraw Success** | Reference + ETA card; "Back to Wallet" / "View Transaction" CTAs. Pattern matches PR-5B's pickup-confirmed success state. |

> Once the Figma rate limit resets, pull the four remaining frames at the start of each PR to lock the visual diff. Scope decisions below stand independent of pixel-level details.

### ✅ Already in place

- **`/api/v1/wallet/*` MSW handlers** in [src/mocks/handlers/wallet.ts](../../../src/mocks/handlers/wallet.ts): GET summary, GET transactions, GET + POST payout methods, POST withdrawals. Fee math = 1% with $0.50 minimum.
- **`mockWallet` / `mockTransactions` / `mockPayoutMethods`** fixtures in [src/mocks/data/index.ts](../../../src/mocks/data/index.ts). 3 transactions + 1 default Mobile Money method.
- **Types** in [src/types/wallet.ts](../../../src/types/wallet.ts): `WalletSummary`, `Transaction` (signed amounts + runningBalance), `PayoutMethod` discriminated union (MOBILE_MONEY / BANK_TRANSFER), `WithdrawalRecord`, `WithdrawalStatus`.
- **`formatCents` / `parseToCents` / `centsToInputValue`** in [src/lib/money.ts](../../../src/lib/money.ts) — currently hardcoded to `en-US` / USD (this phase fixes that).
- **`KaduDialog` + `KaduConfirmDialog`** (PR-5B) — host the Add Payout Method form and the delete-method confirmation.
- **`StatusBadge`** (PR-5A) styling — adapt for `WithdrawalStatus` (PROCESSING / COMPLETED / FAILED) if needed.
- **Sidebar route** `/wallet` already wired; current page is a placeholder.

### ❌ Real work

1. **Currency / locale fix (L4)**. `formatCents` accepts `(cents, currency, locale?)`. Default currency from the wallet response; default locale from the active store's country (Liberia → `en-LR`, USD fallback → `en-US`).
2. **Wallet overview** — replace placeholder with the full design.
3. **Payout methods** route + list + Add dialog (Mobile Money only in v1).
4. **Withdraw Funds** route + success state.
5. **MSW gaps**: PATCH (set default) + DELETE on payout methods; mutate-in-place pattern matching PR-5B/PR-6B.
6. **Transactions filter** server-side: `?type=Credit|Debit|All`.

### 🤔 Decisions to make up front

1. **Currency on the wire**: extend `WalletSummary` + `Transaction` + `WithdrawalRecord` with `currency: string` (ISO-4217 code, e.g. `"USD"`, `"LRD"`). Existing fixtures stay USD; the helper handles whatever code is passed.
2. **Locale derivation**: Liberia → `en-LR`. Add a tiny `localeForCountry` helper in `money.ts` that returns `"en-LR"` for `"LR"` / `"Liberia"` and falls back to `"en-US"` for everything else (or `navigator.language`).
3. **Bank Transfer**: defer to a follow-up. Chooser shows "Bank Transfer (coming soon)" tile disabled with a tooltip.
4. **Edit payout method**: defer (design probably doesn't show edit; flag if pulled). Only Add + Delete + Set Default.
5. **Default-method flip**: `PATCH /wallet/payout-methods/:id { isDefault: true }` clears the default flag on others server-side. Mock handler does the same.
6. **Set-default UI**: a "Set as default" link/button on each non-default row. Default row shows a green "Default" pill in place of the action.
7. **Mobile Money providers**: hardcode `["MTN Liberia", "Orange Liberia", "Lonestar Cell MTN"]` in the form. Flag for designer to confirm canonical list.
8. **Account label**: derive from `${provider} ····${last4}` so the user doesn't have to type a label. Cleaner than asking for one.
9. **Phone number**: 9-digit local format (`+231` prefix locked, matching Phase 4 wizard). Reuse the wizard's flag pill + chevron pattern.
10. **Withdraw amount**: use `<input inputMode="decimal" pattern="^\\d+(\\.\\d{0,2})?$">` and the `parseToCents` helper. Cap at `availableBalance`. Show fee + net live as user types.
11. **Transaction filter**: dropdown values **All / Credit / Debit**. Server filter: Credit = EARNING, Debit = WITHDRAWAL + REFUND_DEBIT.
12. **Date range**: visual placeholder for v1 (matches Orders/Catalog precedent). Functional in a future hygiene PR.
13. **Search**: client-side over the cached transaction page on `description` + `orderId`. Real backend will own server search later.
14. **Pagination**: transactions can grow unbounded. Reuse PR-6A's `Pagination` component. Default `pageSize=20`. MSW handler accepts `?page=&pageSize=` (extend the existing handler).
15. **Withdraw success state**: rendered in-page (pattern from PR-5B confirm-pickup). Stays on `/wallet/withdraw` until user clicks "Back to Wallet" → `/wallet`. The new pending withdrawal appears in the transaction history on return.
16. **WithdrawalRecord → Transaction**: when a withdrawal is created, append a corresponding Transaction (negative amount, `type: "WITHDRAWAL"`) to `mockTransactions` so the user sees it in history immediately.
17. **WithdrawalStatus pill**: show on the withdrawal-success card. Tiny shared component or inline classes — punt on a generic component until a second consumer appears.

---

## Cross-refs to audit backlog

- [L4 — Currency hardcoded to `en-US`/USD](../low.md#l4) — closed in **PR-7A**'s W7.1.

No other audit items touched.

---

## Recommended PR sequencing

| PR | Tickets | Effort | Touches |
|---|---|---|---|
| **PR-7A** | W7.1 (currency fix · L4) + W7.2 (overview) | ~5h | `lib/money.ts` refactor, replace `wallet-page.tsx`, `kpi-card`-style overview, transaction-history table, toolbar. MSW handler grows pagination + Credit/Debit filter. |
| **PR-7B** | W7.3 (payout methods management) | ~5h | new `/wallet/payout-methods` route + page, `add-payout-method-dialog` + chooser inside, MoMo form, set-default + delete. MSW PATCH (`/payout-methods/:id`) + DELETE handlers. |
| **PR-7C** | W7.4 (withdraw flow) | ~4h | new `/wallet/withdraw` route, amount + method form + live fee/net summary, in-page success state, MSW extension to append a Transaction row. |

PR-7A first because it owns the L4 currency fix that everything else depends on. PR-7B + PR-7C are independent of each other; PR-7B before PR-7C is the natural order (you can't withdraw without a payout method).

---

## Tickets — concrete scope

### W7.1 — Currency / locale fix [PR-7A] (closes L4)
**Why:** `formatCents` is hardcoded `en-US` + USD. The first place a non-USD currency might surface is the wallet response; fixing the helper now keeps every later consumer on the right path.

**Concrete changes**
- Update [src/lib/money.ts](../../../src/lib/money.ts):
  - `formatCents(cents: number, currency: string = "USD", locale?: string)`.
  - `locale` defaults to `localeForCountry(activeStoreCountry)`; the helper returns `"en-LR"` for `"LR"` / `"Liberia"` and `"en-US"` otherwise.
  - Honour zero-decimal currencies via `Intl.NumberFormat`'s automatic handling (it already skips `minimumFractionDigits` for JPY / KRW / etc.).
  - Keep `parseToCents` + `centsToInputValue` signature-compatible.
- Update existing callers (Orders / Catalog / Dashboard / Wallet) to pass the wallet/order's currency through. Where currency isn't explicitly tracked yet, default to USD.
- Extend `WalletSummary`, `Transaction`, `WithdrawalRecord` with `currency: string`. Mock fixtures pass `"USD"`.
- Vitest cases: USD ($1.99), LRD (LRD 1,234.50), JPY (¥1,234, no decimals), zero (`$0.00`), negative (`-$3.50`).

**Acceptance**
- `formatCents(199, "USD") === "$1.99"`.
- `formatCents(123450, "LRD", "en-LR")` matches the Liberian-dollar Intl.NumberFormat output.
- All existing tests stay green after caller updates.

**Effort:** ~1.5h.

---

### W7.2 — Wallet overview [PR-7A]
**Why:** the partner's primary entry into Wallet. Frame `1258:19529`.

**Concrete changes**
- Replace [src/features/wallet/wallet-page.tsx](../../../src/features/wallet/wallet-page.tsx).
- Layout:
  - Header: "Wallet" + subtitle "Manage your payouts and monitor your marketplace earnings." + top-right "Payout Methods" outline CTA (links `/wallet/payout-methods`) + "Request Withdrawal" navy CTA (links `/wallet/withdraw`).
  - 3 KPI cards (reuse the dashboard `KpiCard` pattern or build a thin local one):
    - Available balance — large amount + orange "Withdraw Now" link.
    - Pending balance — "In progress orders" muted subtitle.
    - Total earned — "All Time" muted subtitle.
  - Toolbar: search input (functional, client-side) + date-range placeholder + Credit/Debit filter (functional, server-side via `?type=`).
  - Transaction History table: DATE · DESCRIPTION · AMOUNT · BALANCE AFTER.
    - AMOUNT cell: positive in green (`text-[#1f7a3a]`), negative in red (`text-[#a31818]`).
    - DESCRIPTION: pre-formatted by the backend ("ORDER #MAT-... PICKUP CONFIRMED").
  - Footer: reuse PR-6A `Pagination` component.
- TanStack Query keys: `["wallet"]` for summary, `["wallet-transactions", page, type, search]` for the page.
- New components under `src/features/wallet/components/`:
  - `wallet-kpi-cards.tsx`
  - `transaction-history-table.tsx`
  - `wallet-toolbar.tsx`

**Acceptance**
- Visual diff vs `1258:19529` within 4px.
- Type filter changes the URL + the visible rows.
- Search filters client-side on the cached page.
- Pagination works against MSW.
- Amounts render via the new `formatCents`.

**Effort:** ~3.5h.

---

### W7.3 — Payout methods management [PR-7B]
**Why:** withdrawal needs at least one method on file. Frames `1394:11538` (list) + `1394:11957` (Mobile Money form).

**Concrete changes**
- New route `/wallet/payout-methods` rendered inside `PartnersLayout`.
- New `src/features/wallet/payout-methods-page.tsx`:
  - Page header: "Payout Methods" + "Back to Wallet" link.
  - Empty state: "No payout methods yet" + "Add Payout Method" CTA.
  - List: each method as a card with provider/bank icon, masked details, "Default" pill or "Set as default" link, edit (deferred — flag) + delete trash.
  - Top-right "+ Add Payout Method" CTA opens the chooser dialog.
- New `src/features/wallet/components/add-payout-method-dialog.tsx`:
  - Two-step `KaduDialog`:
    - Step 1 (chooser): "Mobile Money" tile (active) + "Bank Transfer (coming soon)" tile (disabled).
    - Step 2 (Mobile Money form): provider dropdown (`MTN Liberia` / `Orange Liberia` / `Lonestar Cell MTN`) + phone number (`+231` prefix locked) + account-holder name + "Set as default" checkbox.
  - Submit: POST `/wallet/payout-methods`. Auto-derives `label` as `${provider} ····${last4}`.
- Delete: `KaduConfirmDialog` (destructive variant) → DELETE `/wallet/payout-methods/:id`.
- Set as default: PATCH `/wallet/payout-methods/:id { isDefault: true }`.
- MSW handler extensions:
  - PATCH `/wallet/payout-methods/:id` — flips default + clears the flag on other methods. Mutates `mockPayoutMethods` in place.
  - DELETE `/wallet/payout-methods/:id` — splices from `mockPayoutMethods`. Refuse if it's the only default and other methods exist (force partner to flip default first).
- Sidebar nav untouched (no separate sidebar item; reachable from the wallet header CTA).

**Acceptance**
- A partner can add a Mobile Money method, list it, mark it as default, and delete a non-default method.
- Default-method flip clears the flag on the previous default in the same response.
- Visual diff vs `1394:11538` + `1394:11957` within 4px.

**Effort:** ~5h.

---

### W7.4 — Withdraw Funds [PR-7C]
**Why:** the actual money-out flow. Frames `1394:12445` (form) + `1394:12837` (success).

**Concrete changes**
- New route `/wallet/withdraw` rendered inside `PartnersLayout`.
- New `src/features/wallet/withdraw-page.tsx`:
  - Page header: "Request Withdrawal" + "Back to Wallet" link.
  - Body card with amount input (live-formatted), payout method dropdown (`useQuery` for the list, defaults to `isDefault=true`), live summary:
    - Subtotal: `{amount}`
    - Fee: `{fee}` (computed via the same 1% / $0.50-min formula as the mock handler so the UI matches the server)
    - Net to receive: `{netAmount}`
  - Validation: amount > 0, amount ≤ availableBalance, payoutMethodId set. CTA disabled otherwise.
  - "Withdraw" CTA → POST `/wallet/withdrawals`.
  - On success: in-page swap to the success card from `1394:12837`:
    - Reference + ETA + "Back to Wallet" + "View Transaction" CTAs.
  - On error: surface `error.message` as an inline alert, leave form interactable.
- MSW handler extension: on successful withdrawal, append a `Transaction` to `mockTransactions` (`type: "WITHDRAWAL"`, negative amount, runningBalance update). The next /wallet refresh shows the new row in history.
- Pre-fill amount from `?amount=` URL param so the overview's "Withdraw Now" link can deep-link with the available balance pre-filled (optional polish).

**Acceptance**
- Amount > balance disables Withdraw + shows "Exceeds available balance" inline.
- No payout methods on file → Withdraw CTA disabled, dropdown shows "Add a payout method first" → "Manage methods" link.
- Success state renders without a route change. Reference visible.
- After "Back to Wallet", the new withdrawal row is visible in the transaction history.

**Effort:** ~4h.

---

## Risks & unknowns

1. **Frame designs not all pulled** — Figma MCP rate-limited. PR-7B + PR-7C should pull their frames at PR-start to lock pixel detail.
2. **Bank Transfer scope** — design likely defines bank fields, but Phase 7 v1 ships MoMo only. Bank tile disabled with "coming soon".
3. **Edit payout method** — not in scope. If design has it, defer to a follow-up.
4. **Currency from server** — adding `currency` to existing types is a small breaking change in the type system; no current callers use a wallet currency field. All mocks pass `"USD"` for now.
5. **Locale-mapping helper** — basic country→locale table. Liberia + USA covered explicitly; anything else falls back to `en-US`. Real i18n is out of scope.
6. **Withdrawal fee math hardcoded in two places** — UI mirrors the mock handler. When the real backend lands, both sides switch to consuming the server's quoted fee from a `GET /wallet/withdraw-quote?amount=` endpoint or similar. Flag in code.
7. **No optimistic update on withdraw success** — query invalidation handles it. Risks a brief flash. Acceptable for v1.
8. **`isDefault` race**: two near-simultaneous PATCH /default calls could both succeed and double-default. Mock handler clears others on each call, so last-write-wins. Real backend should serialize. Flag.
9. **Phone-number format**: hardcoded `+231` prefix locks the form to Liberia. Multi-country support deferred (matches Phase 4 wizard precedent).

---

## Designer questions to raise

1. Is Bank Transfer in scope for v1, or deferred?
2. Mobile Money providers — confirm canonical list.
3. Edit payout method — does the design include it?
4. Withdraw "ETA" copy — what's the actual SLA?
5. Account-holder name on MoMo — is the partner's name auto-filled from profile, or always typed?
6. Date-range filter on transactions — what's the desired UI (absolute calendar vs presets)?

---

## Definition of Done — Phase 7

- A partner can: see balances + transactions, add/list/default/delete a Mobile Money method, request a withdrawal end-to-end, see the success state, and see the new withdrawal in history.
- L4 closed.
- `npm run lint`, `npm test`, `npm run test:coverage`, `npm run build` all green.

## Delivered

- [x] PR-7A — Currency fix (L4 closed) + Wallet overview (W7.1 + W7.2)
- [x] PR-7B — Payout methods management (W7.3)
- [x] PR-7C — Withdraw Funds + success state (W7.4) — **Phase 7 complete**
