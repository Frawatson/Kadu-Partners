/**
 * Dashboard Page — the daily at-a-glance for shop owners.
 *
 * Shows:
 * - Setup progress banner (if incomplete)
 * - Stats row: pending orders, today's revenue, low stock items, rating, wallet balance
 * - Verify Pickup quick-action (always prominent)
 * - Recent orders table
 * - Revenue chart (7-day bar chart)
 * - Low stock alerts
 */

import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  AlertTriangle,
  Star,
  Wallet,
  ScanQrCode,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { apiClient } from "@/lib/api-client";
import { useLocationStore } from "@/stores/location.store";
import { useAuthStore } from "@/stores/auth.store";
import { formatCents } from "@/lib/money";
import { formatDate, timeAgo, cn } from "@/lib/utils";
import { ORDER_STATUS_LABELS } from "@/types/order";
import type { MaterialsOrder, OrderStatus } from "@/types/order";
import type { CatalogItem } from "@/types/catalog";

interface DashboardData {
  pendingOrders: number;
  todayRevenue: number;
  lowStockItems: number;
  rating: { score: number; reviewCount: number };
  walletBalance: number;
  recentOrders: MaterialsOrder[];
  revenueChart: { date: string; revenue: number }[];
  lowStockList: CatalogItem[];
}

// ─── Order status badge colors ────────────────────────────────────────────────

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

// ─── Page ─────────────────────────────────────────────────────────────────────

export function DashboardPage() {
  const partner = useAuthStore((s) => s.partner);
  const activeLocationId = useLocationStore((s) => s.activeLocationId);

  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ["dashboard", activeLocationId],
    queryFn: async () => {
      const res = await apiClient.get<DashboardData>("/partner/dashboard", {
        params: { locationId: activeLocationId },
      });
      return res.data;
    },
    enabled: !!activeLocationId,
  });

  const setupComplete = partner?.setupProgress?.percentComplete === 100;

  return (
    <div className="space-y-6 p-6">
      {/* Setup progress banner */}
      {partner && !setupComplete && (
        <SetupProgressBanner progress={partner.setupProgress} />
      )}

      {/* Verify Pickup hero CTA */}
      <VerifyPickupBanner pendingCount={data?.pendingOrders ?? 0} />

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard
          label="Pending Orders"
          value={isLoading ? "—" : String(data?.pendingOrders ?? 0)}
          icon={<ShoppingCart className="h-5 w-5 text-kadu-navy" />}
          href="/orders"
        />
        <StatCard
          label="Today's Revenue"
          value={isLoading ? "—" : formatCents(data?.todayRevenue ?? 0)}
          icon={<TrendingUp className="h-5 w-5 text-kadu-success" />}
        />
        <StatCard
          label="Low Stock Items"
          value={isLoading ? "—" : String(data?.lowStockItems ?? 0)}
          icon={<AlertTriangle className="h-5 w-5 text-kadu-warning" />}
          href="/catalog?filter=LOW_STOCK"
          alert={(data?.lowStockItems ?? 0) > 0}
        />
        <StatCard
          label="Rating"
          value={isLoading ? "—" : `${((data?.rating?.score ?? 0) / 10).toFixed(1)}`}
          sub={data ? `(${data.rating.reviewCount} reviews)` : undefined}
          icon={<Star className="h-5 w-5 text-amber-400" />}
        />
        <StatCard
          label="Wallet Balance"
          value={isLoading ? "—" : formatCents(data?.walletBalance ?? 0)}
          icon={<Wallet className="h-5 w-5 text-kadu-info" />}
          href="/wallet"
        />
      </div>

      {/* Revenue chart + Low stock alerts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RevenueChart data={data?.revenueChart} isLoading={isLoading} />
        </div>
        <div>
          <LowStockList items={data?.lowStockList} isLoading={isLoading} />
        </div>
      </div>

      {/* Recent orders */}
      <RecentOrders orders={data?.recentOrders} isLoading={isLoading} />
    </div>
  );
}

// ─── Setup Progress Banner ────────────────────────────────────────────────────

function SetupProgressBanner({
  progress,
}: {
  progress: {
    profileComplete: boolean;
    photosUploaded: boolean;
    catalogHasItems: boolean;
    payoutMethodSet: boolean;
    percentComplete: number;
  };
}) {
  const steps = [
    { done: progress.profileComplete, label: "Business profile completed" },
    { done: progress.photosUploaded, label: "Upload storefront photos (min 2)" },
    { done: progress.catalogHasItems, label: "Add at least 1 catalog item" },
    { done: progress.payoutMethodSet, label: "Set up payout method" },
  ];

  return (
    <div className="rounded-2xl border border-kadu-border bg-kadu-surface p-5">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="font-geist text-sm font-semibold text-kadu-text">
            Shop Setup — {progress.percentComplete}% complete
          </p>
          <p className="font-satoshi text-xs text-kadu-gray">
            Complete all steps to go live
          </p>
        </div>
        <Link
          to="/settings"
          className="font-satoshi text-sm text-kadu-navy hover:underline"
        >
          Complete setup →
        </Link>
      </div>

      {/* Progress bar */}
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-kadu-border">
        <div
          className="h-full rounded-full bg-kadu-navy transition-all"
          style={{ width: `${progress.percentComplete}%` }}
        />
      </div>

      <ul className="space-y-1.5">
        {steps.map(({ done, label }) => (
          <li key={label} className="flex items-center gap-2 font-satoshi text-sm">
            <span className={cn("h-4 w-4 rounded-full border text-[10px] flex items-center justify-center font-bold",
              done ? "border-kadu-success bg-kadu-success text-white" : "border-kadu-border bg-kadu-bg text-transparent"
            )}>
              ✓
            </span>
            <span className={done ? "text-kadu-gray line-through" : "text-kadu-text"}>{label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ─── Verify Pickup Banner ─────────────────────────────────────────────────────

function VerifyPickupBanner({ pendingCount }: { pendingCount: number }) {
  const navigate = useNavigate();
  return (
    <div className="flex items-center justify-between rounded-2xl bg-kadu-navy px-5 py-4 text-white">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-white/15 p-2.5">
          <ScanQrCode className="h-5 w-5" />
        </div>
        <div>
          <p className="font-geist text-sm font-semibold">Verify Pickup</p>
          <p className="font-satoshi text-xs text-white/70">
            {pendingCount > 0
              ? `${pendingCount} order${pendingCount !== 1 ? "s" : ""} awaiting pickup`
              : "No orders pending pickup right now"}
          </p>
        </div>
      </div>
      <button
        onClick={() => navigate("/orders?action=verify")}
        className="flex items-center gap-1.5 rounded-xl bg-kadu-amber px-4 py-2 font-satoshi text-sm font-medium text-white hover:bg-amber-500 transition-colors"
      >
        Open scanner
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  sub,
  icon,
  href,
  alert,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
  href?: string;
  alert?: boolean;
}) {
  const inner = (
    <div className={cn(
      "rounded-2xl border bg-kadu-surface p-4 transition-colors",
      href ? "cursor-pointer hover:border-kadu-navy/30" : "",
      alert ? "border-amber-200 bg-amber-50" : "border-kadu-border",
    )}>
      <div className="mb-3 flex items-center justify-between">
        <span className="font-satoshi text-xs text-kadu-gray">{label}</span>
        {icon}
      </div>
      <p className="font-geist text-2xl font-semibold text-kadu-text">{value}</p>
      {sub && <p className="mt-0.5 font-satoshi text-xs text-kadu-gray">{sub}</p>}
    </div>
  );

  if (href) return <Link to={href}>{inner}</Link>;
  return inner;
}

// ─── Revenue Chart ────────────────────────────────────────────────────────────

function RevenueChart({
  data,
  isLoading,
}: {
  data?: { date: string; revenue: number }[];
  isLoading: boolean;
}) {
  return (
    <div className="rounded-2xl border border-kadu-border bg-kadu-surface p-5">
      <p className="mb-4 font-geist text-sm font-semibold text-kadu-text">
        Revenue — Last 7 days
      </p>
      {isLoading || !data ? (
        <div className="h-[180px] animate-pulse rounded-xl bg-kadu-bg" />
      ) : (
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={data} barSize={20}>
            <XAxis
              dataKey="date"
              tickFormatter={(d: string) =>
                new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" })
              }
              tick={{ fontFamily: "Satoshi, sans-serif", fontSize: 11, fill: "#6B7280" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v: number) => `$${(v / 100).toFixed(0)}`}
              tick={{ fontFamily: "Satoshi, sans-serif", fontSize: 11, fill: "#6B7280" }}
              axisLine={false}
              tickLine={false}
              width={50}
            />
            <Tooltip
              formatter={(v: unknown) => [formatCents(v as number), "Revenue"]}
              labelFormatter={(d: unknown) => formatDate(d as string)}
              contentStyle={{
                fontFamily: "Satoshi, sans-serif",
                fontSize: 12,
                borderRadius: 10,
                border: "1px solid #E5E7EB",
              }}
            />
            <Bar dataKey="revenue" fill="#132E69" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

// ─── Low Stock List ───────────────────────────────────────────────────────────

function LowStockList({
  items,
  isLoading,
}: {
  items?: CatalogItem[];
  isLoading: boolean;
}) {
  return (
    <div className="rounded-2xl border border-kadu-border bg-kadu-surface p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="font-geist text-sm font-semibold text-kadu-text">Stock Alerts</p>
        <Link to="/catalog?filter=LOW_STOCK" className="font-satoshi text-xs text-kadu-navy hover:underline">
          View all →
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-lg bg-kadu-bg" />
          ))}
        </div>
      ) : !items || items.length === 0 ? (
        <p className="font-satoshi text-sm text-kadu-gray">All items are well-stocked.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between">
              <div>
                <p className="font-satoshi text-sm text-kadu-text line-clamp-1">{item.name}</p>
                <p className="font-satoshi text-xs text-kadu-gray">
                  {item.stockStatus === "OUT_OF_STOCK" ? "Out of stock" : `${item.stockQuantity} left`}
                </p>
              </div>
              <Link
                to={`/catalog?edit=${item.id}`}
                className="rounded-lg border border-kadu-border px-2.5 py-1 font-satoshi text-xs text-kadu-navy hover:bg-kadu-bg"
              >
                Update
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ─── Recent Orders ────────────────────────────────────────────────────────────

function RecentOrders({
  orders,
  isLoading,
}: {
  orders?: MaterialsOrder[];
  isLoading: boolean;
}) {
  return (
    <div className="rounded-2xl border border-kadu-border bg-kadu-surface">
      <div className="flex items-center justify-between px-5 py-4 border-b border-kadu-border">
        <p className="font-geist text-sm font-semibold text-kadu-text">Recent Orders</p>
        <Link to="/orders" className="font-satoshi text-sm text-kadu-navy hover:underline">
          View all orders →
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-3 p-5">
          {[1, 2, 3].map((i) => <div key={i} className="h-12 animate-pulse rounded-xl bg-kadu-bg" />)}
        </div>
      ) : !orders || orders.length === 0 ? (
        <p className="px-5 py-6 font-satoshi text-sm text-kadu-gray">No orders yet.</p>
      ) : (
        <table className="w-full">
          <thead>
            <tr className="border-b border-kadu-border">
              {["Order", "Contractor", "Items", "Total", "Status", "Date"].map((h) => (
                <th key={h} className="px-4 py-3 text-left font-satoshi text-xs font-medium text-kadu-gray">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-b border-kadu-border last:border-0 hover:bg-kadu-bg transition-colors">
                <td className="px-4 py-3">
                  <Link to={`/orders/${order.id}`} className="font-satoshi text-sm font-medium text-kadu-navy hover:underline">
                    {order.reference}
                  </Link>
                </td>
                <td className="px-4 py-3 font-satoshi text-sm text-kadu-text">{order.contractor.name}</td>
                <td className="px-4 py-3 font-satoshi text-sm text-kadu-gray">{order.lineItems.length} item{order.lineItems.length !== 1 ? "s" : ""}</td>
                <td className="px-4 py-3 font-satoshi text-sm text-kadu-text">{formatCents(order.baseTotal)}</td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2.5 py-1 font-satoshi text-xs font-medium", STATUS_COLORS[order.status])}>
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                </td>
                <td className="px-4 py-3 font-satoshi text-xs text-kadu-gray">{timeAgo(order.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
