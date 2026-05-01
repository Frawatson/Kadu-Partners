import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { TEST_CREDENTIALS } from "./helpers/auth";

test.describe("Login page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
  });

  // ── Rendering ─────────────────────────────────────────────────────────────

  test("renders tab switcher and form", async ({ page }) => {
    await expect(
      page.getByRole("button", { name: "Log in with Email" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Log in with Phone" }),
    ).toBeVisible();
    await expect(page.locator("#credential")).toBeVisible();
    await expect(page.locator("#password")).toBeVisible();
  });

  test("email tab is active by default", async ({ page }) => {
    await expect(page.locator("#credential")).toHaveAttribute(
      "placeholder",
      "Email address",
    );
  });

  test("switches to phone tab and updates placeholder", async ({ page }) => {
    await page.getByRole("button", { name: "Log in with Phone" }).click();
    await expect(page.locator("#credential")).toHaveAttribute(
      "placeholder",
      "Phone number",
    );
  });

  test("shows country code selector on phone tab", async ({ page }) => {
    await page.getByRole("button", { name: "Log in with Phone" }).click();
    // Country code button — accessible name is "LR +231" (flag alt + code text)
    await expect(page.getByRole("button", { name: /\+231/ })).toBeVisible();
  });

  // ── Submit guard ───────────────────────────────────────────────────────────

  test("submit button is disabled when fields are empty", async ({ page }) => {
    await expect(
      page.getByRole("button", { name: "Log In" }),
    ).toBeDisabled();
  });

  test("submit button enables when both fields are filled", async ({
    page,
  }) => {
    await page.locator("#credential").fill("test@example.com");
    await page.locator("#password").fill("TestPass123");
    await expect(page.getByRole("button", { name: "Log In" })).toBeEnabled();
  });

  // ── Login flow ─────────────────────────────────────────────────────────────

  test("logs in with phone and redirects to dashboard", async ({ page }) => {
    await page.getByRole("button", { name: "Log in with Phone" }).click();
    await page.locator("#credential").fill(TEST_CREDENTIALS.phone);
    await page.locator("#password").fill(TEST_CREDENTIALS.password);
    await page.getByRole("button", { name: "Log In" }).click();
    await expect(page).toHaveURL("/dashboard");
  });

  test("logs in with email and redirects to dashboard", async ({ page }) => {
    // Email tab is default — fill directly
    await page.locator("#credential").fill("partner@kadu.com");
    await page.locator("#password").fill(TEST_CREDENTIALS.password);
    await page.getByRole("button", { name: "Log In" }).click();
    await expect(page).toHaveURL("/dashboard");
  });

  // ── Password visibility toggle ─────────────────────────────────────────────

  test("password visibility toggle works", async ({ page }) => {
    await expect(page.locator("#password")).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(page.locator("#password")).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(page.locator("#password")).toHaveAttribute("type", "password");
  });

  // ── Accessibility ──────────────────────────────────────────────────────────

  test("has no critical or serious accessibility violations", async ({
    page,
  }) => {
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();

    const blocking = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );

    if (blocking.length > 0) {
      console.error(
        "A11y violations:\n",
        blocking.map((v) => `[${v.impact}] ${v.id}: ${v.description}`).join("\n"),
      );
    }

    expect(blocking).toHaveLength(0);
  });
});
