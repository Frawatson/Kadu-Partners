/**
 * Wallet handlers — summary, transactions, payout methods, withdrawals.
 *
 * Phase 7 (Wallet) is the primary consumer.
 *
 * NOTE(backend-shape): the withdrawal-fee model is a placeholder (1% with
 * a $0.50 minimum). The real backend will dictate fee math; do not import
 * these constants outside this stub.
 */

import { http, delay } from "msw";
import type {
  PayoutMethod,
  Transaction,
  TransactionType,
  WalletSummary,
  WithdrawalRecord,
} from "@/types/wallet";
import { mockPayoutMethods, mockTransactions, mockWallet } from "@/mocks/data";
import {
  envelope,
  envelopeError,
  envelopeNoContent,
} from "@/mocks/envelope";

interface WithdrawRequestBody {
  /** Amount in minor units (cents for USD/LRD). */
  amount: number;
  payoutMethodId: string;
}

interface TransactionListResponse {
  items: Transaction[];
  total: number;
  page: number;
  pageSize: number;
}

function calcFee(amountCents: number): number {
  // 1% with a 50¢ minimum, rounded up to whole cents.
  return Math.max(50, Math.ceil(amountCents * 0.01));
}

const CREDIT_TYPES = new Set<TransactionType>(["EARNING"]);
const DEBIT_TYPES = new Set<TransactionType>(["WITHDRAWAL", "REFUND_DEBIT"]);

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

function clampPositiveInt(raw: string | null, fallback: number, max: number) {
  if (raw === null || raw === "") return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(max, Math.floor(parsed));
}

export const walletHandlers = [
  http.get("/api/v1/wallet", async () => {
    await delay(150);
    return envelope<WalletSummary>(mockWallet);
  }),

  http.get("/api/v1/wallet/transactions", async ({ request }) => {
    await delay(180);
    const url = new URL(request.url);
    const typeParam = url.searchParams.get("type")?.toLowerCase() ?? "all";
    const q = url.searchParams.get("q")?.trim().toLowerCase() ?? "";
    const page = clampPositiveInt(url.searchParams.get("page"), 1, 100_000);
    const pageSize = clampPositiveInt(
      url.searchParams.get("pageSize"),
      DEFAULT_PAGE_SIZE,
      MAX_PAGE_SIZE,
    );

    if (typeParam !== "all" && typeParam !== "credit" && typeParam !== "debit") {
      return envelopeError({
        code: "INVALID_FILTER",
        message: `Unknown type filter: ${typeParam}`,
        status: 400,
      });
    }

    const filtered = mockTransactions.filter((tx) => {
      if (typeParam === "credit" && !CREDIT_TYPES.has(tx.type)) return false;
      if (typeParam === "debit" && !DEBIT_TYPES.has(tx.type)) return false;
      if (q.length > 0) {
        const haystack = `${tx.description} ${tx.orderId ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const startIdx = (page - 1) * pageSize;
    const paged = filtered.slice(startIdx, startIdx + pageSize);

    return envelope<TransactionListResponse>({
      items: paged,
      total: filtered.length,
      page,
      pageSize,
    });
  }),

  http.get("/api/v1/wallet/payout-methods", async () => {
    await delay(140);
    return envelope<PayoutMethod[]>(mockPayoutMethods);
  }),

  http.post("/api/v1/wallet/payout-methods", async ({ request }) => {
    await delay(400);
    const body = (await request.json()) as Partial<PayoutMethod>;
    if (body.type !== "MOBILE_MONEY" && body.type !== "BANK_TRANSFER") {
      return envelopeError({
        code: "INVALID_PAYOUT_TYPE",
        message: "type must be MOBILE_MONEY or BANK_TRANSFER",
        status: 400,
      });
    }
    // First method on the account is implicitly default; subsequent
    // additions inherit `isDefault` from the body (defaults to false).
    const isFirst = mockPayoutMethods.length === 0;
    const isDefault = isFirst || (body.isDefault ?? false);
    const created = {
      ...body,
      id: `pm-${Date.now()}`,
      isDefault,
    } as PayoutMethod;
    if (isDefault) {
      // Flip the previous default off so there's only ever one.
      for (let i = 0; i < mockPayoutMethods.length; i++) {
        const m = mockPayoutMethods[i];
        if (m.isDefault) mockPayoutMethods[i] = { ...m, isDefault: false };
      }
    }
    mockPayoutMethods.push(created);
    return envelope<PayoutMethod>(created, { status: 201 });
  }),

  // Patch — currently only `isDefault: true` is meaningful (flipping a
  // method to default clears the flag on others). Other fields stay
  // untouched until edit-method UX is specced (W7.3 designer question).
  http.patch("/api/v1/wallet/payout-methods/:id", async ({ params, request }) => {
    await delay(250);
    const id = params.id as string;
    const idx = mockPayoutMethods.findIndex((m) => m.id === id);
    if (idx < 0) {
      return envelopeError({
        code: "NOT_FOUND",
        message: `Payout method ${id} not found`,
        status: 404,
      });
    }
    const patch = (await request.json()) as Partial<PayoutMethod>;
    if (patch.isDefault === true) {
      // Clear default flag on every other method, then set on the target.
      for (let i = 0; i < mockPayoutMethods.length; i++) {
        const m = mockPayoutMethods[i];
        if (i === idx) continue;
        if (m.isDefault) mockPayoutMethods[i] = { ...m, isDefault: false };
      }
      const target = mockPayoutMethods[idx];
      mockPayoutMethods[idx] = { ...target, isDefault: true } as PayoutMethod;
    } else if (patch.isDefault === false) {
      // Don't allow turning off the only default — at least one method
      // must be the default while ≥1 methods exist. Force the partner
      // to flip default to another method first.
      return envelopeError({
        code: "INVALID_DEFAULT_FLIP",
        message: "Promote another method to default before unsetting this one",
        status: 409,
      });
    }
    return envelope<PayoutMethod>(mockPayoutMethods[idx]);
  }),

  http.delete("/api/v1/wallet/payout-methods/:id", async ({ params }) => {
    await delay(200);
    const id = params.id as string;
    const idx = mockPayoutMethods.findIndex((m) => m.id === id);
    if (idx < 0) {
      return envelopeError({
        code: "NOT_FOUND",
        message: `Payout method ${id} not found`,
        status: 404,
      });
    }
    const target = mockPayoutMethods[idx];
    // Prevent deleting the default while other methods exist; force the
    // partner to flip default first so withdraw never hits a 0-default
    // state with methods on file.
    if (target.isDefault && mockPayoutMethods.length > 1) {
      return envelopeError({
        code: "DEFAULT_DELETE_BLOCKED",
        message:
          "Set another method as default before deleting this one",
        status: 409,
      });
    }
    mockPayoutMethods.splice(idx, 1);
    return envelopeNoContent();
  }),

  http.post("/api/v1/wallet/withdrawals", async ({ request }) => {
    await delay(600);
    const body = (await request.json()) as WithdrawRequestBody;
    if (typeof body.amount !== "number" || body.amount <= 0) {
      return envelopeError({
        code: "INVALID_AMOUNT",
        message: "amount must be a positive integer (cents)",
        status: 400,
      });
    }
    if (body.amount > mockWallet.availableBalance) {
      return envelopeError({
        code: "INSUFFICIENT_BALANCE",
        message: "Withdrawal exceeds available balance",
        status: 409,
      });
    }
    const method = mockPayoutMethods.find((m) => m.id === body.payoutMethodId);
    if (!method) {
      return envelopeError({
        code: "PAYOUT_METHOD_NOT_FOUND",
        message: `Unknown payoutMethodId: ${body.payoutMethodId}`,
        status: 400,
      });
    }
    const fee = calcFee(body.amount);
    const now = new Date().toISOString();
    const record: WithdrawalRecord = {
      id: `wd-${Date.now()}`,
      amount: body.amount,
      fee,
      netAmount: body.amount - fee,
      currency: mockWallet.currency,
      payoutMethod: method,
      status: "PROCESSING",
      reference: `WD-${Date.now().toString(36).toUpperCase()}`,
      createdAt: now,
    };
    // Decrement available balance by the gross amount (fee is platform-
    // side; the partner's wallet sees the full debit).
    mockWallet.availableBalance -= body.amount;
    // Prepend a corresponding transaction so the user sees it in the
    // history immediately on /wallet refresh.
    mockTransactions.unshift({
      id: `tx-${Date.now()}`,
      type: "WITHDRAWAL",
      description: `Withdrawal to ${method.label}`,
      amount: -body.amount,
      runningBalance: mockWallet.availableBalance,
      currency: mockWallet.currency,
      createdAt: now,
    });
    return envelope<WithdrawalRecord>(record, { status: 201 });
  }),
];
