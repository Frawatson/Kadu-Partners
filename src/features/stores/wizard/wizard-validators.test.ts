import { describe, expect, it } from "vitest";
import {
  isStep1Valid,
  isStep2Valid,
  isStep3Valid,
} from "./wizard-validators";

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
