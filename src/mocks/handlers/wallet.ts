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
  WalletSummary,
  WithdrawalRecord,
} from "@/types/wallet";
import { mockPayoutMethods, mockTransactions, mockWallet } from "@/mocks/data";
import { envelope, envelopeError } from "@/mocks/envelope";

interface WithdrawRequestBody {
  /** Amount in USD cents */
  amount: number;
  payoutMethodId: string;
}

function calcFee(amountCents: number): number {
  // 1% with a 50¢ minimum, rounded up to whole cents.
  return Math.max(50, Math.ceil(amountCents * 0.01));
}

export const walletHandlers = [
  http.get("/api/v1/wallet", async () => {
    await delay(150);
    return envelope<WalletSummary>(mockWallet);
  }),

  http.get("/api/v1/wallet/transactions", async () => {
    await delay(180);
    return envelope<Transaction[]>(mockTransactions);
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
    const created = {
      ...body,
      id: `pm-${Date.now()}`,
      isDefault: body.isDefault ?? false,
    } as PayoutMethod;
    return envelope<PayoutMethod>(created, { status: 201 });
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
    const record: WithdrawalRecord = {
      id: `wd-${Date.now()}`,
      amount: body.amount,
      fee,
      netAmount: body.amount - fee,
      payoutMethod: method,
      status: "PROCESSING",
      reference: `WD-${Date.now().toString(36).toUpperCase()}`,
      createdAt: new Date().toISOString(),
    };
    return envelope<WithdrawalRecord>(record, { status: 201 });
  }),
];
