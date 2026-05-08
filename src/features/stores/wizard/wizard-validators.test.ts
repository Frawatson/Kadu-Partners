import { describe, expect, it } from "vitest";
import { buildDefaultHours, type WizardHours } from "./wizard-context";
import {
  isStep1Valid,
  isStep2Valid,
  isStep3Valid,
  isStep4Valid,
  isStep5Valid,
} from "./wizard-validators";

function allClosed(): WizardHours {
  return {
    SUN: { open: false },
    MON: { open: false },
    TUE: { open: false },
    WED: { open: false },
    THU: { open: false },
    FRI: { open: false },
    SAT: { open: false },
  };
}

describe("isStep1Valid", () => {
  it("returns true with all required fields filled", () => {
    expect(
      isStep1Valid({
        storeName: "Acme Hardware",
        category: "HARDWARE_STORE",
        storeEmail: "owner@acme.lr",
        storePhone: "770001234",
      }),
    ).toBe(true);
  });

  it("rejects empty store name", () => {
    expect(
      isStep1Valid({
        storeName: "  ",
        category: "HARDWARE_STORE",
        storeEmail: "owner@acme.lr",
        storePhone: "770001234",
      }),
    ).toBe(false);
  });

  it("rejects bad email", () => {
    expect(
      isStep1Valid({
        storeName: "Acme",
        category: "HARDWARE_STORE",
        storeEmail: "not-an-email",
        storePhone: "770001234",
      }),
    ).toBe(false);
  });

  it("rejects phone with fewer than 7 digits", () => {
    expect(
      isStep1Valid({
        storeName: "Acme",
        category: "HARDWARE_STORE",
        storeEmail: "owner@acme.lr",
        storePhone: "12345",
      }),
    ).toBe(false);
  });

  it("counts digits only when checking phone length", () => {
    // Spaces and hyphens shouldn't disqualify a real-looking number.
    expect(
      isStep1Valid({
        storeName: "Acme",
        category: "HARDWARE_STORE",
        storeEmail: "owner@acme.lr",
        storePhone: "77 000 1234",
      }),
    ).toBe(true);
  });

  it("does not require description (it's optional)", () => {
    expect(
      isStep1Valid({
        storeName: "Acme",
        category: "HARDWARE_STORE",
        storeEmail: "owner@acme.lr",
        storePhone: "770001234",
        // no description
      }),
    ).toBe(true);
  });
});

describe("isStep2Valid", () => {
  it("requires contact person, email, and phone", () => {
    expect(
      isStep2Valid({
        contactPerson: "John Doe",
        contactEmail: "john@acme.lr",
        contactPhone: "770001234",
      }),
    ).toBe(true);
  });

  it("rejects missing contact person", () => {
    expect(
      isStep2Valid({
        contactEmail: "john@acme.lr",
        contactPhone: "770001234",
      }),
    ).toBe(false);
  });

  it("rejects bad contact email", () => {
    expect(
      isStep2Valid({
        contactPerson: "John",
        contactEmail: "@invalid",
        contactPhone: "770001234",
      }),
    ).toBe(false);
  });
});

describe("isStep3Valid", () => {
  it("requires address line 1, country, city, state", () => {
    expect(
      isStep3Valid({
        addressLine1: "14 Broad Street",
        country: "LR",
        city: "Monrovia",
        state: "Montserrado",
      }),
    ).toBe(true);
  });

  it("address line 2 + direction are optional", () => {
    expect(
      isStep3Valid({
        addressLine1: "14 Broad Street",
        country: "LR",
        city: "Monrovia",
        state: "Montserrado",
        // no addressLine2, no direction
      }),
    ).toBe(true);
  });

  it("rejects missing address line 1", () => {
    expect(
      isStep3Valid({
        country: "LR",
        city: "Monrovia",
        state: "Montserrado",
      }),
    ).toBe(false);
  });

  it("rejects empty country", () => {
    expect(
      isStep3Valid({
        addressLine1: "14 Broad Street",
        country: "",
        city: "Monrovia",
        state: "Montserrado",
      }),
    ).toBe(false);
  });
});

describe("isStep4Valid", () => {
  it("accepts the seeded weekday-open defaults", () => {
    expect(isStep4Valid({ hours: buildDefaultHours() })).toBe(true);
  });

  it("rejects when hours field is missing", () => {
    expect(isStep4Valid({})).toBe(false);
  });

  it("rejects when every day is closed", () => {
    expect(isStep4Valid({ hours: allClosed() })).toBe(false);
  });

  it("rejects when an open day is missing openTime", () => {
    const hours = allClosed();
    hours.MON = { open: true, closeTime: "17:00" };
    expect(isStep4Valid({ hours })).toBe(false);
  });

  it("rejects when close time is before open time", () => {
    const hours = allClosed();
    hours.MON = { open: true, openTime: "17:00", closeTime: "09:00" };
    expect(isStep4Valid({ hours })).toBe(false);
  });

  it("rejects when close time equals open time", () => {
    const hours = allClosed();
    hours.MON = { open: true, openTime: "09:00", closeTime: "09:00" };
    expect(isStep4Valid({ hours })).toBe(false);
  });

  it("accepts a single day open with valid times", () => {
    const hours = allClosed();
    hours.WED = { open: true, openTime: "10:30", closeTime: "20:00" };
    expect(isStep4Valid({ hours })).toBe(true);
  });

  it("rejects when a closed day has invalid times but no open days", () => {
    // Closed-day times are ignored; only the all-closed rule fails.
    const hours = allClosed();
    hours.SUN = { open: false, openTime: "09:00", closeTime: "08:00" };
    expect(isStep4Valid({ hours })).toBe(false);
  });
});

describe("isStep5Valid", () => {
  it("rejects an empty/missing photos array", () => {
    expect(isStep5Valid({})).toBe(false);
    expect(isStep5Valid({ photos: [] })).toBe(false);
  });

  it("accepts at least one photo URL", () => {
    expect(isStep5Valid({ photos: ["/uploads/storefront-1.jpg"] })).toBe(true);
  });

  it("accepts multiple photo URLs", () => {
    expect(
      isStep5Valid({
        photos: ["/uploads/a.jpg", "/uploads/b.jpg", "/uploads/c.jpg"],
      }),
    ).toBe(true);
  });
});
