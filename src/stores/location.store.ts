/**
 * Location Store — tracks the active shop location.
 *
 * Partners with multiple locations can switch between them.
 * All data (orders, catalog, stats) is scoped to the active location.
 * Wallet/payouts are account-level and not location-scoped.
 */

import { create } from "zustand";
import type { ShopLocation } from "@/types/partner";

interface LocationState {
  activeLocationId: string | null;
  locations: ShopLocation[];

  setLocations: (locations: ShopLocation[], activeId?: string) => void;
  switchLocation: (locationId: string) => void;
  updateLocation: (locationId: string, updates: Partial<ShopLocation>) => void;
}

const ACTIVE_LOCATION_KEY = "kadu_partners_active_location";

export const useLocationStore = create<LocationState>((set) => ({
  activeLocationId: localStorage.getItem(ACTIVE_LOCATION_KEY),
  locations: [],

  setLocations: (locations, activeId) => {
    // If no explicit activeId, keep existing or default to first
    const stored = localStorage.getItem(ACTIVE_LOCATION_KEY);
    const resolved =
      activeId ??
      (stored && locations.find((l) => l.id === stored) ? stored : locations[0]?.id ?? null);

    if (resolved) {
      localStorage.setItem(ACTIVE_LOCATION_KEY, resolved);
    }

    set({ locations, activeLocationId: resolved });
  },

  switchLocation: (locationId) => {
    localStorage.setItem(ACTIVE_LOCATION_KEY, locationId);
    set({ activeLocationId: locationId });
  },

  updateLocation: (locationId, updates) => {
    set((state) => ({
      locations: state.locations.map((l) =>
        l.id === locationId ? { ...l, ...updates } : l,
      ),
    }));
  },
}));

/** Derived helper — get the currently active location object */
export function useActiveLocation(): ShopLocation | undefined {
  return useLocationStore((s) =>
    s.locations.find((l) => l.id === s.activeLocationId),
  );
}
