import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const TEST_EMAIL = "owner@kadu.example";

test.describe("Forgot Password page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/forgot-password");
  });

  test("renders the entry form", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: "Forgot Password?" }),
    ).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Get Password Reset Link" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Back to log in" }),
    ).toBeVisible();
  });

  test("rejects an invalid email", async ({ page }) => {
    await page.getByLabel("Email").fill("not-an-email");
    await page
      .getByRole("button", { name: "Get Password Reset Link" })
      .click();
    await expect(page.getByRole("alert")).toContainText(
      "valid email address",
    );
  });

  test("submits and shows the check-your-email state", async ({ page }) => {
    await page.getByLabel("Email").fill(TEST_EMAIL);
    await page
      .getByRole("button", { name: "Get Password Reset Link" })
      .click();

    await expect(
      page.getByRole("heading", { name: "Check your email" }),
    ).toBeVisible();
    // Echoes the email address back so the user can verify they typed it right.
    await expect(page.getByText(TEST_EMAIL)).toBeVisible();
    await expect(page.getByRole("button", { name: "Resend" })).toBeVisible();
  });

  test("Resend keeps the user in the success state", async ({ page }) => {
    await page.getByLabel("Email").fill(TEST_EMAIL);
    await page
      .getByRole("button", { name: "Get Password Reset Link" })
      .click();
    await expect(
      page.getByRole("heading", { name: "Check your email" }),
    ).toBeVisible();

    const resend = page.getByRole("button", { name: "Resend" });
    await resend.click();
    // Button briefly enters its loading state, then comes back enabled.
    await expect(resend).toBeEnabled();
    // We're still on /forgot-password and still in the success state.
    await expect(page).toHaveURL("/forgot-password");
    await expect(
      page.getByRole("heading", { name: "Check your email" }),
    ).toBeVisible();
  });

  test("Back to log in returns to /login from the success state", async ({
    page,
  }) => {
    await page.getByLabel("Email").fill(TEST_EMAIL);
    await page
      .getByRole("button", { name: "Get Password Reset Link" })
      .click();
    await page.getByRole("link", { name: "Back to log in" }).click();
    await expect(page).toHaveURL("/login");
  });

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
        blocking
          .map((v) => `[${v.impact}] ${v.id}: ${v.description}`)
          .join("\n"),
      );
    }
    expect(blocking).toHaveLength(0);
  });
});
