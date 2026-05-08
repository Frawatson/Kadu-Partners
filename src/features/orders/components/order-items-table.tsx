/**
 * Order items table — Figma 1258:10664 "Ordered Items" section.
 *
 * Columns: checkbox | thumbnail + name | QTY | VERIFIED QTY (input) |
 * BASE PRICE | TOTAL | STATUS pill.
 *
 * In `editable` mode (NEW / FUNDED orders) the partner can:
 *  - tick line items they're confirming
 *  - adjust the verified quantity per line
 *
 * In `readonly` mode the inputs become text and the checkboxes hide —
 * the table is just a record of what was ordered.
 */

import { Package, Square, SquareCheck } from "lucide-react";
import { StatusBadge } from "@/components/ui";
import { cn } from "@/lib/utils";
import { formatCents } from "@/lib/money";
import type { MaterialsOrder, OrderLineItem, OrderStatus } from "@/types/order";

export interface OrderItemsTableProps {
  order: MaterialsOrder;
  /** Verified-qty values keyed by lineItemId (controlled by parent). */
  verifiedQty: Record<string, number>;
  onVerifiedQtyChange: (lineItemId: string, value: number) => void;
  /** Selected line item ids (controlled by parent). */
  selected: ReadonlySet<string>;
  onSelectChange: (next: ReadonlySet<string>) => void;
  /** When false, hide checkboxes + render qty as text. */
  editable: boolean;
  /**
   * When true, drop the Verified Qty + Status columns. Used for the
   * RETURN_REQUESTED variant (frame 1258:18777) where the design shows
   * just ITEMS / QTY / BASE PRICE / TOTAL.
   */
  compact?: boolean;
}

export function OrderItemsTable({
  order,
  verifiedQty,
  onVerifiedQtyChange,
  selected,
  onSelectChange,
  editable,
  compact = false,
}: OrderItemsTableProps) {
  const allIds = order.lineItems.map((li) => li.id);
  const allSelected =
    allIds.length > 0 && allIds.every((id) => selected.has(id));
  const someSelected =
    allIds.some((id) => selected.has(id)) && !allSelected;

  const toggleAll = () => {
    if (allSelected) {
      onSelectChange(new Set());
    } else {
      onSelectChange(new Set(allIds));
    }
  };

  const toggleOne = (lineItemId: string) => {
    const next = new Set(selected);
    if (next.has(lineItemId)) {
      next.delete(lineItemId);
    } else {
      next.add(lineItemId);
    }
    onSelectChange(next);
  };

  return (
    <section className="flex flex-col gap-4 rounded-[8px] bg-white p-6">
      <header className="flex items-center gap-2">
        <Package aria-hidden className="size-6 text-kadu-text" />
        <h2 className="font-inter text-[16px] font-medium tracking-[-0.48px] text-kadu-text">
          Ordered Items
        </h2>
      </header>

      <div className="overflow-x-auto rounded-[8px] border border-[#eeeff2]">
        <table className="w-full min-w-[760px] table-auto">
          <thead className="bg-[#f6f7f9]">
            <tr>
              {editable && (
                <ColHeader className="w-12">
                  <button
                    type="button"
                    aria-label={
                      allSelected ? "Deselect all items" : "Select all items"
                    }
                    aria-checked={allSelected}
                    role="checkbox"
                    onClick={toggleAll}
                    className="inline-flex"
                  >
                    {allSelected ? (
                      <SquareCheck
                        aria-hidden
                        className="size-4 text-kadu-navy"
                      />
                    ) : (
                      <Square
                        aria-hidden
                        className={cn(
                          "size-4",
                          someSelected
                            ? "text-kadu-navy"
                            : "text-kadu-description",
                        )}
                      />
                    )}
                  </button>
                </ColHeader>
              )}
              <ColHeader>Items</ColHeader>
              <ColHeader>QTY</ColHeader>
              {!compact && <ColHeader>Verified Qty</ColHeader>}
              <ColHeader>Base Price</ColHeader>
              <ColHeader>Total</ColHeader>
              {!compact && <ColHeader>Status</ColHeader>}
            </tr>
          </thead>
          <tbody>
            {order.lineItems.map((li) => (
              <ItemRow
                key={li.id}
                item={li}
                orderStatus={order.status}
                editable={editable}
                compact={compact}
                isSelected={selected.has(li.id)}
                onToggle={() => toggleOne(li.id)}
                verifiedQty={verifiedQty[li.id] ?? li.quantity}
                onVerifiedQtyChange={(v) => onVerifiedQtyChange(li.id, v)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

interface ItemRowProps {
  item: OrderLineItem;
  orderStatus: OrderStatus;
  editable: boolean;
  compact: boolean;
  isSelected: boolean;
  onToggle: () => void;
  verifiedQty: number;
  onVerifiedQtyChange: (value: number) => void;
}

function ItemRow({
  item,
  orderStatus,
  editable,
  compact,
  isSelected,
  onToggle,
  verifiedQty,
  onVerifiedQtyChange,
}: ItemRowProps) {
  const total = item.unitPrice * item.quantity;

  const handleQtyChange = (raw: string) => {
    if (raw === "") {
      onVerifiedQtyChange(0);
      return;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    // Clamp to [0, ordered quantity]. Verified can't exceed ordered.
    const clamped = Math.max(0, Math.min(item.quantity, Math.floor(parsed)));
    onVerifiedQtyChange(clamped);
  };

  return (
    <tr className="border-t border-[#eeeff2] first:border-t-0">
      {editable && (
        <td className="px-4 py-4 align-middle">
          <button
            type="button"
            role="checkbox"
            aria-checked={isSelected}
            aria-label={`Select ${item.itemName}`}
            onClick={onToggle}
          >
            {isSelected ? (
              <SquareCheck aria-hidden className="size-4 text-kadu-navy" />
            ) : (
              <Square aria-hidden className="size-4 text-kadu-description" />
            )}
          </button>
        </td>
      )}
      <td className="px-4 py-4 align-middle">
        <div className="flex items-center gap-3">
          <div
            aria-hidden
            className="flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-[#f4f4f4] text-kadu-description"
          >
            <Package className="size-4" />
          </div>
          <span className="font-geist text-[12px] font-medium uppercase tracking-[0.5px] text-kadu-text">
            {item.itemName}
          </span>
        </div>
      </td>
      <td className="px-4 py-4 align-middle font-geist text-[12px] text-kadu-text">
        {item.quantity}
      </td>
      {!compact && (
        <td className="px-4 py-4 align-middle">
          {editable ? (
            <input
              type="number"
              min={0}
              max={item.quantity}
              step={1}
              inputMode="numeric"
              value={verifiedQty}
              onChange={(e) => handleQtyChange(e.target.value)}
              aria-label={`Verified quantity for ${item.itemName}`}
              className="h-8 w-16 rounded-[6px] border border-[#eeeff2] bg-white px-2 text-center font-geist text-[12px] text-kadu-text outline-none transition-colors focus:border-kadu-navy"
            />
          ) : (
            <span className="font-geist text-[12px] text-kadu-text">
              {verifiedQty}
            </span>
          )}
        </td>
      )}
      <td className="px-4 py-4 align-middle font-geist text-[12px] text-kadu-text">
        {formatCents(item.unitPrice)}
      </td>
      <td className="px-4 py-4 align-middle font-geist text-[12px] font-medium text-kadu-text">
        {formatCents(total)}
      </td>
      {!compact && (
        <td className="px-4 py-4 align-middle">
          <StatusBadge status={orderStatus} />
        </td>
      )}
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
