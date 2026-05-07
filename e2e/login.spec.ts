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
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
  });

  test("email tab is active by default", async ({ page }) => {
    await expect(
      page.getByRole("button", { name: "Log in with Email" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByLabel("Email")).toHaveAttribute(
      "placeholder",
      "Email address",
    );
  });

  test("switches to phone tab and shows the +231 prefix", async ({ page }) => {
    await page.getByRole("button", { name: "Log in with Phone" }).click();
    await expect(
      page.getByRole("button", { name: "Log in with Phone" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByLabel("Phone number")).toHaveAttribute(
      "placeholder",
      "Phone number",
    );
    await expect(page.getByText("+231")).toBeVisible();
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
    await page.getByLabel("Email").fill("test@example.com");
    await page.getByLabel("Password").fill("TestPass123");
    await expect(page.getByRole("button", { name: "Log In" })).toBeEnabled();
  });

  // ── Login flow ─────────────────────────────────────────────────────────────

  test("logs in with phone and redirects to dashboard", async ({ page }) => {
    await page.getByRole("button", { name: "Log in with Phone" }).click();
    await page.getByLabel("Phone number").fill(TEST_CREDENTIALS.phone);
    await page.getByLabel("Password").fill(TEST_CREDENTIALS.password);
    await page.getByRole("button", { name: "Log In" }).click();
    await expect(page).toHaveURL("/dashboard");
  });

  test("logs in with email and redirects to dashboard", async ({ page }) => {
    await page.getByLabel("Email").fill(TEST_CREDENTIALS.email);
    await page.getByLabel("Password").fill(TEST_CREDENTIALS.password);
    await page.getByRole("button", { name: "Log In" }).click();
    await expect(page).toHaveURL("/dashboard");
  });

  // ── Password visibility toggle ─────────────────────────────────────────────

  test("password visibility toggle works", async ({ page }) => {
    await expect(page.getByLabel("Password")).toHaveAttribute(
      "type",
      "password",
    );
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(page.getByLabel("Password")).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(page.getByLabel("Password")).toHaveAttribute(
      "type",
      "password",
    );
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
