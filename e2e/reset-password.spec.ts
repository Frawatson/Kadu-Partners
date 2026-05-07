import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const STRONG_PASSWORD = "StrongPass!23x";

test.describe("Reset Password page", () => {
  test("shows the invalid-link state when no token is present", async ({
    page,
  }) => {
    await page.goto("/reset-password");
    await expect(
      page.getByRole("heading", { name: "Invalid reset link" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Request a new link" }),
    ).toHaveAttribute("href", "/forgot-password");
  });

  test.describe("with a token", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/reset-password?token=mock-token-abc");
    });

    test("renders the form with three password inputs and the strength meter", async ({
      page,
    }) => {
      await expect(page.getByLabel("Current password")).toBeVisible();
      await expect(page.getByLabel("New password")).toBeVisible();
      await expect(page.getByLabel("Confirm password")).toBeVisible();
      // Strength meter starts in the "Too weak" state.
      await expect(page.getByText("Too weak password")).toBeVisible();
    });

    test("Continue is disabled until all rules pass and passwords match", async ({
      page,
    }) => {
      const submit = page.getByRole("button", { name: "Continue" });
      await expect(submit).toBeDisabled();

      // Weak new-password: doesn't meet rules.
      await page.getByLabel("Current password").fill("oldpass");
      await page.getByLabel("New password").fill("weak");
      await page.getByLabel("Confirm password").fill("weak");
      await expect(submit).toBeDisabled();

      // Strong new-password but confirm doesn't match.
      await page.getByLabel("New password").fill(STRONG_PASSWORD);
      await page.getByLabel("Confirm password").fill("StrongPass!23X-different");
      await expect(submit).toBeDisabled();
      await expect(page.getByRole("alert")).toContainText("don't match");

      // Match — submit enables.
      await page.getByLabel("Confirm password").fill(STRONG_PASSWORD);
      await expect(submit).toBeEnabled();
    });

    test("strength meter advances label as rules pass", async ({ page }) => {
      const newPwd = page.getByLabel("New password");

      await newPwd.fill("a");
      await expect(page.getByText("Weak password")).toBeVisible();

      await newPwd.fill("Password1234");
      await expect(page.getByText("Good password")).toBeVisible();

      await newPwd.fill(STRONG_PASSWORD);
      await expect(page.getByText("Strong password")).toBeVisible();
    });

    test("submits and lands on /login with the success banner", async ({
      page,
    }) => {
      await page.getByLabel("Current password").fill("oldpass");
      await page.getByLabel("New password").fill(STRONG_PASSWORD);
      await page.getByLabel("Confirm password").fill(STRONG_PASSWORD);
      await page.getByRole("button", { name: "Continue" }).click();

      await expect(page).toHaveURL("/login");
      await expect(
        page.getByText("Password updated. Sign in with your new password."),
      ).toBeVisible();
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
});
