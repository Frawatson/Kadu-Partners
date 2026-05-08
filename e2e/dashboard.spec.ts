import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { loginWithPhone } from "./helpers/auth";

test.describe("Dashboard — loaded state", () => {
  test.beforeEach(async ({ page }) => {
    await loginWithPhone(page);
    // loginWithPhone leaves us on /dashboard.
  });

  test("topbar shows the active store and no search input", async ({
    page,
  }) => {
    // mockPartner.locations[0].name → "Broad Street Store".
    await expect(page.getByText("Broad Street Store")).toBeVisible();
    // No search input on the dashboard.
    await expect(
      page.locator('input[placeholder*="Search" i]'),
    ).toHaveCount(0);
  });

  test("renders all four KPI cards", async ({ page }) => {
    await expect(page.getByText("Pending Order")).toBeVisible();
    await expect(page.getByText("Today's Revenue")).toBeVisible();
    await expect(page.getByText("Low Stock Item")).toBeVisible();
    await expect(page.getByText("Rating")).toBeVisible();
    // The handler returns 12 pending orders / $1,240 today's revenue.
    await expect(page.getByText("12")).toBeVisible();
    await expect(page.getByText("$1,240.00")).toBeVisible();
  });

  test("renders the setup banner with progress when partner isn't 100%", async ({
    page,
  }) => {
    await expect(
      page.getByRole("heading", { name: "Complete your shop setup" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Complete Setup" }),
    ).toBeVisible();
  });

  test("renders the revenue trend chart with the range toggle", async ({
    page,
  }) => {
    await expect(
      page.getByRole("heading", { name: "Revenue Trend" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "7 Days" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "30 Days" }),
    ).toBeVisible();
    // The chart container itself — Recharts produces an svg with a stable
    // class.
    await expect(page.locator(".recharts-surface").first()).toBeVisible();
  });

  test("toggling the revenue range updates aria-pressed on the buttons", async ({
    page,
  }) => {
    const sevenDays = page.getByRole("button", { name: "7 Days" });
    const thirtyDays = page.getByRole("button", { name: "30 Days" });

    await expect(sevenDays).toHaveAttribute("aria-pressed", "true");
    await expect(thirtyDays).toHaveAttribute("aria-pressed", "false");

    await thirtyDays.click();
    await expect(thirtyDays).toHaveAttribute("aria-pressed", "true");
    await expect(sevenDays).toHaveAttribute("aria-pressed", "false");
  });

  test("renders the low stock alerts card with at least one row", async ({
    page,
  }) => {
    await expect(
      page.getByRole("heading", { name: "Low Stock Alerts" }),
    ).toBeVisible();
    // Default loaded fixture has 4 alerts; verify one and one Update button.
    await expect(page.getByText("Premium Cement")).toBeVisible();
    await expect(page.getByText("Only 2 left")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Update stock for Premium Cement" }),
    ).toBeVisible();
  });

  test("renders the recent orders table", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: "Recent Orders" }),
    ).toBeVisible();
    // Top 4 mockOrders have references like MAT-2026-0042 etc.
    await expect(page.getByText(/^MAT-2026-/).first()).toBeVisible();
    await expect(
      page.getByRole("button", { name: "View All" }),
    ).toBeVisible();
  });
});

test.describe("Dashboard — empty state via ?mock=empty", () => {
  test.beforeEach(async ({ page }) => {
    await loginWithPhone(page);
    await page.goto("/dashboard?mock=empty");
  });

  test("each section shows its empty placeholder", async ({ page }) => {
    // Banner stays (0% setup).
    await expect(
      page.getByRole("heading", { name: "Complete your shop setup" }),
    ).toBeVisible();
    // Revenue Trend / Low Stock / Recent Orders all show the empty card.
    await expect(page.getByText("No Revenue Trends!")).toBeVisible();
    await expect(page.getByText("No Alerts for now!")).toBeVisible();
    await expect(page.getByText("No Orders!")).toBeVisible();
    // View All is hidden when there are no orders.
    await expect(
      page.getByRole("button", { name: "View All" }),
    ).toHaveCount(0);
  });
});

test.describe("Dashboard — accessibility", () => {
  test("loaded state has no critical or serious axe violations", async ({
    page,
  }) => {
    await loginWithPhone(page);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const blocking = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    if (blocking.length > 0) {
      console.error(
        "A11y violations:\n",
        blocking
          .map((v) => `[${v.impact}] ${v.id}: ${v.description}`)
          .join("\n"),
      );
    }
    expect(blocking).toHaveLength(0);
  });
});
