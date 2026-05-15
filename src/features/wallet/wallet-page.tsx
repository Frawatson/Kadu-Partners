/**
 * Wallet — Figma 1258:19529.
 *
 * Layout: header (title + Payout Methods + Request Withdrawal CTAs) →
 * KPI cards → toolbar (search + filter) → transaction history table →
 * pagination.
 *
 * URL state: `?q=&type=&page=` so deep-links + browser back/forward
 * jump back to the right view (matches the Orders + Catalog pattern).
 *
 * PR-7B/PR-7C will replace the stub destinations behind the header
 * CTAs with the payout-methods and withdraw flows respectively.
 */

import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2, Plus, Wallet as WalletIcon } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { useActiveLocation } from "@/stores/location.store";
import type { AppError } from "@/types/api";
import type { Transaction, WalletSummary } from "@/types/wallet";
import { Pagination } from "@/features/catalog/components/pagination";
import {
  WalletToolbar,
  type TxFilter,
} from "./components/wallet-toolbar";
import { TransactionHistoryTable } from "./components/transaction-history-table";
import { WalletKpiCards } from "./components/wallet-kpi-cards";

const PAGE_SIZE = 20;

interface TransactionListResponse {
  items: Transaction[];
  total: number;
  page: number;
  pageSize: number;
}

function isFilter(value: string): value is TxFilter {
  return value === "all" || value === "credit" || value === "debit";
}

function parsePage(raw: string | null): number {
  if (!raw) return 1;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.floor(n);
}

async function fetchSummary(): Promise<WalletSummary> {
  const res = await apiClient.get<WalletSummary>("/wallet");
  return res.data;
}

interface ListArgs {
  q: string;
  type: TxFilter;
  page: number;
  from: string;
  to: string;
}

async function fetchTransactions({
  q,
  type,
  page,
  from,
  to,
}: ListArgs): Promise<TransactionListResponse> {
  const params = new URLSearchParams();
  if (q.trim()) params.set("q", q.trim());
  if (type !== "all") params.set("type", type);
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  params.set("page", String(page));
  params.set("pageSize", String(PAGE_SIZE));
  const res = await apiClient.get<TransactionListResponse>(
    `/wallet/transactions?${params.toString()}`,
  );
  return res.data;
}

export function WalletPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("q") ?? "";
  const filterParam = searchParams.get("type") ?? "all";
  const filter: TxFilter = isFilter(filterParam) ? filterParam : "all";
  const page = parsePage(searchParams.get("page"));
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const activeLocation = useActiveLocation();
  const country = activeLocation?.address.country;

  const summaryQuery = useQuery({
    queryKey: ["wallet"],
    queryFn: fetchSummary,
  });
  const txQuery = useQuery({
    queryKey: ["wallet-transactions", search, filter, page, from, to],
    queryFn: () =>
      fetchTransactions({ q: search, type: filter, page, from, to }),
  });

  const updateParams = (patch: Record<string, string | null>) => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(patch)) {
          if (value === null || value === "") {
            params.delete(key);
          } else {
            params.set(key, value);
          }
        }
        return params;
      },
      { replace: true },
    );
  };

  const handleSearchChange = (next: string) => {
    updateParams({ q: next, page: null });
  };
  const handleFilterChange = (next: TxFilter) => {
    updateParams({ type: next === "all" ? null : next, page: null });
  };
  const handlePageChange = (next: number) => {
    updateParams({ page: next === 1 ? null : String(next) });
  };
  const handleDateRangeChange = (next: { from: string; to: string }) => {
    updateParams({
      from: next.from || null,
      to: next.to || null,
      page: null,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-geist text-[24px] font-semibold text-kadu-text">
            Wallet
          </h1>
          <p className="mt-1 font-geist text-[14px] text-kadu-description">
            Manage your payouts and monitor your marketplace earnings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/wallet/payout-methods"
            className="inline-flex items-center gap-2 rounded-[8px] border border-[#eeeff2] bg-white px-4 py-2 font-geist text-[14px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9]"
          >
            <WalletIcon aria-hidden className="size-4" />
            Payout Methods
          </Link>
          <Link
            to="/wallet/withdraw"
            className="inline-flex items-center gap-2 rounded-[8px] bg-kadu-navy px-4 py-2 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark"
          >
            <Plus aria-hidden className="size-4" />
            Request Withdrawal
          </Link>
        </div>
      </header>

      <KpiSection summary={summaryQuery.data} country={country} />

      <WalletToolbar
        search={search}
        onSearchChange={handleSearchChange}
        filter={filter}
        onFilterChange={handleFilterChange}
        from={from}
        to={to}
        onDateRangeChange={handleDateRangeChange}
      />

      <TxBody
        isLoading={txQuery.isLoading}
        isError={txQuery.isError}
        error={txQuery.error}
        data={txQuery.data}
        country={country}
        hasActiveFilter={
          search.trim().length > 0 || filter !== "all" || !!from || !!to
        }
      />

      {txQuery.data && txQuery.data.total > 0 && (
        <Pagination
          total={txQuery.data.total}
          page={txQuery.data.page}
          pageSize={txQuery.data.pageSize}
          onPageChange={handlePageChange}
        />
      )}
    </div>
  );
}

function KpiSection({
  summary,
  country,
}: {
  summary: WalletSummary | undefined;
  country: string | undefined;
}) {
  if (!summary) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            aria-hidden
            className="h-[120px] animate-pulse rounded-[8px] bg-white"
          />
        ))}
      </div>
    );
  }
  return (
    <WalletKpiCards
      availableBalance={summary.availableBalance}
      pendingBalance={summary.pendingBalance}
      totalEarned={summary.totalEarned}
      currency={summary.currency}
      country={country}
    />
  );
}

interface TxBodyProps {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  data: TransactionListResponse | undefined;
  country: string | undefined;
  hasActiveFilter: boolean;
}

function TxBody({
  isLoading,
  isError,
  error,
  data,
  country,
  hasActiveFilter,
}: TxBodyProps) {
  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[240px] items-center justify-center rounded-[8px] bg-white text-kadu-description"
      >
        <Loader2 aria-hidden className="size-6 animate-spin" />
        <span className="ml-2 font-geist text-[14px]">Loading transactions…</span>
      </div>
    );
  }
  if (isError) {
    const message =
      (error as AppError | undefined)?.message ??
      "We couldn't load your transactions. Please try again in a moment.";
    return (
      <div className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-4 font-geist text-[14px] text-[#a31818]">
        {message}
      </div>
    );
  }
  const items = data?.items ?? [];
  const empty = hasActiveFilter
    ? {
        title: "No matching transactions",
        description:
          "No transactions matched your filters. Try clearing one or both.",
      }
    : {
        title: "No transactions yet",
        description:
          "Earnings and withdrawals will appear here as your shop processes orders.",
      };
  return (
    <TransactionHistoryTable
      transactions={items}
      country={country}
      emptyTitle={empty.title}
      emptyDescription={empty.description}
    />
  );
}
