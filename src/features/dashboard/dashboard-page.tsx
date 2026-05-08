/**
 * Dashboard — Figma 1080:711 (loaded) + 1258:19101 (empty).
 *
 * Phase 3B builds the setup banner, KPI grid, and Recent Orders table.
 * Phase 3C drops in the Revenue Trend chart + Low Stock Alerts cards
 * between the KPI grid and the orders table.
 */

import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, DollarSign, Hourglass, Star } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { formatCents } from "@/lib/money";
import type {
  DashboardSummary,
  RevenueRange,
} from "@/mocks/handlers/dashboard";
import { SetupBanner } from "./components/setup-banner";
import { KpiCard } from "./components/kpi-card";
import { RecentOrdersTable } from "./components/recent-orders-table";
import { RevenueTrendCard } from "./components/revenue-trend-card";
import { LowStockAlertsCard } from "./components/low-stock-alerts-card";

async function fetchSummary(empty: boolean): Promise<DashboardSummary> {
  const path = empty ? "/dashboard/summary?empty=1" : "/dashboard/summary";
  const res = await apiClient.get<DashboardSummary>(path);
  return res.data;
}

function formatChangePct(pct: number): string {
  return `${pct >= 0 ? "+" : ""}${pct}%`;
}

interface SubLabelDescriptor {
  text: string | undefined;
  tone: "muted" | "positive" | "warning";
}

function describeRevenueChange(pct: number | null): SubLabelDescriptor {
  if (pct === null) return { text: undefined, tone: "muted" };
  return {
    text: formatChangePct(pct),
    tone: pct >= 0 ? "positive" : "muted",
  };
}

function describeLowStock(count: number): SubLabelDescriptor {
  if (count > 0) return { text: "Low Stock Alert!", tone: "warning" };
  return { text: "Item", tone: "muted" };
}

export function DashboardPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEmptyMode = searchParams.get("mock") === "empty";
  // Local-only range toggle for now — the backend always returns 7-day data
  // in PR-3c. PR-4+ wires the request param so this drives the query.
  const [range, setRange] = useState<RevenueRange>("7d");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["dashboard-summary", isEmptyMode],
    queryFn: () => fetchSummary(isEmptyMode),
  });

  if (isLoading || !data) {
    return <DashboardSkeleton />;
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
        <p className="font-geist text-base font-medium text-kadu-text">
          We couldn't load your dashboard.
        </p>
        <p className="font-satoshi text-sm text-kadu-description">
          {error instanceof Error
            ? error.message
            : "Please try again in a moment."}
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-2 rounded-full border border-kadu-navy px-5 py-2 font-geist text-[14px] font-medium text-kadu-navy hover:bg-kadu-navy hover:text-white transition-colors"
        >
          Try again
        </button>
      </div>
    );
  }

  const revenueChange = describeRevenueChange(data.kpis.todaysRevenueChangePct);
  const lowStock = describeLowStock(data.kpis.lowStockItems);

  return (
    <div className="flex flex-col gap-6">
      <SetupBanner
        percentComplete={data.setup.percentComplete}
        items={data.setup.items}
        onCompleteSetup={() => navigate("/shop-profile")}
      />

      <div className="flex items-center gap-4">
        <KpiCard
          icon={Hourglass}
          title="Pending Order"
          value={String(data.kpis.pendingOrders)}
          subLabel="Orders"
        />
        <KpiCard
          icon={DollarSign}
          title="Today's Revenue"
          value={formatCents(data.kpis.todaysRevenue)}
          subLabel={revenueChange.text}
          subLabelTone={revenueChange.tone}
        />
        <KpiCard
          icon={AlertCircle}
          title="Low Stock Item"
          value={String(data.kpis.lowStockItems)}
          subLabel={lowStock.text}
          subLabelTone={lowStock.tone}
        />
        <KpiCard
          icon={Star}
          title="Rating"
          value={data.kpis.rating.toFixed(1)}
          subLabel={`${data.kpis.reviewCount} Reviews`}
        />
      </div>

      <div className="flex items-start gap-6">
        <RevenueTrendCard
          range={range}
          points={data.revenueTrend.points}
          onRangeChange={setRange}
        />
        <LowStockAlertsCard alerts={data.lowStockAlerts} />
      </div>

      <RecentOrdersTable orders={data.recentOrders} />
    </div>
  );
}

// ─── Loading skeleton ────────────────────────────────────────────────────────

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-[150px] rounded-[8px] bg-[#fafafa]" />
      <div className="flex items-center gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-[124px] flex-1 rounded-[8px] bg-[#fafafa]"
          />
        ))}
      </div>
      <div className="flex items-start gap-6">
        <div className="h-[420px] flex-1 rounded-[8px] bg-[#fafafa]" />
        <div className="h-[420px] flex-1 rounded-[8px] bg-[#fafafa]" />
      </div>
      <div className="h-[450px] rounded-[8px] bg-[#fafafa]" />
    </div>
  );
}
