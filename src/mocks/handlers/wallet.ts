import { http, HttpResponse, delay } from "msw";
import { mockWallet, mockTransactions, mockPayoutMethods } from "@/mocks/data";

export const walletHandlers = [
  // Wallet summary
  http.get("/api/v1/partner/wallet", async () => {
    await delay(300);
    return HttpResponse.json({
      data: mockWallet,
      meta: { requestId: "req_mock_wallet", serverTime: new Date().toISOString() },
    });
  }),

  // Transaction history
  http.get("/api/v1/partner/wallet/transactions", async () => {
    await delay(350);
    return HttpResponse.json({
      data: { items: mockTransactions, total: mockTransactions.length, hasMore: false },
      meta: { requestId: "req_mock_txns", serverTime: new Date().toISOString() },
    });
  }),

  // Payout methods
  http.get("/api/v1/partner/wallet/payout-methods", async () => {
    await delay(200);
    return HttpResponse.json({
      data: mockPayoutMethods,
      meta: { requestId: "req_mock_payouts", serverTime: new Date().toISOString() },
    });
  }),

  // Request withdrawal
  http.post("/api/v1/partner/withdrawals", async ({ request }) => {
    await delay(700);
    const body = await request.json() as { amount: number; payoutMethodId: string };
    const method = mockPayoutMethods.find((m) => m.id === body.payoutMethodId);
    const fee = Math.round(body.amount * 0.015); // 1.5% mock fee
    return HttpResponse.json({
      data: {
        id: `wd-${Date.now()}`,
        amount: body.amount,
        fee,
        netAmount: body.amount - fee,
        payoutMethod: method,
        status: "PROCESSING",
        reference: `WD-${Date.now()}`,
        createdAt: new Date().toISOString(),
      },
      meta: { requestId: "req_mock_withdraw", serverTime: new Date().toISOString() },
    }, { status: 201 });
  }),

  // Partner profile (settings)
  http.get("/api/v1/partner/profile", async () => {
    await delay(250);
    const { mockPartner } = await import("@/mocks/data");
    return HttpResponse.json({
      data: mockPartner,
      meta: { requestId: "req_mock_profile", serverTime: new Date().toISOString() },
    });
  }),

  // Update partner profile
  http.patch("/api/v1/partner/profile", async ({ request }) => {
    await delay(500);
    const body = await request.json() as Record<string, unknown>;
    const { mockPartner } = await import("@/mocks/data");
    return HttpResponse.json({
      data: { ...mockPartner, ...body },
      meta: { requestId: "req_mock_profile_update", serverTime: new Date().toISOString() },
    });
  }),
];
