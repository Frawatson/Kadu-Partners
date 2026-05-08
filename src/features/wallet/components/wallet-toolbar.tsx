/**
 * Wallet toolbar — Figma 1258:19529 row above the transaction table.
 *
 * Search input (functional, debounced via URL) + Date Range placeholder
 * + Credit/Debit filter (functional). Same shape as the catalog and
 * orders toolbars.
 */

import { Calendar, ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export type TxFilter = "all" | "credit" | "debit";

interface WalletToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  filter: TxFilter;
  onFilterChange: (value: TxFilter) => void;
}

const FILTER_OPTIONS: ReadonlyArray<{ value: TxFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "credit", label: "Credit" },
  { value: "debit", label: "Debit" },
];

export function WalletToolbar({
  search,
  onSearchChange,
  filter,
  onFilterChange,
}: WalletToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative flex-1 min-w-[260px]">
        <label htmlFor="wallet-search" className="sr-only">
          Search transactions
        </label>
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-kadu-description"
        />
        <input
          id="wallet-search"
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by Order ID or Description"
          className={cn(
            "w-full rounded-full border border-[#eeeff2] bg-white py-2 pl-9 pr-4",
            "font-geist text-[12px] text-kadu-text outline-none transition-colors",
            "placeholder:text-kadu-description",
            "focus:border-kadu-navy",
          )}
        />
      </div>

      <PlaceholderButton title="Date range filter — coming soon">
        <Calendar aria-hidden className="size-4" />
        <span>Date range</span>
        <ChevronDown aria-hidden className="size-4" />
      </PlaceholderButton>

      <div className="relative">
        <select
          aria-label="Transaction type filter"
          value={filter}
          onChange={(e) => onFilterChange(e.target.value as TxFilter)}
          className={cn(
            "appearance-none rounded-[8px] border border-[#eeeff2] bg-white",
            "h-10 pl-3 pr-9",
            "font-geist text-[12px] font-medium text-kadu-text outline-none",
            "transition-colors hover:bg-[#f6f7f9] focus:border-kadu-navy",
          )}
        >
          {FILTER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-kadu-description"
        />
      </div>
    </div>
  );
}

function PlaceholderButton({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled
      aria-disabled="true"
      title={title}
      className={cn(
        "inline-flex items-center gap-2 rounded-[8px] border border-[#eeeff2] bg-white px-3 py-2",
        "font-geist text-[12px] font-medium text-kadu-description",
        "cursor-not-allowed",
      )}
    >
      {children}
    </button>
  );
}
