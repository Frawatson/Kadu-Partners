/**
 * Location Store — tracks the active shop location.
 *
 * Partners with multiple locations can switch between them.
 * All data (orders, catalog, stats) is scoped to the active location.
 * Wallet/payouts are account-level and not location-scoped.
 *
 * Initial state is intentionally empty — App.tsx calls `hydrate()` on
 * mount to restore the persisted active id from localStorage. Pulling
 * from storage lazily (inside `hydrate`) keeps the module import side-
 * effect-free, which matters for tests that reset jsdom storage between
 * specs (closes audit H4).
 */

import { create } from "zustand";
import type { ShopLocation } from "@/types/partner";

interface LocationState {
  activeLocationId: string | null;
  locations: ShopLocation[];

  hydrate: () => void;
  setLocations: (locations: ShopLocation[], activeId?: string) => void;
  switchLocation: (locationId: string) => void;
  updateLocation: (locationId: string, updates: Partial<ShopLocation>) => void;
}

const ACTIVE_LOCATION_KEY = "kadu_partners_active_location";

function readActiveId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_LOCATION_KEY);
  } catch {
    return null;
  }
}

function writeActiveId(value: string | null): void {
  try {
    if (value === null) {
      localStorage.removeItem(ACTIVE_LOCATION_KEY);
    } else {
      localStorage.setItem(ACTIVE_LOCATION_KEY, value);
    }
  } catch {
    /* storage disabled — best effort */
  }
}

export const useLocationStore = create<LocationState>((set) => ({
  activeLocationId: null,
  locations: [],

  hydrate: () => {
    set({ activeLocationId: readActiveId() });
  },

  setLocations: (locations, activeId) => {
    // Resolve precedence: explicit activeId (when valid) → persisted id
    // (when valid) → first location → null. Empty strings are treated as
    // "no preference" — the non-onboarded partner fixture passes "".
    const stored = readActiveId();
    const explicitMatch =
      activeId && locations.find((l) => l.id === activeId) ? activeId : null;
    const storedMatch =
      stored && locations.find((l) => l.id === stored) ? stored : null;
    const resolved = explicitMatch ?? storedMatch ?? locations[0]?.id ?? null;

    writeActiveId(resolved);
    set({ locations, activeLocationId: resolved });
  },

  switchLocation: (locationId) => {
    writeActiveId(locationId);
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
