/**
 * API Client — Axios instance for Kadû Partners.
 *
 * - Attaches Bearer token from localStorage
 * - Unwraps { data, meta } success envelope
 * - On 401: dedupes concurrent refreshes, retries the original, force-logs
 *   out on refresh failure
 * - Normalises errors to the AppError shape
 *
 * MSW intercepts all /api/* calls in development.
 */

import axios, {
  AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";
import type { ApiErrorResponse, ApiSuccessResponse, AppError } from "@/types/api";

const baseURL = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

const TOKEN_KEY = "kadu_partners_access_token";
const REFRESH_KEY = "kadu_partners_refresh_token";
const IDENTITY_KEY = "kadu_partners_identity";

export const apiClient = axios.create({
  baseURL,
  timeout: 15_000,
  headers: { "Content-Type": "application/json" },
});

// ─── Refresh-token deduplication ─────────────────────────────────────────────
// Multiple concurrent 401s must share a single in-flight refresh request,
// otherwise refresh-token rotation invalidates everyone but the last winner.

let refreshInFlight: Promise<string> | null = null;

/**
 * Request a new access token. Concurrent calls share a single in-flight
 * request and resolve with the same token.
 *
 * Exported for testing — production code reaches it via the response
 * interceptor below.
 */
export async function refreshAccessToken(): Promise<string> {
  if (refreshInFlight) return refreshInFlight;

  const refreshToken = localStorage.getItem(REFRESH_KEY);
  if (!refreshToken) {
    throw new Error("NO_REFRESH_TOKEN");
  }

  refreshInFlight = (async () => {
    try {
      const res = await axios.post<
        ApiSuccessResponse<{ accessToken: string; refreshToken: string }>
      >(`${baseURL}/auth/partner/refresh`, { refreshToken });
      const { accessToken, refreshToken: newRefresh } = res.data.data;
      localStorage.setItem(TOKEN_KEY, accessToken);
      localStorage.setItem(REFRESH_KEY, newRefresh);
      return accessToken;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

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
      try {
        const accessToken = await refreshAccessToken();
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        }
        return apiClient(originalRequest);
      } catch {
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
  localStorage.removeItem(IDENTITY_KEY);
  window.location.href = "/login";
}

// ─── Upload helper (L5) ──────────────────────────────────────────────────────
// File uploads need a longer timeout than the default 15s — slow Liberian
// connections can take 60s+ for a single image. Reuses `apiClient` so the
// auth + refresh + envelope-unwrap behaviour all carry over.

export const UPLOAD_TIMEOUT_MS = 90_000;

/**
 * POST a single file as multipart/form-data with a 90s timeout.
 *
 * Always returns the unwrapped success-envelope `data`. The Axios
 * interceptor unwraps `{ data, meta }` for us, so the call site just
 * gets the body it expects.
 */
export async function apiUpload<TResponse>(
  path: string,
  file: File,
  opts: { fieldName?: string; signal?: AbortSignal } = {},
): Promise<TResponse> {
  const form = new FormData();
  form.append(opts.fieldName ?? "file", file);

  const res = await apiClient.post<TResponse>(path, form, {
    timeout: UPLOAD_TIMEOUT_MS,
    headers: {
      // Let the browser set the multipart boundary automatically.
      "Content-Type": "multipart/form-data",
    },
    signal: opts.signal,
  });
  return res.data;
}
