/**
 * Wizard Step 2 — Contact Information. Figma 1382:13461.
 *
 * Captures the contact PERSON details (separate from Step 1's store-level
 * email/phone). Three fields: contact person, email, phone with +231
 * prefix.
 */

import { ChevronDown } from "lucide-react";
import { KaduPillInput } from "@/components/ui/kadu-pill-input";
import { useWizard } from "./wizard-context";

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

export function Step2ContactPage() {
  const { data, update } = useWizard();

  return (
    <div className="flex flex-col gap-4">
      <KaduPillInput
        id="contact-person"
        label="Contact person"
        name="contactPerson"
        type="text"
        autoComplete="name"
        placeholder="Contact Person"
        value={data.contactPerson ?? ""}
        onValueChange={(v) => update({ contactPerson: v })}
        required
      />
      <KaduPillInput
        id="contact-email"
        label="Contact email"
        name="contactEmail"
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="Email Address"
        value={data.contactEmail ?? ""}
        onValueChange={(v) => update({ contactEmail: v })}
        required
      />
      <KaduPillInput
        id="contact-phone"
        label="Contact phone number"
        name="contactPhone"
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="77 012 3456"
        value={data.contactPhone ?? ""}
        onValueChange={(v) => update({ contactPhone: v })}
        prefix={PhonePrefix}
        required
      />
    </div>
  );
}
