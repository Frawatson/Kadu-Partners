import { http, HttpResponse, delay } from "msw";
import { mockNonOnboardedPartner, mockPartner } from "@/mocks/data";

const MOCK_TOKEN = "mock-access-token-partners";
const MOCK_REFRESH = "mock-refresh-token-partners";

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

    return HttpResponse.json({
      data: {
        accessToken: MOCK_TOKEN,
        refreshToken: MOCK_REFRESH,
        partner: mockPartner,
      },
      meta: { requestId: "req_mock_login", serverTime: new Date().toISOString() },
    });
  }),

  // /auth/me — validate token on hydrate
  http.get("/api/v1/auth/partner/me", async () => {
    await delay(200);
    return HttpResponse.json({
      data: mockPartner,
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
    return HttpResponse.json({
      data: {
        accessToken: MOCK_TOKEN,
        refreshToken: MOCK_REFRESH,
        partner: mockNonOnboardedPartner,
      },
      meta: { requestId: "req_mock_invite", serverTime: new Date().toISOString() },
    });
  }),

  // Onboarding submit
  http.post("/api/v1/auth/partner/onboarding", async () => {
    await delay(800);
    return HttpResponse.json({
      data: { partner: mockPartner },
      meta: { requestId: "req_mock_onboard", serverTime: new Date().toISOString() },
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
