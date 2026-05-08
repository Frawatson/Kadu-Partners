/**
 * Orders table — Figma 1254:1525.
 *
 * Columns: ORDER ID · CONTRACTOR · TOTAL · STATUS · DATE · ACTIONS.
 *
 * Note: the design also shows a "Customer" column, but our data model
 * doesn't track a customer separately from the contractor (a contractor
 * places the order on behalf of a customer; only contractor data lives
 * on `MaterialsOrder`). We render contractor only and flag this as a
 * designer question for the next sync.
 *
 * Bulk-select checkboxes from the design are out of scope for PR-5A —
 * no bulk-action toolbar exists yet. They'll land alongside any bulk
 * lifecycle action that's specced.
 */

import { Eye } from "lucide-react";
import { Link } from "react-router-dom";
import { StatusBadge } from "@/components/ui";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCents } from "@/lib/money";
import { cn, formatDate, getInitials } from "@/lib/utils";
import type { MaterialsOrder } from "@/types/order";

interface OrdersTableProps {
  orders: readonly MaterialsOrder[];
  emptyTitle: string;
  emptyDescription: string;
}

export function OrdersTable({
  orders,
  emptyTitle,
  emptyDescription,
}: OrdersTableProps) {
  if (orders.length === 0) {
    return (
      <div className="flex min-h-[320px] items-center justify-center rounded-[8px] bg-white">
        <EmptyState title={emptyTitle} description={emptyDescription} />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-[8px] bg-white">
      <table className="w-full min-w-[840px] table-auto">
        <thead>
          <tr className="border-b border-[#eeeff2]">
            <ColHeader>Order ID</ColHeader>
            <ColHeader>Contractor</ColHeader>
            <ColHeader className="text-right">Total</ColHeader>
            <ColHeader>Status</ColHeader>
            <ColHeader>Date</ColHeader>
            <ColHeader className="text-right">Actions</ColHeader>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <OrderRow key={order.id} order={order} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function OrderRow({ order }: { order: MaterialsOrder }) {
  return (
    <tr className="border-b border-[#eeeff2] last:border-b-0 hover:bg-[#fafafa]">
      <td className="px-4 py-4 align-middle font-geist text-[12px] text-kadu-text">
        {order.reference}
      </td>
      <td className="px-4 py-4 align-middle">
        <div className="flex items-center gap-2">
          <div
            aria-hidden
            className="flex size-6 shrink-0 items-center justify-center rounded-full bg-kadu-navy font-geist text-[10px] font-medium text-white"
          >
            {getInitials(order.contractor.name)}
          </div>
          <span className="font-geist text-[12px] font-medium text-kadu-text">
            {order.contractor.name}
          </span>
        </div>
      </td>
      <td className="px-4 py-4 text-right align-middle font-geist text-[12px] font-medium text-kadu-text">
        {formatCents(order.baseTotal)}
      </td>
      <td className="px-4 py-4 align-middle">
        <StatusBadge status={order.status} />
      </td>
      <td className="px-4 py-4 align-middle font-geist text-[12px] text-kadu-description">
        {formatDate(order.createdAt)}
      </td>
      <td className="px-4 py-4 text-right align-middle">
        <Link
          to={`/orders/${order.id}`}
          aria-label={`View order ${order.reference}`}
          className="inline-flex size-8 items-center justify-center rounded-[8px] border border-[#eeeff2] bg-white text-kadu-text transition-colors hover:bg-[#f6f7f9]"
        >
          <Eye aria-hidden className="size-4" />
        </Link>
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
