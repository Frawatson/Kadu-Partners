/**
 * Tell us about your business — second onboarding step (Figma 1080:524 v2).
 *
 * Captures the public-facing shop identity: business name, address,
 * type, and contact phone. PATCHes /partner/profile and forwards the
 * partner to the "ready to start selling" confirmation.
 *
 * The phone field reuses the static +231 prefix matching login + the
 * personal-info step. Pre-filled from the partner's stored
 * `businessPhone` so a partner who entered the same number on step 1
 * doesn't have to re-type it.
 */

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { useLocationStore } from "@/stores/location.store";
import { KaduPillInput } from "@/components/ui/kadu-pill-input";
import { KaduPillButton } from "@/components/ui/kadu-pill-button";
import {
  KaduPillSelect,
  type KaduPillSelectOption,
} from "@/components/ui/kadu-pill-select";
import {
  BUSINESS_TYPE_LABELS,
  type BusinessType,
  type PartnerProfile,
} from "@/types/partner";
import type { AppError } from "@/types/api";

type BusinessTypeOrEmpty = "" | BusinessType;

const BUSINESS_TYPE_OPTIONS: readonly KaduPillSelectOption[] = (
  Object.entries(BUSINESS_TYPE_LABELS) as [BusinessType, string][]
).map(([value, label]) => ({ value, label }));

interface BusinessProfilePayload {
  businessName: string;
  businessAddress: string;
  businessType: BusinessType;
  businessPhone: string;
}

export function OnboardingBusinessPage() {
  const navigate = useNavigate();
  const partner = useAuthStore((s) => s.partner);
  const updatePartner = useAuthStore((s) => s.updatePartner);

  const [businessName, setBusinessName] = useState(partner?.businessName ?? "");
  const [businessAddress, setBusinessAddress] = useState("");
  const [businessType, setBusinessType] = useState<BusinessTypeOrEmpty>(
    (partner?.businessType as BusinessTypeOrEmpty) ?? "",
  );
  // Strip the +231 prefix from any pre-filled value so the input shows
  // only the local digits (matching the design's locked-prefix layout).
  const [phone, setPhone] = useState(() => {
    const stored = partner?.businessPhone ?? "";
    return stored.replace(/^\+?231/, "");
  });
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: async (payload: BusinessProfilePayload) => {
      const res = await apiClient.patch<PartnerProfile>(
        "/partner/profile",
        payload,
      );
      return res.data;
    },
    onSuccess: (updated) => {
      updatePartner(updated);
      // The backend seeds a first storefront from the data we just sent —
      // push it into the location store so Shop Profile / topbar dropdown
      // see it without waiting for the next page refresh's `/me` hydrate.
      useLocationStore
        .getState()
        .setLocations(updated.locations, updated.activeLocationId);
      navigate("/onboarding/ready", { replace: true });
    },
    onError: (err: AppError) => {
      setError(
        err.message ?? "We couldn't save your business profile. Please try again.",
      );
    },
  });

  const trimmedName = businessName.trim();
  const trimmedAddress = businessAddress.trim();
  const phoneDigits = phone.replace(/\D/g, "");
  const canSubmit =
    trimmedName.length >= 2 &&
    trimmedAddress.length >= 2 &&
    businessType !== "" &&
    phoneDigits.length === 9 &&
    !mutation.isPending;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!canSubmit) return;
    mutation.mutate({
      businessName: trimmedName,
      businessAddress: trimmedAddress,
      businessType: businessType as BusinessType,
      businessPhone: `+231${phoneDigits}`,
    });
  }

  const phonePrefix = (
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

  return (
    <div className="flex w-full max-w-[499px] flex-col items-center gap-[40px]">
      <img
        src="/kadu-icon.svg"
        alt="Kadû"
        className="h-[53px] w-[53px] rounded-2xl object-contain"
      />

      <div className="flex flex-col items-center gap-[20px] text-center w-[407px] max-w-full">
        <h1 className="font-geist text-[30px] font-bold leading-[36px] text-kadu-navy">
          Tell us about your business
        </h1>
        <p className="font-geist text-[16px] leading-[20px] text-kadu-gray">
          This information will be visible to customers and contractors when
          they browse your shop.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex w-full flex-col gap-[30px]"
        noValidate
      >
        <div className="flex flex-col gap-[16px]">
          <KaduPillInput
            id="business-name"
            label="Business name"
            name="businessName"
            type="text"
            autoComplete="organization"
            placeholder="Business name"
            value={businessName}
            onValueChange={setBusinessName}
            hasError={!!error}
            required
          />
          <KaduPillInput
            id="business-address"
            label="Business address"
            name="businessAddress"
            type="text"
            autoComplete="street-address"
            placeholder="Business  address"
            value={businessAddress}
            onValueChange={setBusinessAddress}
            hasError={!!error}
            required
          />
          <KaduPillSelect
            id="business-type"
            label="Business type"
            name="businessType"
            placeholder="Business type"
            options={BUSINESS_TYPE_OPTIONS}
            value={businessType}
            onValueChange={(v) => setBusinessType(v as BusinessTypeOrEmpty)}
            hasError={!!error}
            required
          />
          <KaduPillInput
            id="business-phone"
            label="Phone number"
            name="businessPhone"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="77 012 3456"
            value={phone}
            onValueChange={setPhone}
            hasError={!!error}
            prefix={phonePrefix}
            required
          />
        </div>

        {error && (
          <p
            role="alert"
            className="flex items-center gap-1.5 font-satoshi text-[13px] text-kadu-danger"
          >
            <span className="inline-block size-1.5 rounded-full bg-kadu-danger shrink-0" />
            {error}
          </p>
        )}

        <KaduPillButton disabled={!canSubmit} isLoading={mutation.isPending}>
          Continue
        </KaduPillButton>
      </form>
    </div>
  );
}
