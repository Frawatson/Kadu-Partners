import { http, HttpResponse, delay } from "msw";
import { mockItems, mockOrders } from "@/mocks/data";
import type { MaterialsOrder } from "@/types/order";

export const dashboardHandlers = [
  // Dashboard summary stats
  http.get("/api/v1/partner/dashboard", async ({ request }) => {
    await delay(350);
    const url = new URL(request.url);
    const locationId = url.searchParams.get("locationId") ?? "loc-001";

    const locationOrders = mockOrders.filter((o) => o.locationId === locationId);
    const pendingOrders = locationOrders.filter((o) =>
      ["NEW", "FUNDED", "CONFIRMED", "PREPARING", "READY_FOR_PICKUP"].includes(o.status),
    ).length;

    const lowStockItems = mockItems.filter((i) => i.stockStatus === "LOW_STOCK").length;

    // Today's revenue = sum of PICKED_UP orders today (mock: just use static value)
    const todayRevenue = 24500; // $245.00 in cents

    return HttpResponse.json({
      data: {
        pendingOrders,
        todayRevenue,
        lowStockItems,
        rating: { score: 46, reviewCount: 23 }, // 4.6 stars
        walletBalance: 128050,
        recentOrders: locationOrders.slice(0, 5),
        revenueChart: generateRevenueChart(),
        lowStockList: mockItems.filter((i) => i.stockStatus !== "IN_STOCK").slice(0, 5),
      },
      meta: { requestId: "req_mock_dash", serverTime: new Date().toISOString() },
    });
  }),
];

function generateRevenueChart() {
  const days = 7;
  return Array.from({ length: days }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (days - 1 - i));
    return {
      date: date.toISOString().split("T")[0],
      revenue: Math.floor(Math.random() * 50000) + 5000,
    };
  }) satisfies { date: string; revenue: number }[];
}

// Keeps TS happy about the unused import
void ([] as MaterialsOrder[]);
