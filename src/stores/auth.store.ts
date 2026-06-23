/**
 * Auth Store — partner session state.
 *
 * Partners log in with email or phone + password (not OTP).
 * Tokens persist in localStorage for shared-device support.
 *
 * Hydrate validates against `/auth/partner/me` so a stale or forged token
 * never gives an "authenticated" UX. The bad-token path eventually triggers
 * the api-client's forceLogout (page reload to /login).
 */

import { create } from "zustand";
import type { PartnerProfile } from "@/types/partner";
import { apiClient } from "@/lib/api-client";
import { useLocationStore } from "@/stores/location.store";

interface AuthState {
  isAuthenticated: boolean;
  isHydrating: boolean;
  partner: PartnerProfile | null;
  accessToken: string | null;
  refreshToken: string | null;

  // Actions
  setSession: (
    tokens: { accessToken: string; refreshToken: string },
    partner: PartnerProfile,
  ) => void;
  updatePartner: (updates: Partial<PartnerProfile>) => void;
  logout: () => void;
  hydrate: () => Promise<void>;
}

const TOKEN_KEY = "kadu_partners_access_token";
const REFRESH_KEY = "kadu_partners_refresh_token";
const IDENTITY_KEY = "kadu_partners_identity";

/**
 * Trim the partner before persisting to localStorage.
 *
 * `locations` carries `photos` (now multi-MB base64 data URLs since the
 * smoke-test backend ditched the fake-URL upload path), which blows
 * past the ~5 MB localStorage quota after one or two uploads. The
 * location store owns location data anyway; the identity slot only
 * needs the account-level fields. `activeLocationId` is dropped for
 * the same reason — the location store's own persistence handles it.
 */
function toPersistedIdentity(
  partner: PartnerProfile,
): Omit<PartnerProfile, "locations" | "activeLocationId"> {
  return {
    id: partner.id,
    businessName: partner.businessName,
    businessPhone: partner.businessPhone,
    businessType: partner.businessType,
    email: partner.email,
    ownerName: partner.ownerName,
    role: partner.role,
    status: partner.status,
    shopEnabled: partner.shopEnabled,
    setupProgress: partner.setupProgress,
    createdAt: partner.createdAt,
  };
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  isHydrating: true,
  partner: null,
  accessToken: null,
  refreshToken: null,

  setSession: (tokens, partner) => {
    localStorage.setItem(TOKEN_KEY, tokens.accessToken);
    localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
    localStorage.setItem(IDENTITY_KEY, JSON.stringify(toPersistedIdentity(partner)));

    set({
      isAuthenticated: true,
      isHydrating: false,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      partner,
    });
  },

  updatePartner: (updates) => {
    set((state) => {
      if (!state.partner) return state;
      const updated = { ...state.partner, ...updates };
      localStorage.setItem(
        IDENTITY_KEY,
        JSON.stringify(toPersistedIdentity(updated)),
      );
      return { partner: updated };
    });
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(IDENTITY_KEY);

    set({
      isAuthenticated: false,
      isHydrating: false,
      partner: null,
      accessToken: null,
      refreshToken: null,
    });
  },

  /**
   * Validate the stored token against `/auth/partner/me` on app start.
   * - No token → unauthenticated, hydration done.
   * - Valid token → set partner + isAuthenticated.
   * - Invalid token → the api-client interceptor handles 401 (refresh or
   *   forceLogout); the catch here clears local state for any other failure.
   */
  hydrate: async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      set({ isHydrating: false });
      return;
    }

    const refreshToken = localStorage.getItem(REFRESH_KEY);

    try {
      const res = await apiClient.get<PartnerProfile>("/auth/partner/me");
      const partner = res.data;
      localStorage.setItem(IDENTITY_KEY, JSON.stringify(toPersistedIdentity(partner)));
      set({
        isAuthenticated: true,
        isHydrating: false,
        accessToken: token,
        refreshToken,
        partner,
      });
      // Push fresh server-side locations into the location-store so the
      // topbar dropdown is populated immediately after a page refresh.
      useLocationStore
        .getState()
        .setLocations(partner.locations, partner.activeLocationId);
    } catch {
      // 401 paths reload via forceLogout; any other error → clear and continue
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(REFRESH_KEY);
      localStorage.removeItem(IDENTITY_KEY);
      set({
        isAuthenticated: false,
        isHydrating: false,
        accessToken: null,
        refreshToken: null,
        partner: null,
      });
    }
  },
}));
