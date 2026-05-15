/**
 * Orders — Figma 1254:1525 (Active tab) + 1258:8808/9424/9909 variants.
 *
 * Page shell: header (title + Export CSV button) → tab strip → toolbar
 * (search + placeholder filters) → table for the active tab.
 *
 * Each tab fetches `GET /orders?status=<filter>` via TanStack Query; the
 * cache key includes the filter and the active location so switching
 * stores doesn't show stale data. Search is client-side over the rows
 * already in cache.
 *
 * Out of scope for PR-5A (deferred to follow-ups):
 * - Date range / sort / status filter widgets are visual placeholders.
 * - Bulk-select row checkboxes.
 * - Export CSV is a non-functional button (opens a designer question
 *   about file format + scope).
 */

import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Download, Loader2 } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { useActiveLocation } from "@/stores/location.store";
import type { AppError } from "@/types/api";
import type { MaterialsOrder, OrderTabFilter } from "@/types/order";
import { OrdersTable } from "./components/orders-table";
import { OrdersTabs, parseTab, tabToSlug } from "./components/orders-tabs";
import { OrdersToolbar } from "./components/orders-toolbar";

interface EmptyStateCopy {
  title: string;
  description: string;
}

const EMPTY_STATE_COPY: Record<OrderTabFilter, EmptyStateCopy> = {
  ACTIVE: {
    title: "No active orders",
    description:
      "When contractors place new orders for this store, they'll appear here.",
  },
  COMPLETED: {
    title: "No picked-up orders yet",
    description: "Confirmed pickups will show in this tab.",
  },
  RETURNS: {
    title: "No returns",
    description:
      "Return requests filed by contractors or customers will show here.",
  },
  CANCELLED: {
    title: "No cancelled orders",
    description: "Cancellations will appear here for your records.",
  },
};

interface FetchArgs {
  filter: OrderTabFilter;
  from: string;
  to: string;
}

async function fetchOrders({
  filter,
  from,
  to,
}: FetchArgs): Promise<MaterialsOrder[]> {
  const params = new URLSearchParams({ status: filter });
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  const res = await apiClient.get<MaterialsOrder[]>(
    `/orders?${params.toString()}`,
  );
  return res.data;
}

function matchesSearch(order: MaterialsOrder, needle: string): boolean {
  if (!needle) return true;
  const q = needle.trim().toLowerCase();
  if (q.length === 0) return true;
  return (
    order.reference.toLowerCase().includes(q) ||
    order.contractor.name.toLowerCase().includes(q)
  );
}

export function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = parseTab(searchParams.get("tab"));
  const search = searchParams.get("q") ?? "";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const activeLocation = useActiveLocation();

  const { data, isLoading, isError, error } = useQuery({
    // Cache per tab AND per active location AND per date range so
    // switching stores or changing dates wipes the previous page.
    queryKey: ["orders", activeTab, activeLocation?.id ?? null, from, to],
    queryFn: () => fetchOrders({ filter: activeTab, from, to }),
  });

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.filter((o) => matchesSearch(o, search));
  }, [data, search]);

  const handleTabChange = (next: OrderTabFilter) => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        params.set("tab", tabToSlug(next));
        // Clear search when switching tabs — different lists, different
        // mental context. Cheaper than guessing intent.
        params.delete("q");
        return params;
      },
      { replace: true },
    );
  };

  const handleSearchChange = (next: string) => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        if (next.trim().length === 0) {
          params.delete("q");
        } else {
          params.set("q", next);
        }
        return params;
      },
      { replace: true },
    );
  };

  const handleDateRangeChange = (next: { from: string; to: string }) => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        if (next.from) params.set("from", next.from);
        else params.delete("from");
        if (next.to) params.set("to", next.to);
        else params.delete("to");
        return params;
      },
      { replace: true },
    );
  };

  const empty = EMPTY_STATE_COPY[activeTab];
  const searchAdjustedEmpty: EmptyStateCopy =
    search.trim().length > 0
      ? {
          title: "No matching orders",
          description: `Nothing matched "${search.trim()}". Try a different order ID or contractor name.`,
        }
      : empty;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-geist text-[24px] font-semibold text-kadu-text">
            Orders
          </h1>
          <p className="mt-1 font-geist text-[14px] text-kadu-description">
            Confirm availability, prepare the order, and verify pickup.
          </p>
        </div>
        <button
          type="button"
          disabled
          aria-disabled="true"
          title="Export CSV — coming soon"
          className="inline-flex items-center gap-2 rounded-[8px] bg-kadu-navy px-4 py-2 font-geist text-[14px] font-medium text-white opacity-60 cursor-not-allowed"
        >
          <Download aria-hidden className="size-4" />
          Export CSV
        </button>
      </header>

      <OrdersTabs activeTab={activeTab} onChange={handleTabChange} />

      <OrdersToolbar
        search={search}
        onSearchChange={handleSearchChange}
        from={from}
        to={to}
        onDateRangeChange={handleDateRangeChange}
      />

      <OrdersBody
        isLoading={isLoading}
        isError={isError}
        error={error}
        orders={filtered}
        empty={searchAdjustedEmpty}
      />
    </div>
  );
}

interface OrdersBodyProps {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  orders: readonly MaterialsOrder[];
  empty: EmptyStateCopy;
}

function OrdersBody({
  isLoading,
  isError,
  error,
  orders,
  empty,
}: OrdersBodyProps) {
  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[320px] items-center justify-center rounded-[8px] bg-white text-kadu-description"
      >
        <Loader2 aria-hidden className="size-6 animate-spin" />
        <span className="ml-2 font-geist text-[14px]">Loading orders…</span>
      </div>
    );
  }
  if (isError) {
    const message =
      (error as AppError | undefined)?.message ??
      "We couldn't load orders. Please try again in a moment.";
    return (
      <div className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-4 font-geist text-[14px] text-[#a31818]">
        {message}
      </div>
    );
  }
  return (
    <OrdersTable
      orders={orders}
      emptyTitle={empty.title}
      emptyDescription={empty.description}
    />
  );
}
