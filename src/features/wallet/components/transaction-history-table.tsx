/**
 * Transaction history table — Figma 1258:19529 lower section.
 *
 * Columns: DATE · DESCRIPTION · AMOUNT (signed; green +/red −) · BALANCE AFTER.
 *
 * Server-formatted descriptions (e.g. "ORDER #MAT-...-PICKUP CONFIRMED")
 * render as-is. Amounts use the new currency-aware formatter.
 */

import { Notebook } from "lucide-react";
import { formatCents, localeForCountry } from "@/lib/money";
import { cn, formatDate } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";
import type { Transaction } from "@/types/wallet";

interface TransactionHistoryTableProps {
  transactions: readonly Transaction[];
  /** Active store country for locale derivation. */
  country?: string;
  emptyTitle: string;
  emptyDescription: string;
}

export function TransactionHistoryTable({
  transactions,
  country,
  emptyTitle,
  emptyDescription,
}: TransactionHistoryTableProps) {
  return (
    <section className="flex flex-col gap-4 rounded-[8px] bg-white p-6">
      <header className="flex items-center gap-2">
        <Notebook aria-hidden className="size-5 text-kadu-text" />
        <h2 className="font-inter text-[16px] font-medium tracking-[-0.48px] text-kadu-text">
          Transaction History
        </h2>
      </header>

      {transactions.length === 0 ? (
        <div className="flex min-h-[240px] items-center justify-center">
          <EmptyState title={emptyTitle} description={emptyDescription} />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[8px] border border-[#eeeff2]">
          <table className="w-full min-w-[720px] table-auto">
            <thead className="bg-[#f6f7f9]">
              <tr>
                <ColHeader>Date</ColHeader>
                <ColHeader>Description</ColHeader>
                <ColHeader className="text-right">Amount</ColHeader>
                <ColHeader className="text-right">Balance After</ColHeader>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => (
                <Row key={tx.id} tx={tx} country={country} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function amountColor(amount: number): string {
  if (amount > 0) return "text-[#1f7a3a]";
  if (amount < 0) return "text-[#a31818]";
  return "text-kadu-text";
}

function Row({ tx, country }: { tx: Transaction; country?: string }) {
  const locale = localeForCountry(country);
  const isCredit = tx.amount > 0;
  const amountClass = amountColor(tx.amount);
  const amountStr = formatCents(tx.amount, tx.currency, locale);
  // Force a leading "+" for credits so the sign always reads at a glance.
  const displayAmount =
    isCredit && !amountStr.startsWith("+") ? `+${amountStr}` : amountStr;

  return (
    <tr className="border-t border-[#eeeff2] first:border-t-0">
      <td className="px-4 py-3 align-middle font-geist text-[12px] text-kadu-description">
        {formatDate(tx.createdAt)}
      </td>
      <td className="px-4 py-3 align-middle font-geist text-[12px] uppercase tracking-[0.5px] text-kadu-text">
        {tx.description}
      </td>
      <td
        className={cn(
          "px-4 py-3 text-right align-middle font-geist text-[12px] font-medium",
          amountClass,
        )}
      >
        {displayAmount}
      </td>
      <td className="px-4 py-3 text-right align-middle font-geist text-[12px] text-kadu-text">
        {formatCents(tx.runningBalance, tx.currency, locale)}
      </td>
    </tr>
  );
}

interface ColHeaderProps {
  children: React.ReactNode;
  className?: string;
}

function ColHeader({ children, className }: ColHeaderProps) {
  return (
    <th
      scope="col"
      className={cn(
        "px-4 py-3 text-left font-geist text-[12px] font-medium uppercase tracking-[-0.24px] text-kadu-description",
        className,
      )}
    >
      {children}
    </th>
  );
}
