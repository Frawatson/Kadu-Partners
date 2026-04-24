/**
 * Wallet Page — partner earnings, transaction history, and withdrawals.
 *
 * - Account-level (NOT location-scoped) — shows combined balance
 * - Balance summary: available, pending, lifetime earned
 * - Payout method display + quick update link
 * - Transaction list with infinite scroll (stub for dev)
 * - Withdrawal request flow
 *
 * IMPORTANT: All amounts are integer cents. Always use formatCents() for display.
 */

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Wallet as WalletIcon, ArrowDown, ArrowUp, Clock } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { formatCents, parseToCents, centsToInputValue } from "@/lib/money";
import { formatDateTime, cn } from "@/lib/utils";
import type { WalletSummary, Transaction } from "@/types/wallet";

interface WalletResponse {
  summary: WalletSummary;
  transactions: Transaction[];
}

const TX_ICONS: Record<string, React.ReactNode> = {
  ORDER_PAYOUT: <ArrowDown className="h-4 w-4 text-kadu-success" />,
  WITHDRAWAL: <ArrowUp className="h-4 w-4 text-kadu-danger" />,
  FEE: <ArrowUp className="h-4 w-4 text-kadu-warning" />,
  PROMO: <ArrowDown className="h-4 w-4 text-kadu-info" />,
};

export function WalletPage() {
  const qc = useQueryClient();
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");

  const { data, isLoading } = useQuery<WalletResponse>({
    queryKey: ["wallet"],
    queryFn: async () => {
      const res = await apiClient.get<WalletResponse>("/partner/wallet");
      return res.data;
    },
  });

  const withdrawMutation = useMutation({
    mutationFn: async (amountCents: number) => {
      await apiClient.post("/partner/wallet/withdraw", { amountCents });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["wallet"] });
      setWithdrawOpen(false);
      setWithdrawAmount("");
    },
  });

  const amountCents = parseToCents(withdrawAmount);
  const available = data?.summary.availableBalance ?? 0;
  const canWithdraw = amountCents > 0 && amountCents <= available;

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="font-geist text-xl font-semibold text-kadu-text">Wallet</h1>
        <p className="mt-0.5 font-satoshi text-sm text-kadu-gray">
          Your earnings across all shop locations
        </p>
      </div>

      {/* Balance cards */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-kadu-bg" />)}
        </div>
      ) : data && (
        <div className="grid gap-4 sm:grid-cols-3">
          <BalanceCard
            label="Available to withdraw"
            value={formatCents(data.summary.availableBalance)}
            sub="Ready to cash out"
            variant="primary"
            action={
              <button
                onClick={() => setWithdrawOpen(true)}
                disabled={data.summary.availableBalance === 0}
                className="mt-3 flex items-center gap-1.5 rounded-full bg-white/20 px-3.5 py-1.5 font-satoshi text-sm text-white transition-colors hover:bg-white/30 disabled:opacity-50"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                Withdraw
              </button>
            }
          />
          <BalanceCard
            label="Pending"
            value={formatCents(data.summary.pendingBalance)}
            sub="Orders not yet confirmed"
          />
          <BalanceCard
            label="Total earned"
            value={formatCents(data.summary.totalEarned)}
            sub="All time"
          />
        </div>
      )}

      {/* Payout method */}
      <div className="flex items-center justify-between rounded-2xl border border-kadu-border bg-kadu-surface px-5 py-4">
        <div>
          <p className="font-satoshi text-sm font-medium text-kadu-text">Payout Method</p>
          <p className="mt-0.5 font-satoshi text-sm text-kadu-gray">
            Managed in Settings
          </p>
        </div>
        <button className="font-satoshi text-sm text-kadu-navy hover:underline">View</button>
      </div>

      {/* Transaction history */}
      <div className="rounded-2xl border border-kadu-border bg-kadu-surface">
        <div className="border-b border-kadu-border px-5 py-4">
          <p className="font-geist text-sm font-semibold text-kadu-text">Transaction History</p>
        </div>

        {isLoading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3, 4].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-kadu-bg" />)}
          </div>
        ) : !data?.transactions.length ? (
          <div className="flex flex-col items-center py-12">
            <WalletIcon className="h-8 w-8 text-kadu-gray/30" />
            <p className="mt-3 font-satoshi text-sm text-kadu-gray">No transactions yet.</p>
          </div>
        ) : (
          <ul className="divide-y divide-kadu-border">
            {data.transactions.map((tx) => (
              <li key={tx.id} className="flex items-center gap-4 px-5 py-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-kadu-bg">
                  {TX_ICONS[tx.type] ?? <Clock className="h-4 w-4 text-kadu-gray" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-satoshi text-sm text-kadu-text truncate">{tx.description}</p>
                  <p className="font-satoshi text-xs text-kadu-gray">{formatDateTime(tx.createdAt)}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className={cn(
                    "font-satoshi text-sm font-medium",
                    tx.amount > 0 ? "text-kadu-success" : "text-kadu-danger",
                  )}>
                    {tx.amount > 0 ? "+" : "−"}{formatCents(Math.abs(tx.amount))}
                  </p>
                  <p className="font-satoshi text-xs text-kadu-gray">{formatCents(tx.runningBalance)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Withdrawal modal */}
      {withdrawOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-kadu-surface p-6 shadow-xl">
            <h2 className="font-geist text-lg font-semibold text-kadu-text">Withdraw Funds</h2>
            <p className="mt-1 font-satoshi text-sm text-kadu-gray">
              Available: <span className="font-medium text-kadu-text">{formatCents(available)}</span>
            </p>

            <div className="mt-4 space-y-1.5">
              <label className="font-satoshi text-sm font-medium text-kadu-text">Amount (USD)</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-satoshi text-sm text-kadu-gray">$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-xl border border-kadu-border bg-kadu-bg py-3 pl-7 pr-4 font-satoshi text-sm text-kadu-text outline-none focus:border-kadu-navy"
                />
              </div>
              {withdrawAmount && amountCents > available && (
                <p className="font-satoshi text-xs text-kadu-danger">Amount exceeds available balance.</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setWithdrawAmount(centsToInputValue(available))}
              className="mt-2 font-satoshi text-xs text-kadu-navy hover:underline"
            >
              Withdraw all
            </button>

            {withdrawMutation.isError && (
              <p className="mt-2 font-satoshi text-sm text-kadu-danger">Withdrawal failed. Please try again.</p>
            )}

            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => { setWithdrawOpen(false); setWithdrawAmount(""); }}
                className="rounded-full border border-kadu-border px-4 py-2 font-satoshi text-sm text-kadu-text hover:bg-kadu-bg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => withdrawMutation.mutate(amountCents)}
                disabled={!canWithdraw || withdrawMutation.isPending}
                className="rounded-full bg-kadu-navy px-5 py-2 font-satoshi text-sm font-medium text-white hover:bg-[#0d2050] disabled:opacity-50 transition-colors"
              >
                {withdrawMutation.isPending ? (
                  <><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Processing…</>
                ) : (
                  "Withdraw"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Balance Card ─────────────────────────────────────────────────────────────

function BalanceCard({
  label,
  value,
  sub,
  variant = "default",
  action,
}: {
  label: string;
  value: string;
  sub?: string;
  variant?: "primary" | "default";
  action?: React.ReactNode;
}) {
  return (
    <div className={cn(
      "rounded-2xl p-5",
      variant === "primary"
        ? "bg-kadu-navy text-white"
        : "border border-kadu-border bg-kadu-surface",
    )}>
      <p className={cn("font-satoshi text-xs", variant === "primary" ? "text-white/70" : "text-kadu-gray")}>
        {label}
      </p>
      <p className={cn("mt-1.5 font-geist text-2xl font-semibold", variant === "primary" ? "text-white" : "text-kadu-text")}>
        {value}
      </p>
      {sub && (
        <p className={cn("mt-0.5 font-satoshi text-xs", variant === "primary" ? "text-white/60" : "text-kadu-gray")}>
          {sub}
        </p>
      )}
      {action}
    </div>
  );
}
