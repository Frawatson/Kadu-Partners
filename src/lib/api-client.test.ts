/**
 * Refresh-token deduplication tests.
 *
 * The api-client's full interceptor chain is hard to test in isolation
 * without an HTTP-level mocker. Instead we test `refreshAccessToken`
 * directly — its behaviour (singleton in-flight promise, persists the
 * new tokens to localStorage) is what audit C3 cared about.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import axios from "axios";
import { apiClient, apiUpload, refreshAccessToken, UPLOAD_TIMEOUT_MS } from "./api-client";

const TOKEN_KEY = "kadu_partners_access_token";
const REFRESH_KEY = "kadu_partners_refresh_token";

const SUCCESSFUL_REFRESH_BODY = {
  data: {
    data: { accessToken: "new-access", refreshToken: "new-refresh" },
    meta: { requestId: "test", serverTime: "2026-05-07T12:00:00Z" },
  },
};

beforeEach(() => {
  // setup.ts beforeEach also runs localStorage.clear() but be explicit.
  localStorage.setItem(REFRESH_KEY, "current-refresh");
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("refreshAccessToken", () => {
  it("posts the current refresh token to /auth/partner/refresh", async () => {
    const post = vi.spyOn(axios, "post").mockResolvedValueOnce(
      SUCCESSFUL_REFRESH_BODY,
    );

    const result = await refreshAccessToken();

    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(
      expect.stringContaining("/auth/partner/refresh"),
      { refreshToken: "current-refresh" },
    );
    expect(result).toBe("new-access");
    expect(localStorage.getItem(TOKEN_KEY)).toBe("new-access");
    expect(localStorage.getItem(REFRESH_KEY)).toBe("new-refresh");
  });

  it("dedupes concurrent calls into a single network request (audit C3)", async () => {
    let resolveRefresh!: (value: typeof SUCCESSFUL_REFRESH_BODY) => void;
    const refreshPromise = new Promise<typeof SUCCESSFUL_REFRESH_BODY>(
      (resolve) => {
        resolveRefresh = resolve;
      },
    );
    const post = vi
      .spyOn(axios, "post")
      .mockReturnValueOnce(refreshPromise as never);

    const calls = Promise.all([
      refreshAccessToken(),
      refreshAccessToken(),
      refreshAccessToken(),
      refreshAccessToken(),
      refreshAccessToken(),
    ]);

    // Singleton: only one underlying axios.post even with 5 concurrent callers.
    expect(post).toHaveBeenCalledTimes(1);

    resolveRefresh(SUCCESSFUL_REFRESH_BODY);
    const tokens = await calls;

    expect(tokens).toEqual([
      "new-access",
      "new-access",
      "new-access",
      "new-access",
      "new-access",
    ]);
    expect(post).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(TOKEN_KEY)).toBe("new-access");
    expect(localStorage.getItem(REFRESH_KEY)).toBe("new-refresh");
  });

  it("clears the in-flight singleton after a failed refresh so the next attempt is fresh", async () => {
    const post = vi
      .spyOn(axios, "post")
      .mockRejectedValueOnce(new Error("first refresh failed"))
      .mockResolvedValueOnce(SUCCESSFUL_REFRESH_BODY);

    await expect(refreshAccessToken()).rejects.toThrow("first refresh failed");
    // Subsequent call should make a NEW request, not reuse the rejected promise.
    const result = await refreshAccessToken();

    expect(result).toBe("new-access");
    expect(post).toHaveBeenCalledTimes(2);
  });

  it("rejects without a network call when no refresh token is in localStorage", async () => {
    localStorage.removeItem(REFRESH_KEY);
    const post = vi.spyOn(axios, "post");

    await expect(refreshAccessToken()).rejects.toThrow("NO_REFRESH_TOKEN");
    expect(post).not.toHaveBeenCalled();
  });
});

describe("apiUpload (L5)", () => {
  it("posts multipart form data with the 90s upload timeout", async () => {
    const post = vi
      .spyOn(apiClient, "post")
      .mockResolvedValueOnce({ data: { url: "/uploads/x.jpg" } } as never);

    const file = new File(["hello"], "x.jpg", { type: "image/jpeg" });
    const result = await apiUpload<{ url: string }>("/uploads/store-photo", file);

    expect(result).toEqual({ url: "/uploads/x.jpg" });
    expect(post).toHaveBeenCalledTimes(1);
    const [path, body, config] = post.mock.calls[0];
    expect(path).toBe("/uploads/store-photo");
    expect(body).toBeInstanceOf(FormData);
    expect((body as FormData).get("file")).toBe(file);
    expect(config?.timeout).toBe(UPLOAD_TIMEOUT_MS);
    expect(UPLOAD_TIMEOUT_MS).toBeGreaterThan(60_000);
  });

  it("propagates the AbortSignal so callers can cancel an in-flight upload", async () => {
    const post = vi
      .spyOn(apiClient, "post")
      .mockResolvedValueOnce({ data: { url: "" } } as never);

    const controller = new AbortController();
    const file = new File(["hi"], "y.jpg", { type: "image/jpeg" });
    await apiUpload("/uploads/store-photo", file, { signal: controller.signal });

    expect(post.mock.calls[0][2]?.signal).toBe(controller.signal);
  });

  it("uses a custom field name when provided", async () => {
    const post = vi
      .spyOn(apiClient, "post")
      .mockResolvedValueOnce({ data: { url: "" } } as never);

    const file = new File(["hi"], "z.jpg", { type: "image/jpeg" });
    await apiUpload("/uploads/store-photo", file, { fieldName: "photo" });

    const body = post.mock.calls[0][1] as FormData;
    expect(body.get("photo")).toBe(file);
    expect(body.get("file")).toBeNull();
  });
});
