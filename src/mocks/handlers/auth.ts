import { http, HttpResponse, delay } from "msw";
import { mockPartner } from "@/mocks/data";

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

  // Accept invite + set password
  http.post("/api/v1/auth/partner/invite/accept", async () => {
    await delay(600);
    return HttpResponse.json({
      data: { accessToken: MOCK_TOKEN, refreshToken: MOCK_REFRESH },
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
