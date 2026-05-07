import type { Page } from "@playwright/test";

/**
 * Canonical mock partner credentials. The MSW login handler doesn't validate
 * the credential string today (any non-empty value passes with an 8+ char
 * password), so this just needs to be plausible. Phase 1's H7 fix tightens
 * the handler to actually match — keep these aligned with `mockPartner`
 * in src/mocks/data/index.ts.
 */
export const TEST_CREDENTIALS = {
  /** Local digits only — the +231 prefix is rendered by the form, not typed. */
  phone: "770001234",
  email: "info@monroviahardware.lr",
  password: "TestPass123",
} as const;

/**
 * Navigate to /login, switch to the Phone tab, fill credentials, and submit.
 * Resolves once the redirect to /dashboard completes.
 */
export async function loginWithPhone(page: Page): Promise<void> {
  await page.goto("/login");
  await page.getByRole("button", { name: "Log in with Phone" }).click();
  await page.getByLabel("Phone number").fill(TEST_CREDENTIALS.phone);
  await page.getByLabel("Password").fill(TEST_CREDENTIALS.password);
  await page.getByRole("button", { name: "Log In" }).click();
  await page.waitForURL("/dashboard", { timeout: 10_000 });
}
