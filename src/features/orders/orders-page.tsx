/**
 * Orders Page — list of all materials orders for the active location.
 *
 * - Tabs: Active / All / Completed / Cancelled
 * - Verify Pickup action (top CTA)
 * - Order rows linking to /orders/:id
 */

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { ScanQrCode, ShoppingBag } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { useLocationStore } from "@/stores/location.store";
import { formatCents } from "@/lib/money";
import { timeAgo, cn } from "@/lib/utils";
import type { MaterialsOrder, OrderStatus } from "@/types/order";
import { ACTIVE_STATUSES, ORDER_STATUS_LABELS } from "@/types/order";

// Tab config
type TabKey = "ACTIVE" | "ALL" | "COMPLETED" | "CANCELLED";

const TABS: { key: TabKey; label: string }[] = [
  { key: "ACTIVE", label: "Active" },
  { key: "ALL", label: "All Orders" },
  { key: "COMPLETED", label: "Completed" },
  { key: "CANCELLED", label: "Cancelled" },
];

const STATUS_COLORS: Record<OrderStatus, string> = {
  NEW: "bg-blue-100 text-blue-700",
  FUNDED: "bg-emerald-100 text-emerald-700",
  CONFIRMED: "bg-teal-100 text-teal-700",
  PREPARING: "bg-amber-100 text-amber-700",
  READY_FOR_PICKUP: "bg-green-100 text-green-700",
  PICKED_UP: "bg-green-200 text-green-900",
  CANCELLED: "bg-gray-100 text-gray-500",
  RETURN_REQUESTED: "bg-orange-100 text-orange-700",
  RETURN_CONFIRMED: "bg-green-100 text-green-700",
  RETURN_REJECTED: "bg-red-100 text-red-700",
};

interface OrdersResponse {
  orders: MaterialsOrder[];
  total: number;
}

export function OrdersPage() {
  const activeLocationId = useLocationStore((s) => s.activeLocationId);
  const [tab, setTab] = useState<TabKey>("ACTIVE");
  const [searchParams] = useSearchParams();
  const verifyMode = searchParams.get("action") === "verify";

  const statusFilter: OrderStatus[] | undefined =
    tab === "ACTIVE"
      ? ACTIVE_STATUSES
      : tab === "COMPLETED"
        ? ["PICKED_UP"]
        : tab === "CANCELLED"
          ? ["CANCELLED"]
          : undefined;

  const { data, isLoading } = useQuery<OrdersResponse>({
    queryKey: ["orders", activeLocationId, tab],
    queryFn: async () => {
      const res = await apiClient.get<OrdersResponse>("/partner/orders", {
        params: {
          locationId: activeLocationId,
          statuses: statusFilter?.join(","),
        },
      });
      return res.data;
    },
    enabled: !!activeLocationId,
  });

  return (
    <div className="space-y-5 p-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-geist text-xl font-semibold text-kadu-text">Orders</h1>
          <p className="mt-0.5 font-satoshi text-sm text-kadu-gray">
            Manage and track materials orders for your shop
          </p>
        </div>

        {/* Verify Pickup CTA */}
        <Link
          to="/orders?action=verify"
          className={cn(
            "flex items-center gap-2 rounded-full px-4 py-2.5 font-satoshi text-sm font-medium transition-colors",
            verifyMode
              ? "bg-kadu-amber text-white"
              : "bg-kadu-navy text-white hover:bg-[#0d2050]",
          )}
        >
          <ScanQrCode className="h-4 w-4" />
          Verify Pickup
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl bg-kadu-bg p-1 w-fit">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              "rounded-lg px-4 py-2 font-satoshi text-sm transition-colors",
              tab === key
                ? "bg-kadu-surface font-medium text-kadu-text shadow-sm"
                : "text-kadu-gray hover:text-kadu-text",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Orders list */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-kadu-bg" />
          ))}
        </div>
      ) : !data?.orders.length ? (
        <div className="flex flex-col items-center py-16">
          <ShoppingBag className="h-10 w-10 text-kadu-gray/30" />
          <p className="mt-3 font-geist text-base font-medium text-kadu-text">No orders here</p>
          <p className="mt-1 font-satoshi text-sm text-kadu-gray">
            {tab === "ACTIVE" ? "You're all caught up." : "Nothing to show for this filter."}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-kadu-border bg-kadu-surface overflow-hidden">
          <table className="w-full">
            <thead className="bg-kadu-bg">
              <tr>
                {["Order #", "Contractor", "Items", "Total", "Status", "Updated"].map((h) => (
                  <th key={h} className="px-5 py-3 text-left font-satoshi text-xs font-medium text-kadu-gray">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.orders.map((order) => (
                <tr key={order.id} className="border-t border-kadu-border hover:bg-kadu-bg/50 transition-colors">
                  <td className="px-5 py-4">
                    <Link
                      to={`/orders/${order.id}`}
                      className="font-satoshi text-sm font-medium text-kadu-navy hover:underline"
                    >
                      {order.reference}
                    </Link>
                  </td>
                  <td className="px-5 py-4 font-satoshi text-sm text-kadu-text">
                    {order.contractor.name}
                  </td>
                  <td className="px-5 py-4 font-satoshi text-sm text-kadu-gray">
                    {order.lineItems.length}
                  </td>
                  <td className="px-5 py-4 font-satoshi text-sm text-kadu-text">
                    {formatCents(order.baseTotal)}
                  </td>
                  <td className="px-5 py-4">
                    <span className={cn("rounded-full px-2.5 py-1 font-satoshi text-xs font-medium", STATUS_COLORS[order.status])}>
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                  </td>
                  <td className="px-5 py-4 font-satoshi text-xs text-kadu-gray">
                    {timeAgo(order.updatedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
