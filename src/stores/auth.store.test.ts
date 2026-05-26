import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api-client", () => ({
  apiClient: {
    get: vi.fn(),
  },
}));

import { apiClient } from "@/lib/api-client";
import { mockPartner } from "@/mocks/data";
import { useAuthStore } from "./auth.store";

const TOKEN_KEY = "kadu_partners_access_token";
const REFRESH_KEY = "kadu_partners_refresh_token";
const IDENTITY_KEY = "kadu_partners_identity";

const mockedGet = vi.mocked(apiClient.get);

function resetStore() {
  useAuthStore.setState({
    isAuthenticated: false,
    isHydrating: true,
    partner: null,
    accessToken: null,
    refreshToken: null,
  });
}

beforeEach(() => {
  resetStore();
  mockedGet.mockReset();
});

afterEach(() => {
  // localStorage.clear() runs from src/test/setup.ts beforeEach already,
  // but reset state explicitly here too.
  resetStore();
});

describe("auth.store hydrate", () => {
  it("marks hydration done and stays unauthenticated when no token", async () => {
    await useAuthStore.getState().hydrate();
    const state = useAuthStore.getState();

    expect(state.isHydrating).toBe(false);
    expect(state.isAuthenticated).toBe(false);
    expect(state.partner).toBeNull();
    expect(mockedGet).not.toHaveBeenCalled();
  });

  it("validates against /me and sets partner on success", async () => {
    localStorage.setItem(TOKEN_KEY, "good-token");
    localStorage.setItem(REFRESH_KEY, "good-refresh");
    mockedGet.mockResolvedValueOnce({ data: mockPartner } as never);

    await useAuthStore.getState().hydrate();
    const state = useAuthStore.getState();

    expect(mockedGet).toHaveBeenCalledWith("/auth/partner/me");
    expect(state.isHydrating).toBe(false);
    expect(state.isAuthenticated).toBe(true);
    expect(state.partner).toEqual(mockPartner);
    expect(state.accessToken).toBe("good-token");
    expect(state.refreshToken).toBe("good-refresh");
    // The persisted identity slot drops `locations` + `activeLocationId`
    // so it stays well inside the ~5 MB localStorage quota even once
    // photos (data URLs) are attached to each store.
    const stored = JSON.parse(localStorage.getItem(IDENTITY_KEY) ?? "{}");
    expect(stored).toMatchObject({
      id: mockPartner.id,
      email: mockPartner.email,
      businessName: mockPartner.businessName,
    });
    expect(stored).not.toHaveProperty("locations");
    expect(stored).not.toHaveProperty("activeLocationId");
  });

  it("clears local state when /me fails", async () => {
    localStorage.setItem(TOKEN_KEY, "bad-token");
    localStorage.setItem(REFRESH_KEY, "bad-refresh");
    localStorage.setItem(IDENTITY_KEY, "{}");
    mockedGet.mockRejectedValueOnce(new Error("401"));

    await useAuthStore.getState().hydrate();
    const state = useAuthStore.getState();

    expect(state.isHydrating).toBe(false);
    expect(state.isAuthenticated).toBe(false);
    expect(state.partner).toBeNull();
    expect(state.accessToken).toBeNull();
    expect(state.refreshToken).toBeNull();
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull();
    expect(localStorage.getItem(IDENTITY_KEY)).toBeNull();
  });
});

describe("auth.store setSession", () => {
  it("persists tokens + identity and flips authenticated state", () => {
    useAuthStore.getState().setSession(
      { accessToken: "at", refreshToken: "rt" },
      mockPartner,
    );
    const state = useAuthStore.getState();

    expect(state.isAuthenticated).toBe(true);
    expect(state.isHydrating).toBe(false);
    expect(state.accessToken).toBe("at");
    expect(state.refreshToken).toBe("rt");
    expect(state.partner).toEqual(mockPartner);
    expect(localStorage.getItem(TOKEN_KEY)).toBe("at");
    expect(localStorage.getItem(REFRESH_KEY)).toBe("rt");
    const stored = JSON.parse(localStorage.getItem(IDENTITY_KEY) ?? "{}");
    expect(stored).toMatchObject({
      id: mockPartner.id,
      email: mockPartner.email,
    });
    expect(stored).not.toHaveProperty("locations");
  });
});

describe("auth.store updatePartner", () => {
  it("merges fields and persists the new identity", () => {
    useAuthStore.getState().setSession(
      { accessToken: "at", refreshToken: "rt" },
      mockPartner,
    );

    useAuthStore.getState().updatePartner({ businessName: "Renamed Shop" });
    const state = useAuthStore.getState();

    expect(state.partner?.businessName).toBe("Renamed Shop");
    // Other fields preserved.
    expect(state.partner?.id).toBe(mockPartner.id);
    expect(localStorage.getItem(IDENTITY_KEY)).toContain("Renamed Shop");
  });

  it("is a no-op when no partner is loaded", () => {
    useAuthStore.getState().updatePartner({ businessName: "Nope" });
    expect(useAuthStore.getState().partner).toBeNull();
  });
});

describe("auth.store logout", () => {
  it("clears tokens, partner, and localStorage", () => {
    useAuthStore.getState().setSession(
      { accessToken: "at", refreshToken: "rt" },
      mockPartner,
    );
    useAuthStore.getState().logout();
    const state = useAuthStore.getState();

    expect(state.isAuthenticated).toBe(false);
    expect(state.partner).toBeNull();
    expect(state.accessToken).toBeNull();
    expect(state.refreshToken).toBeNull();
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull();
    expect(localStorage.getItem(IDENTITY_KEY)).toBeNull();
  });
});
