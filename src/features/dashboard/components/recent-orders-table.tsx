/**
 * Recent Orders table — Figma 1080:711 bottom section.
 *
 * 7-column native <table>: visual checkbox / order ref / contractor block /
 * items summary / total / status pill / date. Up to 4 rows are rendered
 * by default (the dashboard handler returns the slice). Empty state
 * replaces the body with the shared <EmptyState>. A centred outline
 * "View All" button below the table navigates to /orders when there are
 * orders to view; the button is hidden in the empty state.
 *
 * NOTE(phase-5): the row checkboxes are visual placeholders for now —
 * the design shows them but no bulk-action toolbar exists yet. Phase 5
 * (Orders) decides whether to wire them up or drop them.
 */

import { useNavigate } from "react-router-dom";
import { ShoppingBag, Square } from "lucide-react";
import type { MaterialsOrder, OrderLineItem } from "@/types/order";
import { formatDate, getInitials } from "@/lib/utils";
import { formatCents } from "@/lib/money";
import { StatusBadge } from "@/components/ui";
import { EmptyState } from "@/components/ui/empty-state";

interface RecentOrdersTableProps {
  orders: readonly MaterialsOrder[];
  /** Click handler for "View All". Defaults to `navigate("/orders")`. */
  onViewAll?: () => void;
}

function formatItemsSummary(items: readonly OrderLineItem[]): string {
  if (items.length === 0) return "—";
  const head = `${items[0].itemName} ×${items[0].quantity}`;
  if (items.length === 1) return head;
  return `${head} +${items.length - 1} more`;
}

export function RecentOrdersTable({
  orders,
  onViewAll,
}: RecentOrdersTableProps) {
  const navigate = useNavigate();
  const handleViewAll = () => {
    if (onViewAll) {
      onViewAll();
    } else {
      navigate("/orders");
    }
  };

  const isEmpty = orders.length === 0;

  return (
    <section className="flex flex-col gap-4">
      <header className="flex h-8 items-center gap-2">
        <ShoppingBag
          aria-hidden
          className="size-6 shrink-0 text-kadu-text"
        />
        <h2 className="font-inter text-[16px] font-medium tracking-[-0.48px] text-kadu-text">
          Recent Orders
        </h2>
      </header>

      <div className="rounded-[8px] bg-[#fafafa]">
        {isEmpty ? (
          <div className="flex h-[386px] items-center justify-center px-4">
            <EmptyState
              title="No Orders!"
              description="Stay tuned for updates on revenue trends and any overdue tasks that may affect our finances."
            />
          </div>
        ) : (
          <table className="w-full table-fixed">
            <colgroup>
              <col className="w-12" />
              <col className="w-[106px]" />
              <col className="w-[220px]" />
              <col className="w-[220px]" />
              <col className="w-[100px]" />
              <col />
              <col />
            </colgroup>
            <thead>
              <tr className="bg-[#eff1f3]">
                <th aria-hidden className="px-4 py-3" />
                <ColHeader>Order</ColHeader>
                <ColHeader>Contractor</ColHeader>
                <ColHeader>Items</ColHeader>
                <ColHeader>Total</ColHeader>
                <ColHeader>Status</ColHeader>
                <ColHeader>Date</ColHeader>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr
                  key={order.id}
                  className="border-b border-[#eeeff2] bg-white last:border-b-0"
                >
                  <td className="px-4 py-3 align-middle">
                    <Square
                      aria-hidden
                      className="size-4 text-kadu-description"
                    />
                  </td>
                  <td className="px-2 py-3 align-middle font-geist text-[12px] tracking-[-0.24px] text-kadu-text">
                    {order.reference}
                  </td>
                  <td className="px-2 py-3 align-middle">
                    <div className="flex items-center gap-2">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-kadu-navy font-geist text-[10px] font-medium text-white">
                        {getInitials(order.contractor.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-geist text-[12px] font-medium text-kadu-text">
                          {order.contractor.name}
                        </p>
                        <p className="truncate font-geist text-[11px] text-kadu-description">
                          {order.contractor.phone}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="truncate px-2 py-3 align-middle font-geist text-[12px] text-kadu-text">
                    {formatItemsSummary(order.lineItems)}
                  </td>
                  <td className="px-2 py-3 align-middle font-geist text-[12px] font-medium text-kadu-text">
                    {formatCents(order.baseTotal)}
                  </td>
                  <td className="px-2 py-3 align-middle">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-2 py-3 align-middle font-geist text-[12px] text-kadu-description">
                    {formatDate(order.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {!isEmpty && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleViewAll}
            className="rounded-full border border-kadu-navy bg-transparent px-5 py-2 font-geist text-[14px] font-medium text-kadu-navy transition-colors hover:bg-kadu-navy hover:text-white"
          >
            View All
          </button>
        </div>
      )}
    </section>
  );
}

function ColHeader({ children }: { children: React.ReactNode }) {
  return (
    <th
      scope="col"
      className="px-2 py-3 text-left font-geist text-[12px] font-medium uppercase tracking-[-0.24px] text-kadu-description"
    >
      {children}
    </th>
  );
}
