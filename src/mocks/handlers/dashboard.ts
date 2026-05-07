/**
 * Dashboard summary handler.
 *
 * Phase 3 will pull design context for frame 1080:711 and lock the exact
 * KPI set. This stub returns a reasonable shape so the dashboard page can
 * render skeletons + final numbers without 404ing.
 *
 * NOTE(backend-shape): KPIs and recent-orders length are guesses.
 */

import { http, delay } from "msw";
import { mockOrders, mockWallet } from "@/mocks/data";
import { ACTIVE_STATUSES } from "@/types/order";
import type { MaterialsOrder } from "@/types/order";
import { envelope } from "@/mocks/envelope";

export interface DashboardSummary {
  kpis: {
    activeOrders: number;
    /** Pending payouts in USD cents. */
    pendingPayouts: number;
    /** Average partner rating, 0–5. */
    rating: number;
    /** All-time earnings in USD cents. */
    totalEarned: number;
  };
  recentOrders: MaterialsOrder[];
}

const activeStatusSet = new Set<string>(ACTIVE_STATUSES);

export const dashboardHandlers = [
  http.get("/api/v1/dashboard/summary", async () => {
    await delay(200);

    const activeOrders = mockOrders.filter((o) => activeStatusSet.has(o.status))
      .length;

    const recentOrders = [...mockOrders]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 5);

    return envelope<DashboardSummary>({
      kpis: {
        activeOrders,
        pendingPayouts: mockWallet.pendingBalance,
        rating: 4.8,
        totalEarned: mockWallet.totalEarned,
      },
      recentOrders,
    });
  }),
];
