/**
 * Wizard Step 3 — Locations / Address. Figma 1383:13832.
 *
 * Six fields: Address Line 1, Address Line 2, Direction (landmark notes),
 * Country, City, State (county). Country is a single-option dropdown for
 * now (Liberia-only target market); City and State are dropdowns matching
 * the design but with placeholder option lists pending designer guidance
 * on the canonical city/county taxonomy.
 *
 * NOTE(designer): Address Line 2 placeholder in the design reads
 * "Hardware & Building Materials" which looks like a copy/data bug.
 * Using a generic placeholder here.
 */

import { KaduPillInput } from "@/components/ui/kadu-pill-input";
import {
  KaduPillSelect,
  type KaduPillSelectOption,
} from "@/components/ui/kadu-pill-select";
import { useWizard } from "./wizard-context";

const COUNTRY_OPTIONS: readonly KaduPillSelectOption[] = [
  { value: "LR", label: "Liberia" },
];

// Major Liberian cities — placeholder list pending designer-confirmed
// canonical taxonomy.
const CITY_OPTIONS: readonly KaduPillSelectOption[] = [
  { value: "Monrovia", label: "Monrovia" },
  { value: "Buchanan", label: "Buchanan" },
  { value: "Gbarnga", label: "Gbarnga" },
  { value: "Kakata", label: "Kakata" },
  { value: "Voinjama", label: "Voinjama" },
];

// Liberia's 15 counties.
const STATE_OPTIONS: readonly KaduPillSelectOption[] = [
  { value: "Bomi", label: "Bomi" },
  { value: "Bong", label: "Bong" },
  { value: "Gbarpolu", label: "Gbarpolu" },
  { value: "Grand Bassa", label: "Grand Bassa" },
  { value: "Grand Cape Mount", label: "Grand Cape Mount" },
  { value: "Grand Gedeh", label: "Grand Gedeh" },
  { value: "Grand Kru", label: "Grand Kru" },
  { value: "Lofa", label: "Lofa" },
  { value: "Margibi", label: "Margibi" },
  { value: "Maryland", label: "Maryland" },
  { value: "Montserrado", label: "Montserrado" },
  { value: "Nimba", label: "Nimba" },
  { value: "River Cess", label: "River Cess" },
  { value: "River Gee", label: "River Gee" },
  { value: "Sinoe", label: "Sinoe" },
];

export function Step3LocationsPage() {
  const { data, update } = useWizard();

  return (
    <div className="flex flex-col gap-4">
      <KaduPillInput
        id="address-line-1"
        label="Address line 1"
        name="addressLine1"
        type="text"
        autoComplete="address-line1"
        placeholder="Address Line 1"
        value={data.addressLine1 ?? ""}
        onValueChange={(v) => update({ addressLine1: v })}
        required
      />
      <KaduPillInput
        id="address-line-2"
        label="Address line 2 (optional)"
        name="addressLine2"
        type="text"
        autoComplete="address-line2"
        placeholder="Address Line 2"
        value={data.addressLine2 ?? ""}
        onValueChange={(v) => update({ addressLine2: v })}
      />
      <KaduPillInput
        id="direction"
        label="Directions (landmark notes)"
        name="direction"
        type="text"
        placeholder="Direction"
        value={data.direction ?? ""}
        onValueChange={(v) => update({ direction: v })}
      />
      <KaduPillSelect
        id="country"
        label="Country"
        name="country"
        placeholder="Country"
        options={COUNTRY_OPTIONS}
        value={data.country ?? ""}
        onValueChange={(v) => update({ country: v })}
        required
      />
      <KaduPillSelect
        id="city"
        label="City"
        name="city"
        placeholder="City"
        options={CITY_OPTIONS}
        value={data.city ?? ""}
        onValueChange={(v) => update({ city: v })}
        required
      />
      <KaduPillSelect
        id="state"
        label="State / county"
        name="state"
        placeholder="State"
        options={STATE_OPTIONS}
        value={data.state ?? ""}
        onValueChange={(v) => update({ state: v })}
        required
      />
    </div>
  );
}
