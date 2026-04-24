/**
 * Auth Store — partner session state.
 *
 * Partners log in with email or phone + password (not OTP).
 * Token is persisted to localStorage for shared-device support.
 */

import { create } from "zustand";
import type { PartnerProfile } from "@/types/partner";

interface AuthState {
  isAuthenticated: boolean;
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
  hydrate: () => void;
}

const TOKEN_KEY = "kadu_partners_access_token";
const REFRESH_KEY = "kadu_partners_refresh_token";
const IDENTITY_KEY = "kadu_partners_identity";

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  partner: null,
  accessToken: null,
  refreshToken: null,

  setSession: (tokens, partner) => {
    localStorage.setItem(TOKEN_KEY, tokens.accessToken);
    localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
    localStorage.setItem(IDENTITY_KEY, JSON.stringify(partner));

    set({
      isAuthenticated: true,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      partner,
    });
  },

  updatePartner: (updates) => {
    set((state) => {
      if (!state.partner) return state;
      const updated = { ...state.partner, ...updates };
      localStorage.setItem(IDENTITY_KEY, JSON.stringify(updated));
      return { partner: updated };
    });
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(IDENTITY_KEY);

    set({
      isAuthenticated: false,
      partner: null,
      accessToken: null,
      refreshToken: null,
    });
  },

  /**
   * Rehydrate from localStorage on app init.
   * Sets authenticated optimistically — the api-client will
   * force logout on 401 if the token is actually expired.
   */
  hydrate: () => {
    const token = localStorage.getItem(TOKEN_KEY);
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    const raw = localStorage.getItem(IDENTITY_KEY);

    if (token && raw) {
      try {
        const partner = JSON.parse(raw) as PartnerProfile;
        set({ isAuthenticated: true, accessToken: token, refreshToken, partner });
      } catch {
        // Corrupt storage — clear it
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(REFRESH_KEY);
        localStorage.removeItem(IDENTITY_KEY);
      }
    }
  },
}));
