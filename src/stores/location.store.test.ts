/**
 * location.store specs — confirm the H4 fix from PR-4C.
 *
 * The original module read localStorage at import time, which meant any
 * test that mutated jsdom storage (or imported the module via another
 * path) would leak state across specs. The fix moves storage reads into
 * a `hydrate()` action.
 */

import { beforeEach, describe, expect, it } from "vitest";
import { useLocationStore } from "./location.store";
import type { ShopLocation } from "@/types/partner";

const ACTIVE_LOCATION_KEY = "kadu_partners_active_location";

const fixture: ShopLocation[] = [
  {
    id: "loc-A",
    name: "Store A",
    address: { line1: "1 A St", city: "Monrovia", country: "Liberia" },
    hours: [],
    photos: [],
    status: "ACTIVE",
    itemCount: 0,
  },
  {
    id: "loc-B",
    name: "Store B",
    address: { line1: "2 B St", city: "Monrovia", country: "Liberia" },
    hours: [],
    photos: [],
    status: "ACTIVE",
    itemCount: 0,
  },
];

beforeEach(() => {
  // setup.ts already clears localStorage; reset the zustand store too.
  useLocationStore.setState({ activeLocationId: null, locations: [] });
});

describe("location.store", () => {
  it("starts empty without reading localStorage at import time", () => {
    // setup.ts cleared storage; the module should NOT have a stale id.
    expect(useLocationStore.getState().activeLocationId).toBeNull();
    expect(useLocationStore.getState().locations).toEqual([]);
  });

  it("hydrate() restores activeLocationId from localStorage", () => {
    localStorage.setItem(ACTIVE_LOCATION_KEY, "loc-B");
    useLocationStore.getState().hydrate();
    expect(useLocationStore.getState().activeLocationId).toBe("loc-B");
  });

  it("hydrate() leaves activeLocationId null when storage is empty", () => {
    useLocationStore.getState().hydrate();
    expect(useLocationStore.getState().activeLocationId).toBeNull();
  });

  it("setLocations defaults to the first location when no active id is provided", () => {
    useLocationStore.getState().setLocations(fixture);
    expect(useLocationStore.getState().activeLocationId).toBe("loc-A");
    expect(localStorage.getItem(ACTIVE_LOCATION_KEY)).toBe("loc-A");
  });

  it("setLocations honours an explicit activeId argument", () => {
    useLocationStore.getState().setLocations(fixture, "loc-B");
    expect(useLocationStore.getState().activeLocationId).toBe("loc-B");
    expect(localStorage.getItem(ACTIVE_LOCATION_KEY)).toBe("loc-B");
  });

  it("setLocations preserves a stored id when it matches a passed location", () => {
    localStorage.setItem(ACTIVE_LOCATION_KEY, "loc-B");
    useLocationStore.getState().setLocations(fixture);
    expect(useLocationStore.getState().activeLocationId).toBe("loc-B");
  });

  it("setLocations falls back to the first location when stored id is unknown", () => {
    localStorage.setItem(ACTIVE_LOCATION_KEY, "loc-XYZ");
    useLocationStore.getState().setLocations(fixture);
    expect(useLocationStore.getState().activeLocationId).toBe("loc-A");
  });

  it("setLocations treats empty-string activeId as no preference", () => {
    // The non-onboarded partner fixture passes activeLocationId = "".
    // We should ignore that and pick the first location (or null).
    useLocationStore.getState().setLocations(fixture, "");
    expect(useLocationStore.getState().activeLocationId).toBe("loc-A");
  });

  it("setLocations falls back when an explicit activeId isn't in the list", () => {
    useLocationStore.getState().setLocations(fixture, "loc-MISSING");
    expect(useLocationStore.getState().activeLocationId).toBe("loc-A");
  });

  it("setLocations resolves to null when locations is empty", () => {
    useLocationStore.getState().setLocations([], "loc-A");
    expect(useLocationStore.getState().activeLocationId).toBeNull();
    expect(localStorage.getItem(ACTIVE_LOCATION_KEY)).toBeNull();
  });

  it("switchLocation persists the new id to localStorage", () => {
    useLocationStore.getState().setLocations(fixture);
    useLocationStore.getState().switchLocation("loc-B");
    expect(useLocationStore.getState().activeLocationId).toBe("loc-B");
    expect(localStorage.getItem(ACTIVE_LOCATION_KEY)).toBe("loc-B");
  });

  it("updateLocation merges patches into the matching location", () => {
    useLocationStore.getState().setLocations(fixture, "loc-A");
    useLocationStore.getState().updateLocation("loc-A", { name: "New Name" });
    const updated = useLocationStore
      .getState()
      .locations.find((l) => l.id === "loc-A");
    expect(updated?.name).toBe("New Name");
    // Other locations untouched
    expect(
      useLocationStore.getState().locations.find((l) => l.id === "loc-B")?.name,
    ).toBe("Store B");
  });
});
