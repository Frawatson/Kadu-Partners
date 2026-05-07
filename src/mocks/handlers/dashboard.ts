/**
 * Dashboard summary handler — Figma 1080:711 (loaded) + 1258:19101 (empty).
 *
 * Honours `?empty=1` to return the zero-state shape so the e2e suite and
 * design QA can verify per-section empty states without mutating module
 * state.
 *
 * NOTE(backend-shape): the real backend will dictate field names. The
 * setup checklist is intentionally returned as a `{key, label, done}`
 * tuple so the UI doesn't have to know which field on `setupProgress`
 * maps to which design label (`Profile`, `Hours`, `Photos`,
 * `Catalog Item`).
 */

import { http, delay } from "msw";
import type { MaterialsOrder } from "@/types/order";
import { mockOrders } from "@/mocks/data";
import { envelope } from "@/mocks/envelope";

export type SetupItemKey = "profile" | "hours" | "photos" | "catalog";

export interface SetupItem {
  key: SetupItemKey;
  label: string;
  done: boolean;
}

export interface DashboardSetup {
  /** 0–100. Banner is hidden when this hits 100. */
  percentComplete: number;
  items: SetupItem[];
}

export interface DashboardKpis {
  pendingOrders: number;
  /** Today's revenue in USD cents. */
  todaysRevenue: number;
  /** % change vs the prior day. `null` hides the sub-label. */
  todaysRevenueChangePct: number | null;
  lowStockItems: number;
  /** 0–5. */
  rating: number;
  reviewCount: number;
}

export type RevenueRange = "7d" | "30d";

export interface RevenuePoint {
  /** ISO date — the chart formats it. */
  date: string;
  /** Daily revenue in USD cents. */
  value: number;
}

export interface RevenueTrend {
  range: RevenueRange;
  points: RevenuePoint[];
}

export interface LowStockAlert {
  itemId: string;
  name: string;
  quantityRemaining: number;
}

export interface DashboardSummary {
  setup: DashboardSetup;
  kpis: DashboardKpis;
  revenueTrend: RevenueTrend;
  lowStockAlerts: LowStockAlert[];
  recentOrders: MaterialsOrder[];
}

// ── Fixture builders ────────────────────────────────────────────────────────

const SETUP_ITEMS_LOADED: SetupItem[] = [
  { key: "profile", label: "Profile", done: true },
  { key: "hours", label: "Hours", done: true },
  { key: "photos", label: "Photos", done: false },
  { key: "catalog", label: "Catalog Item", done: false },
];

const SETUP_ITEMS_EMPTY: SetupItem[] = [
  { key: "profile", label: "Profile", done: false },
  { key: "hours", label: "Hours", done: false },
  { key: "photos", label: "Photos", done: false },
  { key: "catalog", label: "Catalog Item", done: false },
];

function percentDone(items: SetupItem[]): number {
  if (items.length === 0) return 0;
  const done = items.filter((i) => i.done).length;
  return Math.round((done / items.length) * 100);
}

// 7 daily points trending up — matches the design's "Revenue Trend" card.
const REVENUE_TREND_LOADED: RevenuePoint[] = [
  { date: "2026-04-28", value: 80000 },
  { date: "2026-04-29", value: 95000 },
  { date: "2026-04-30", value: 88000 },
  { date: "2026-05-01", value: 110000 },
  { date: "2026-05-02", value: 102000 },
  { date: "2026-05-03", value: 100000 },
  { date: "2026-05-04", value: 124000 },
];

const LOW_STOCK_ALERTS_LOADED: LowStockAlert[] = [
  { itemId: "lsa-001", name: "Premium Cement", quantityRemaining: 2 },
  { itemId: "lsa-002", name: "Eco-Friendly Paint", quantityRemaining: 4 },
  { itemId: "lsa-003", name: "Stainless Steel Sink", quantityRemaining: 3 },
  { itemId: "lsa-004", name: "Recycled Wood Planks", quantityRemaining: 1 },
];

function buildLoaded(): DashboardSummary {
  const items = SETUP_ITEMS_LOADED;
  const recent = [...mockOrders]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4);
  return {
    setup: {
      percentComplete: percentDone(items),
      items,
    },
    kpis: {
      pendingOrders: 12,
      todaysRevenue: 124000, // $1,240
      todaysRevenueChangePct: 15,
      lowStockItems: LOW_STOCK_ALERTS_LOADED.length,
      rating: 4.8,
      reviewCount: 43,
    },
    revenueTrend: { range: "7d", points: REVENUE_TREND_LOADED },
    lowStockAlerts: LOW_STOCK_ALERTS_LOADED,
    recentOrders: recent,
  };
}

function buildEmpty(): DashboardSummary {
  return {
    setup: {
      percentComplete: percentDone(SETUP_ITEMS_EMPTY),
      items: SETUP_ITEMS_EMPTY,
    },
    kpis: {
      pendingOrders: 0,
      todaysRevenue: 0,
      todaysRevenueChangePct: null,
      lowStockItems: 0,
      rating: 0,
      reviewCount: 0,
    },
    revenueTrend: { range: "7d", points: [] },
    lowStockAlerts: [],
    recentOrders: [],
  };
}

export const dashboardHandlers = [
  http.get("/api/v1/dashboard/summary", async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const summary =
      url.searchParams.get("empty") === "1" ? buildEmpty() : buildLoaded();
    return envelope<DashboardSummary>(summary);
  }),
];
