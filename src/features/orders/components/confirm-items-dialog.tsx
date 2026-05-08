/**
 * Confirm Items dialog — Figma 1562:2973.
 *
 * Opens when the partner clicks "Confirm All Items" on the order detail
 * page. Mini items table inside the dialog re-confirms what's about to
 * be sent. Confirm submits to POST /orders/:id/confirm-items.
 */

import { Package, Square, SquareCheck } from "lucide-react";
import {
  KaduDialog,
  KaduDialogContent,
  KaduDialogFooter,
  KaduDialogHeader,
  KaduDialogTitle,
} from "@/components/ui/kadu-dialog";
import { cn } from "@/lib/utils";
import type { MaterialsOrder } from "@/types/order";

interface ConfirmItemsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: MaterialsOrder;
  /** Verified-qty values keyed by lineItemId — mirrored from the parent. */
  verifiedQty: Record<string, number>;
  /** Selected line item ids — mirrored from the parent. */
  selected: ReadonlySet<string>;
  isPending: boolean;
  onConfirm: () => void;
}

export function ConfirmItemsDialog({
  open,
  onOpenChange,
  order,
  verifiedQty,
  selected,
  isPending,
  onConfirm,
}: ConfirmItemsDialogProps) {
  // Items being submitted = those checked. Empty selection means we
  // don't have anything to confirm yet — we still render the dialog
  // so the partner can see context, but the confirm button stays
  // disabled.
  const hasSelection = selected.size > 0;

  return (
    <KaduDialog open={open} onOpenChange={onOpenChange}>
      <KaduDialogContent size="lg" showCloseButton={false}>
        <KaduDialogHeader>
          <KaduDialogTitle>
            Are you sure you want to Confirm Order Items?
          </KaduDialogTitle>
          <p className="font-inter text-[14px] text-kadu-description">
            The contractor will be notified that the selected items are ready
            to prepare.
          </p>
        </KaduDialogHeader>

        <div className="mt-4 overflow-x-auto rounded-[8px] border border-[#eeeff2]">
          <table className="w-full table-auto">
            <thead className="bg-[#f6f7f9]">
              <tr>
                <th
                  scope="col"
                  className="w-12 px-4 py-3 text-left font-geist text-[12px] font-medium uppercase tracking-[-0.24px] text-kadu-description"
                />
                <th
                  scope="col"
                  className="px-4 py-3 text-left font-geist text-[12px] font-medium uppercase tracking-[-0.24px] text-kadu-description"
                >
                  Items
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-left font-geist text-[12px] font-medium uppercase tracking-[-0.24px] text-kadu-description"
                >
                  Qty
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-left font-geist text-[12px] font-medium uppercase tracking-[-0.24px] text-kadu-description"
                >
                  Verified Qty
                </th>
              </tr>
            </thead>
            <tbody>
              {order.lineItems.map((li) => {
                const isSelected = selected.has(li.id);
                const qty = verifiedQty[li.id] ?? li.quantity;
                return (
                  <tr
                    key={li.id}
                    className={cn(
                      "border-t border-[#eeeff2] first:border-t-0",
                      !isSelected && "opacity-60",
                    )}
                  >
                    <td className="px-4 py-3 align-middle">
                      {isSelected ? (
                        <SquareCheck
                          aria-label={`${li.itemName} confirmed`}
                          className="size-4 text-kadu-navy"
                        />
                      ) : (
                        <Square
                          aria-label={`${li.itemName} not confirmed`}
                          className="size-4 text-kadu-description"
                        />
                      )}
                    </td>
                    <td className="px-4 py-3 align-middle">
                      <div className="flex items-center gap-3">
                        <div
                          aria-hidden
                          className="flex size-8 shrink-0 items-center justify-center rounded-[6px] bg-[#f4f4f4] text-kadu-description"
                        >
                          <Package className="size-4" />
                        </div>
                        <span className="font-geist text-[12px] font-medium uppercase tracking-[0.5px] text-kadu-text">
                          {li.itemName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 align-middle font-geist text-[12px] text-kadu-text">
                      {li.quantity}
                    </td>
                    <td className="px-4 py-3 align-middle font-geist text-[12px] text-kadu-text">
                      {qty}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <KaduDialogFooter>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
            className="rounded-full border border-[#eeeff2] bg-white px-5 py-2 font-geist text-[14px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isPending || !hasSelection}
            title={
              hasSelection ? undefined : "Select at least one item to confirm"
            }
            className="rounded-full bg-kadu-navy px-5 py-2 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "Confirming…" : "Confirm"}
          </button>
        </KaduDialogFooter>
      </KaduDialogContent>
    </KaduDialog>
  );
}
