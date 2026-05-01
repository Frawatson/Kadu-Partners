import type { Page } from "@playwright/test";

export const TEST_CREDENTIALS = {
  phone: "5550005555",
  password: "TestPass123",
} as const;

/**
 * Navigate to /login, switch to the Phone tab, fill credentials, and submit.
 * Waits for the redirect to /dashboard before resolving.
 * MSW intercepts the POST /api/v1/auth/partner/login call.
 */
export async function loginWithPhone(page: Page): Promise<void> {
  await page.goto("/login");
  await page.getByRole("button", { name: "Log in with Phone" }).click();
  await page.locator("#credential").fill(TEST_CREDENTIALS.phone);
  await page.locator("#password").fill(TEST_CREDENTIALS.password);
  await page.getByRole("button", { name: "Log In" }).click();
  await page.waitForURL("/dashboard", { timeout: 10_000 });
}
