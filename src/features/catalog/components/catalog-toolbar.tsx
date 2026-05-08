/**
 * Catalog toolbar — Figma 1080:1099.
 *
 * Search input (functional, debounced via URL) + Category dropdown
 * (functional) + Stock Status dropdown (functional) + Price Range
 * (placeholder) + Bulk Upload (placeholder).
 *
 * Functional dropdowns use native <select> for keyboard + a11y; we
 * style them with the chevron overlay pattern from KaduPillSelect.
 */

import { ChevronDown, Search, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CatalogCategory, StockStatus } from "@/types/catalog";

interface CatalogToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  categoryId: string;
  onCategoryChange: (value: string) => void;
  stockStatus: StockStatus | "";
  onStockStatusChange: (value: StockStatus | "") => void;
  categories: readonly CatalogCategory[];
}

const STOCK_STATUS_OPTIONS: ReadonlyArray<{
  value: StockStatus | "";
  label: string;
}> = [
  { value: "", label: "All stock" },
  { value: "IN_STOCK", label: "In stock" },
  { value: "LOW_STOCK", label: "Low stock" },
  { value: "OUT_OF_STOCK", label: "Out of stock" },
];

export function CatalogToolbar({
  search,
  onSearchChange,
  categoryId,
  onCategoryChange,
  stockStatus,
  onStockStatusChange,
  categories,
}: CatalogToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative flex-1 min-w-[260px]">
        <label htmlFor="catalog-search" className="sr-only">
          Search products
        </label>
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-kadu-description"
        />
        <input
          id="catalog-search"
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by name, phone, or business…"
          className={cn(
            "w-full rounded-full border border-[#eeeff2] bg-white py-2 pl-9 pr-4",
            "font-geist text-[12px] text-kadu-text outline-none transition-colors",
            "placeholder:text-kadu-description",
            "focus:border-kadu-navy",
          )}
        />
      </div>

      <NativeSelect
        label="Category filter"
        value={categoryId}
        onChange={onCategoryChange}
      >
        <option value="">All categories</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </NativeSelect>

      <NativeSelect
        label="Stock status filter"
        value={stockStatus}
        onChange={(v) => onStockStatusChange(v as StockStatus | "")}
      >
        {STOCK_STATUS_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </NativeSelect>

      <PlaceholderButton title="Price range filter — coming soon">
        <span>Price Range</span>
        <ChevronDown aria-hidden className="size-4" />
      </PlaceholderButton>

      <PlaceholderButton title="Bulk upload — coming soon">
        <Upload aria-hidden className="size-4" />
        <span>Bulk Upload</span>
      </PlaceholderButton>
    </div>
  );
}

interface NativeSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}

function NativeSelect({ label, value, onChange, children }: NativeSelectProps) {
  // Accessible name comes from `aria-label`; an unbound floating <label>
  // would just clutter the a11y tree without forwarding clicks.
  return (
    <div className="relative">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "appearance-none rounded-[8px] border border-[#eeeff2] bg-white",
          "h-10 pl-3 pr-9",
          "font-geist text-[12px] font-medium text-kadu-text outline-none",
          "transition-colors hover:bg-[#f6f7f9] focus:border-kadu-navy",
        )}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-kadu-description"
      />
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
