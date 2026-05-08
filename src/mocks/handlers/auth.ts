import { http, HttpResponse, delay } from "msw";
import { mockNonOnboardedPartner, mockPartner } from "@/mocks/data";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth-constants";
import type { PartnerProfile } from "@/types/partner";

const MOCK_TOKEN = "mock-access-token-partners";
const MOCK_REFRESH = "mock-refresh-token-partners";

/**
 * Tracks the partner the mock backend believes is "currently signed in"
 * across requests within a session. Login resets to mockPartner;
 * accept-invite resets to mockNonOnboardedPartner; onboarding submit
 * replaces with the merged onboarded partner. /me echoes whichever is
 * active. This lets e2e tests verify state-dependent flows (e.g. the
 * onboarding gate) across page reloads.
 */
let activePartner: PartnerProfile = mockPartner;

export const authHandlers = [
  // Login
  http.post("/api/v1/auth/partner/login", async ({ request }) => {
    await delay(400);
    const body = await request.json() as { credential: string; password: string };

    if (!body.credential || !body.password) {
      return HttpResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Email/phone and password are required", retryable: false } },
        { status: 400 },
      );
    }

    // Accept any non-empty password in dev
    if (body.password.length < 8) {
      return HttpResponse.json(
        { error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password", retryable: false } },
        { status: 401 },
      );
    }

    activePartner = mockPartner;
    return HttpResponse.json({
      data: {
        accessToken: MOCK_TOKEN,
        refreshToken: MOCK_REFRESH,
        partner: mockPartner,
      },
      meta: { requestId: "req_mock_login", serverTime: new Date().toISOString() },
    });
  }),

  // /auth/me — validate token on hydrate. Echoes whichever partner the
  // mock backend believes is currently signed in (see `activePartner`).
  http.get("/api/v1/auth/partner/me", async () => {
    await delay(200);
    return HttpResponse.json({
      data: activePartner,
      meta: { requestId: "req_mock_me", serverTime: new Date().toISOString() },
    });
  }),

  // Forgot password
  http.post("/api/v1/auth/partner/forgot-password", async () => {
    await delay(600);
    return HttpResponse.json({
      data: { sent: true },
      meta: { requestId: "req_mock_forgot", serverTime: new Date().toISOString() },
    });
  }),

  // Reset password (token from the email link)
  http.post("/api/v1/auth/partner/reset-password", async ({ request }) => {
    await delay(600);
    let body: { token?: string; currentPassword?: string; newPassword?: string };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return HttpResponse.json(
        { error: { code: "INVALID_BODY", message: "Body must be valid JSON", retryable: false } },
        { status: 400 },
      );
    }
    if (!body.token || body.token.trim().length === 0) {
      return HttpResponse.json(
        { error: { code: "INVALID_TOKEN", message: "Reset token is required", retryable: false } },
        { status: 400 },
      );
    }
    if (!body.newPassword || body.newPassword.length < 12) {
      return HttpResponse.json(
        { error: { code: "WEAK_PASSWORD", message: "New password must be at least 12 characters", retryable: false } },
        { status: 400 },
      );
    }
    return HttpResponse.json({
      data: { ok: true },
      meta: { requestId: "req_mock_reset", serverTime: new Date().toISOString() },
    });
  }),

  // Accept invite + set password — returns the partner so the client can
  // hydrate the session in one round-trip.
  http.post("/api/v1/auth/partner/invite/accept", async ({ request }) => {
    await delay(600);
    let body: { token?: string; password?: string };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return HttpResponse.json(
        { error: { code: "INVALID_BODY", message: "Body must be valid JSON", retryable: false } },
        { status: 400 },
      );
    }
    if (!body.token || body.token.trim().length === 0) {
      return HttpResponse.json(
        { error: { code: "INVALID_TOKEN", message: "Invite token is required", retryable: false } },
        { status: 400 },
      );
    }
    if (!body.password || body.password.length < 8) {
      return HttpResponse.json(
        { error: { code: "WEAK_PASSWORD", message: "Password must be at least 8 characters", retryable: false } },
        { status: 400 },
      );
    }
    activePartner = mockNonOnboardedPartner;
    return HttpResponse.json({
      data: {
        accessToken: MOCK_TOKEN,
        refreshToken: MOCK_REFRESH,
        partner: mockNonOnboardedPartner,
      },
      meta: { requestId: "req_mock_invite", serverTime: new Date().toISOString() },
    });
  }),

  // Onboarding submit — merges {firstName, lastName, phone, role} into the
  // non-onboarded mock partner and flips setupProgress.profileComplete.
  http.post("/api/v1/auth/partner/onboarding", async ({ request }) => {
    await delay(800);
    let body: {
      firstName?: string;
      lastName?: string;
      phone?: string;
      role?: string;
    };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return HttpResponse.json(
        { error: { code: "INVALID_BODY", message: "Body must be valid JSON", retryable: false } },
        { status: 400 },
      );
    }
    const firstName = body.firstName?.trim() ?? "";
    const lastName = body.lastName?.trim() ?? "";
    const phone = body.phone?.trim() ?? "";
    const role = body.role?.trim() ?? "";
    if (!firstName || !lastName || !phone || !role) {
      return HttpResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "All fields are required", retryable: false } },
        { status: 400 },
      );
    }
    if (role !== "OWNER" && role !== "MANAGER") {
      return HttpResponse.json(
        { error: { code: "INVALID_ROLE", message: "Role must be OWNER or MANAGER", retryable: false } },
        { status: 400 },
      );
    }
    const updated: PartnerProfile = {
      ...mockNonOnboardedPartner,
      ownerName: `${firstName} ${lastName}`,
      businessPhone: `+231${phone}`,
      role,
      setupProgress: {
        ...mockNonOnboardedPartner.setupProgress,
        profileComplete: true,
        percentComplete: 25,
      },
    };
    activePartner = updated;
    return HttpResponse.json({
      data: { partner: updated },
      meta: { requestId: "req_mock_onboard", serverTime: new Date().toISOString() },
    });
  }),

  // Change password from inside the app (Settings → General).
  // Until H7 (auth handler hardening) lands, we don't have a real
  // credential to compare against; we treat any current password
  // shorter than 8 chars as wrong and accept anything ≥ 8 as the
  // current password. The new password must clear MIN_PASSWORD_LENGTH.
  http.post("/api/v1/auth/partner/password-change", async ({ request }) => {
    await delay(450);
    let body: { currentPassword?: string; newPassword?: string };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return HttpResponse.json(
        { error: { code: "INVALID_BODY", message: "Body must be valid JSON", retryable: false } },
        { status: 400 },
      );
    }
    const current = body.currentPassword ?? "";
    const next = body.newPassword ?? "";
    if (current.length === 0 || next.length === 0) {
      return HttpResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Current and new password are required", retryable: false } },
        { status: 400 },
      );
    }
    if (current.length < MIN_PASSWORD_LENGTH) {
      return HttpResponse.json(
        { error: { code: "INVALID_CURRENT_PASSWORD", message: "Current password is incorrect", retryable: false } },
        { status: 401 },
      );
    }
    if (next.length < MIN_PASSWORD_LENGTH) {
      return HttpResponse.json(
        { error: { code: "WEAK_PASSWORD", message: `New password must be at least ${MIN_PASSWORD_LENGTH} characters`, retryable: false } },
        { status: 400 },
      );
    }
    if (next === current) {
      return HttpResponse.json(
        { error: { code: "SAME_PASSWORD", message: "New password must differ from the current one", retryable: false } },
        { status: 400 },
      );
    }
    return HttpResponse.json({
      data: { ok: true },
      meta: { requestId: "req_mock_password_change", serverTime: new Date().toISOString() },
    });
  }),

  // Token refresh
  http.post("/api/v1/auth/partner/refresh", async () => {
    await delay(200);
    return HttpResponse.json({
      data: { accessToken: MOCK_TOKEN, refreshToken: MOCK_REFRESH },
      meta: { requestId: "req_mock_refresh", serverTime: new Date().toISOString() },
    });
  }),
];
