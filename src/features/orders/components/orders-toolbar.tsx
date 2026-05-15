/**
 * Orders toolbar — search input + Date range filter + visual
 * placeholders for the sort / status filter widgets in the design.
 *
 * Search filters the current tab client-side on order reference and
 * contractor name. The date range filters server-side via `from` and
 * `to` query params on /orders. Sort + status remain visual stubs.
 */

import { ChevronDown, Filter, Search } from "lucide-react";
import { DateRangeFilter } from "@/components/ui/date-range-filter";
import { cn } from "@/lib/utils";

interface OrdersToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  from: string;
  to: string;
  onDateRangeChange: (next: { from: string; to: string }) => void;
}

export function OrdersToolbar({
  search,
  onSearchChange,
  from,
  to,
  onDateRangeChange,
}: OrdersToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative flex-1 min-w-[260px]">
        <label htmlFor="orders-search" className="sr-only">
          Search orders
        </label>
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-kadu-description"
        />
        <input
          id="orders-search"
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by order ID, Contractor name…"
          className={cn(
            "w-full rounded-full border border-[#eeeff2] bg-white py-2 pl-9 pr-4",
            "font-geist text-[12px] text-kadu-text outline-none transition-colors",
            "placeholder:text-kadu-description",
            "focus:border-kadu-navy",
          )}
        />
      </div>

      <DateRangeFilter from={from} to={to} onChange={onDateRangeChange} />
      <ToolbarPlaceholderButton
        label="Newest first"
        title="Sort order — coming soon"
      />
      <ToolbarPlaceholderButton
        icon={<Filter aria-hidden className="size-4" />}
        label="Status"
        title="Status filter — coming soon"
      />
    </div>
  );
}

interface ToolbarPlaceholderButtonProps {
  label: string;
  icon?: React.ReactNode;
  title: string;
}

function ToolbarPlaceholderButton({
  label,
  icon,
  title,
}: ToolbarPlaceholderButtonProps) {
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
      {icon}
      <span className="whitespace-nowrap">{label}</span>
      <ChevronDown aria-hidden className="size-4 text-kadu-description" />
    </button>
  );
}
