/**
 * API Client — Axios instance for Kadû Partners.
 *
 * - Attaches Bearer token from localStorage
 * - Unwraps { data } response envelope
 * - On 401: attempts refresh → retries → forces logout
 * - Normalises errors to AppError shape
 *
 * MSW intercepts all /api/* calls in development.
 * Swap the baseURL env var at integration time to point at real backend.
 */

import axios, {
  AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";
import type { ApiErrorResponse, ApiSuccessResponse, AppError } from "@/types/api";

const baseURL = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

const TOKEN_KEY = "kadu_partners_access_token";
const REFRESH_KEY = "kadu_partners_refresh_token";

export const apiClient = axios.create({
  baseURL,
  timeout: 15_000,
  headers: { "Content-Type": "application/json" },
});

// ─── Request: attach auth token ──────────────────────────────────────────────

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// ─── Response: unwrap envelope + handle 401 ──────────────────────────────────

apiClient.interceptors.response.use(
  (response) => {
    // Unwrap { data, meta } → return just data
    if (response.data && "data" in response.data) {
      response.data = (response.data as ApiSuccessResponse<unknown>).data;
    }
    return response;
  },
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem(REFRESH_KEY);

      if (refreshToken) {
        try {
          const res = await axios.post<
            ApiSuccessResponse<{ accessToken: string; refreshToken: string }>
          >(`${baseURL}/auth/partner/refresh`, { refreshToken });

          const { accessToken, refreshToken: newRefresh } = res.data.data;
          localStorage.setItem(TOKEN_KEY, accessToken);
          localStorage.setItem(REFRESH_KEY, newRefresh);

          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          }
          return apiClient(originalRequest);
        } catch {
          forceLogout();
        }
      } else {
        forceLogout();
      }
    }

    // Normalise error
    const apiError = error.response?.data?.error;
    const appError: AppError = {
      code: apiError?.code ?? "UNKNOWN_ERROR",
      message: apiError?.message ?? error.message ?? "An unexpected error occurred",
      retryable: apiError?.retryable ?? false,
      status: error.response?.status ?? 0,
    };

    return Promise.reject(appError);
  },
);

function forceLogout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem("kadu_partners_identity");
  window.location.href = "/login";
}
