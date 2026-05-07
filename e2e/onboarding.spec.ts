import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const TOKEN = "test-token-1";
const VALID_PASSWORD = "TestPass123";
const FIRST_NAME = "Miatta";
const LAST_NAME = "Konneh";
const PHONE = "770001234";

test.describe("Invite landing", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/invite/${TOKEN}`);
  });

  test("renders the welcome screen", async ({ page }) => {
    await expect(
      page.getByRole("heading", {
        name: /You've been invited to join Kad. Partners/,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Join Kadu Partners" }),
    ).toBeEnabled();
  });

  test("CTA forwards to /create-password with the token preserved", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Join Kadu Partners" }).click();
    await expect(page).toHaveURL(`/invite/${TOKEN}/create-password`);
    await expect(
      page.getByRole("heading", { name: /Welcome to Kadu Partner/ }),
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

test.describe("Create Account password", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/invite/${TOKEN}/create-password`);
  });

  test("renders both password fields and a disabled Continue", async ({
    page,
  }) => {
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(page.getByLabel("Confirm password")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Continue" }),
    ).toBeDisabled();
  });

  test("Continue stays disabled when passwords don't match", async ({
    page,
  }) => {
    await page.getByLabel("Password").fill(VALID_PASSWORD);
    await page.getByLabel("Confirm password").fill("differentPass!");
    await expect(
      page.getByRole("button", { name: "Continue" }),
    ).toBeDisabled();
    await expect(page.getByRole("alert")).toContainText("don't match");
  });

  test("Continue stays disabled when password is too short", async ({
    page,
  }) => {
    await page.getByLabel("Password").fill("short");
    await page.getByLabel("Confirm password").fill("short");
    await expect(
      page.getByRole("button", { name: "Continue" }),
    ).toBeDisabled();
    await expect(page.getByRole("alert")).toContainText(
      "at least 8 characters",
    );
  });

  test("submits and lands on /onboarding/profile", async ({ page }) => {
    await page.getByLabel("Password").fill(VALID_PASSWORD);
    await page.getByLabel("Confirm password").fill(VALID_PASSWORD);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL("/onboarding/profile");
    await expect(
      page.getByRole("heading", { name: "Tell us about yourself" }),
    ).toBeVisible();
  });
});

test.describe("Onboarding profile + gate", () => {
  // Each test goes through invite → create-password to authenticate as
  // a non-onboarded partner. Stateless mocks reset between tests via the
  // global beforeEach in playwright; we just re-run the flow.
  async function authenticateNonOnboarded(page: import("@playwright/test").Page) {
    await page.goto(`/invite/${TOKEN}/create-password`);
    await page.getByLabel("Password").fill(VALID_PASSWORD);
    await page.getByLabel("Confirm password").fill(VALID_PASSWORD);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL("/onboarding/profile");
  }

  test("renders all four fields", async ({ page }) => {
    await authenticateNonOnboarded(page);
    await expect(page.getByLabel("First Name")).toBeVisible();
    await expect(page.getByLabel("Last Name")).toBeVisible();
    await expect(page.getByLabel("Phone number")).toBeVisible();
    await expect(page.getByLabel("Role")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Continue" }),
    ).toBeDisabled();
  });

  test("non-onboarded user navigating to /dashboard bounces to /onboarding/profile", async ({
    page,
  }) => {
    await authenticateNonOnboarded(page);
    await page.goto("/dashboard");
    await expect(page).toHaveURL("/onboarding/profile");
  });

  test("filling all fields enables Continue and submission lands on /dashboard", async ({
    page,
  }) => {
    await authenticateNonOnboarded(page);

    await page.getByLabel("First Name").fill(FIRST_NAME);
    await page.getByLabel("Last Name").fill(LAST_NAME);
    await page.getByLabel("Phone number").fill(PHONE);
    await page.getByLabel("Role").selectOption("OWNER");

    const submit = page.getByRole("button", { name: "Continue" });
    await expect(submit).toBeEnabled();
    await submit.click();
    await expect(page).toHaveURL("/dashboard");
  });

  test("has no critical or serious accessibility violations", async ({
    page,
  }) => {
    await authenticateNonOnboarded(page);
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
