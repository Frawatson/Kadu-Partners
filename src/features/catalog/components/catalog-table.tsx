/**
 * Catalog table — Figma 1080:1099.
 *
 * Columns: leading checkbox (inert — no bulk-action toolbar in any
 * frame yet) · PHOTO (40px square) · NAME · CATEGORY · PRICE · STOCK ·
 * STOCK STATUS · ACTIONS (edit pencil + trash).
 *
 * The pencil + trash buttons get hooked up to write actions in PR-6B;
 * for PR-6A they're rendered as disabled placeholders so the layout
 * lands without ghost behaviour.
 */

import { Package, Pencil, Square, Trash2 } from "lucide-react";
import { StockStatusBadge } from "@/components/ui/stock-status-badge";
import { cn } from "@/lib/utils";
import { formatCents } from "@/lib/money";
import type { CatalogItem } from "@/types/catalog";

interface CatalogTableProps {
  items: readonly CatalogItem[];
  /**
   * If non-null, render the trash + pencil with these handlers.
   * PR-6A passes nothing; PR-6B wires both up.
   */
  onEdit?: (item: CatalogItem) => void;
  onDelete?: (item: CatalogItem) => void;
}

export function CatalogTable({ items, onEdit, onDelete }: CatalogTableProps) {
  return (
    <div className="overflow-x-auto rounded-[8px] bg-white">
      <table className="w-full min-w-[960px] table-auto">
        <thead>
          <tr className="border-b border-[#eeeff2]">
            <ColHeader className="w-12">
              {/* Header checkbox column — decorative until PR-6B. */}
              <Square aria-hidden className="size-4 text-kadu-description" />
            </ColHeader>
            <ColHeader>Photo</ColHeader>
            <ColHeader>Name</ColHeader>
            <ColHeader>Category</ColHeader>
            <ColHeader className="text-right">Price</ColHeader>
            <ColHeader className="text-right">Stock</ColHeader>
            <ColHeader>Stock Status</ColHeader>
            <ColHeader className="text-right">Actions</ColHeader>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <CatalogRow
              key={item.id}
              item={item}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface CatalogRowProps {
  item: CatalogItem;
  onEdit?: (item: CatalogItem) => void;
  onDelete?: (item: CatalogItem) => void;
}

function CatalogRow({ item, onEdit, onDelete }: CatalogRowProps) {
  const photo = item.photos[0];
  return (
    <tr className="border-b border-[#eeeff2] last:border-b-0 hover:bg-[#fafafa]">
      <td className="px-4 py-3 align-middle">
        {/* Decorative until PR-6B wires bulk-select. Hidden from
            screen readers so we don't promise an interaction we
            don't yet provide. */}
        <Square aria-hidden className="size-4 text-kadu-description" />
      </td>
      <td className="px-4 py-3 align-middle">
        <div
          aria-hidden
          className="flex size-10 items-center justify-center overflow-hidden rounded-[8px] bg-[#f4f4f4] text-kadu-description"
        >
          {photo ? (
            <img
              src={photo}
              alt=""
              className="size-full object-cover"
            />
          ) : (
            <Package className="size-4" />
          )}
        </div>
      </td>
      <td className="px-4 py-3 align-middle">
        <span className="font-geist text-[12px] font-medium uppercase tracking-[0.5px] text-kadu-text">
          {item.name}
        </span>
      </td>
      <td className="px-4 py-3 align-middle font-geist text-[12px] text-kadu-text">
        {item.categoryName}
      </td>
      <td className="px-4 py-3 text-right align-middle font-geist text-[12px] font-medium text-kadu-text">
        {formatCents(item.price)}
      </td>
      <td className="px-4 py-3 text-right align-middle font-geist text-[12px] text-kadu-text">
        {item.stockQuantity}
      </td>
      <td className="px-4 py-3 align-middle">
        <StockStatusBadge status={item.stockStatus} />
      </td>
      <td className="px-4 py-3 text-right align-middle">
        <div className="inline-flex items-center gap-1">
          <RowActionButton
            label={`Edit ${item.name}`}
            onClick={onEdit ? () => onEdit(item) : undefined}
          >
            <Pencil aria-hidden className="size-4" />
          </RowActionButton>
          <RowActionButton
            label={`Delete ${item.name}`}
            destructive
            onClick={onDelete ? () => onDelete(item) : undefined}
          >
            <Trash2 aria-hidden className="size-4" />
          </RowActionButton>
        </div>
      </td>
    </tr>
  );
}

interface RowActionButtonProps {
  label: string;
  children: React.ReactNode;
  onClick?: () => void;
  destructive?: boolean;
}

function RowActionButton({
  label,
  children,
  onClick,
  destructive,
}: RowActionButtonProps) {
  const isDisabled = onClick === undefined;
  return (
    <button
      type="button"
      aria-label={label}
      title={isDisabled ? `${label} — coming in PR-6B` : label}
      onClick={onClick}
      disabled={isDisabled}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-[8px] border border-[#eeeff2] bg-white",
        "transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-60",
        destructive
          ? "text-kadu-text hover:bg-[#fff5f5] hover:text-[#a31818]"
          : "text-kadu-text hover:bg-[#f6f7f9]",
      )}
    >
      {children}
    </button>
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
