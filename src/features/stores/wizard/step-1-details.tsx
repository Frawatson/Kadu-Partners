/**
 * Wizard Step 1 — Store Details. Figma 1382:2312.
 *
 * Captures the store's identity (name, category, email, phone, optional
 * description). The Phone field uses a static `+231` prefix matching
 * login's M2/M6 decision; the chevron is decorative until backend
 * supports multi-country.
 */

import { ChevronDown } from "lucide-react";
import { KaduPillInput } from "@/components/ui/kadu-pill-input";
import {
  KaduPillSelect,
  type KaduPillSelectOption,
} from "@/components/ui/kadu-pill-select";
import { BUSINESS_TYPE_LABELS } from "@/types/partner";
import { useWizard } from "./wizard-context";

const CATEGORY_OPTIONS: readonly KaduPillSelectOption[] = (
  Object.entries(BUSINESS_TYPE_LABELS) as [string, string][]
).map(([value, label]) => ({ value, label }));

const PhonePrefix = (
  <div className="flex items-center gap-1.5" aria-label="Liberia, +231">
    <img
      src="/flags/liberia.png"
      alt=""
      className="size-5 rounded-sm object-cover"
    />
    <span className="font-satoshi text-[14px] font-medium text-kadu-navy">
      +231
    </span>
    <ChevronDown className="size-3 text-kadu-gray" aria-hidden />
  </div>
);

export function Step1DetailsPage() {
  const { data, update } = useWizard();

  return (
    <div className="flex flex-col gap-4">
      <KaduPillInput
        id="store-name"
        label="Store name"
        name="storeName"
        type="text"
        autoComplete="organization"
        placeholder="Store Name"
        value={data.storeName ?? ""}
        onValueChange={(v) => update({ storeName: v })}
        required
      />
      <KaduPillSelect
        id="category"
        label="Category"
        name="category"
        placeholder="Category"
        options={CATEGORY_OPTIONS}
        value={data.category ?? ""}
        onValueChange={(v) => update({ category: v })}
        required
      />
      <KaduPillInput
        id="store-email"
        label="Email address"
        name="storeEmail"
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="Email Address"
        value={data.storeEmail ?? ""}
        onValueChange={(v) => update({ storeEmail: v })}
        required
      />
      <KaduPillInput
        id="store-phone"
        label="Phone number"
        name="storePhone"
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="77 012 3456"
        value={data.storePhone ?? ""}
        onValueChange={(v) => update({ storePhone: v })}
        prefix={PhonePrefix}
        required
      />
      <label
        htmlFor="store-description"
        className="sr-only"
      >
        Description
      </label>
      <textarea
        id="store-description"
        name="description"
        placeholder="Description"
        value={data.description ?? ""}
        onChange={(e) => update({ description: e.target.value })}
        rows={3}
        maxLength={500}
        className="resize-none border-b border-[#dfdfdf] bg-transparent px-4 py-4 font-satoshi text-[14px] text-kadu-text outline-none transition-colors placeholder:text-kadu-description focus:border-kadu-navy"
      />
    </div>
  );
}
