/**
 * Business Location — six-field address grid with in-place edit. Mirror
 * the wizard's Step 3 (locations) field set: line1, line2, direction,
 * city, state (county), country.
 */

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Clock,
  Compass,
  Flag,
  Map,
  MapPin,
  Building2,
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { KaduPillInput } from "@/components/ui/kadu-pill-input";
import {
  KaduPillSelect,
  type KaduPillSelectOption,
} from "@/components/ui/kadu-pill-select";
import { useLocationStore } from "@/stores/location.store";
import type { Address, ShopLocation } from "@/types/partner";
import type { AppError } from "@/types/api";
import { FieldRow, SectionCard } from "./section-card";

const COUNTRY_OPTIONS: readonly KaduPillSelectOption[] = [
  { value: "Liberia", label: "Liberia" },
];

const COUNTY_OPTIONS: readonly KaduPillSelectOption[] = [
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

interface BusinessLocationCardProps {
  store: ShopLocation;
}

interface FormValues {
  line1: string;
  line2: string;
  direction: string;
  city: string;
  county: string;
  country: string;
}

function toFormValues(store: ShopLocation): FormValues {
  return {
    line1: store.address.line1 ?? "",
    line2: store.address.line2 ?? "",
    direction: store.address.direction ?? "",
    city: store.address.city ?? "",
    county: store.address.county ?? "",
    country: store.address.country ?? "Liberia",
  };
}

export function BusinessLocationCard({ store }: BusinessLocationCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<FormValues>(() => toFormValues(store));
  const queryClient = useQueryClient();
  const updateLocation = useLocationStore((s) => s.updateLocation);

  const mutation = useMutation({
    mutationFn: async (patch: FormValues) => {
      const address: Address = {
        line1: patch.line1,
        line2: patch.line2 || undefined,
        direction: patch.direction || undefined,
        city: patch.city,
        county: patch.county || undefined,
        country: patch.country,
        // Preserve any geocoded lat/lng we already have.
        lat: store.address.lat,
        lng: store.address.lng,
      };
      const res = await apiClient.patch<ShopLocation>(`/stores/${store.id}`, {
        address,
      });
      return res.data;
    },
    onSuccess: (updated) => {
      updateLocation(store.id, updated);
      queryClient
        .invalidateQueries({ queryKey: ["store", store.id] })
        .catch(() => {
          /* invalidation is best-effort */
        });
      setIsEditing(false);
    },
    onError: (err: AppError) => {
      console.error("[shop-profile] location save failed:", err.message);
    },
  });

  const startEdit = () => {
    setForm(toFormValues(store));
    setIsEditing(true);
  };

  const cancel = () => {
    setForm(toFormValues(store));
    setIsEditing(false);
  };

  return (
    <SectionCard
      title="Business Location"
      icon={<Clock className="size-6" />}
      onEdit={startEdit}
      isEditing={isEditing}
    >
      {isEditing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate(form);
          }}
          className="flex flex-col gap-4"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <KaduPillInput
              id="addr-line1"
              label="Address line 1"
              placeholder="Address line 1"
              value={form.line1}
              onValueChange={(v) => setForm((f) => ({ ...f, line1: v }))}
              required
            />
            <KaduPillInput
              id="addr-line2"
              label="Address line 2"
              placeholder="Apt / suite / unit"
              value={form.line2}
              onValueChange={(v) => setForm((f) => ({ ...f, line2: v }))}
            />
            <KaduPillInput
              id="addr-direction"
              label="Direction"
              placeholder="Landmark notes"
              value={form.direction}
              onValueChange={(v) => setForm((f) => ({ ...f, direction: v }))}
            />
            <KaduPillInput
              id="addr-city"
              label="City"
              placeholder="City"
              value={form.city}
              onValueChange={(v) => setForm((f) => ({ ...f, city: v }))}
              required
            />
            <KaduPillSelect
              id="addr-county"
              label="State / county"
              placeholder="State / county"
              options={COUNTY_OPTIONS}
              value={form.county}
              onValueChange={(v) => setForm((f) => ({ ...f, county: v }))}
            />
            <KaduPillSelect
              id="addr-country"
              label="Country"
              placeholder="Country"
              options={COUNTRY_OPTIONS}
              value={form.country}
              onValueChange={(v) => setForm((f) => ({ ...f, country: v }))}
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={cancel}
              disabled={mutation.isPending}
              className="rounded-[8px] border border-[#eeeff2] bg-white px-3 py-2 font-inter text-[14px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9] disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="rounded-[8px] bg-kadu-navy px-3 py-2 font-inter text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark disabled:opacity-60"
            >
              {mutation.isPending ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-4 md:flex-row md:gap-4">
          <div className="flex flex-1 flex-col gap-4">
            <FieldRow
              label="Address Line 1"
              icon={<MapPin className="size-6" />}
              value={store.address.line1}
            />
            <FieldRow
              label="Address Line 2"
              icon={<MapPin className="size-6" />}
              value={store.address.line2}
            />
            <FieldRow
              label="Direction"
              icon={<Compass className="size-6" />}
              value={store.address.direction}
            />
          </div>
          <div className="flex flex-1 flex-col gap-4">
            <FieldRow
              label="City"
              icon={<Map className="size-6" />}
              value={store.address.city}
            />
            <FieldRow
              label="State"
              icon={<Building2 className="size-6" />}
              value={store.address.county}
            />
            <FieldRow
              label="Country"
              icon={<Flag className="size-6" />}
              value={store.address.country}
            />
          </div>
        </div>
      )}
    </SectionCard>
  );
}
