/**
 * Tell us about yourself — Figma 1080:524 / 1531:10405.
 *
 * Final step of the invite flow. Captures owner first/last name, phone
 * (with static +231 prefix), and role. On submit the partner is patched
 * with profileComplete: true and the user is forwarded to the dashboard.
 */

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { KaduPillInput } from "@/components/ui/kadu-pill-input";
import { KaduPillButton } from "@/components/ui/kadu-pill-button";
import {
  KaduPillSelect,
  type KaduPillSelectOption,
} from "@/components/ui/kadu-pill-select";
import type { AppError } from "@/types/api";
import type { PartnerProfile } from "@/types/partner";

type Role = PartnerProfile["role"];
type RoleOrEmpty = "" | Role;

const ROLE_OPTIONS: readonly KaduPillSelectOption[] = [
  { value: "OWNER", label: "Owner" },
  { value: "MANAGER", label: "Manager" },
];

interface OnboardingPayload {
  firstName: string;
  lastName: string;
  phone: string;
  role: Role;
}

export function OnboardingProfilePage() {
  const navigate = useNavigate();
  const updatePartner = useAuthStore((s) => s.updatePartner);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<RoleOrEmpty>("");
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: async (payload: OnboardingPayload) => {
      const res = await apiClient.post<{ partner: PartnerProfile }>(
        "/auth/partner/onboarding",
        payload,
      );
      return res.data;
    },
    onSuccess: (data) => {
      // Replace the partner shallow-merged with the new fields. updatePartner
      // is a shallow merge over the existing partner; passing the full object
      // is effectively a replace.
      updatePartner(data.partner);
      // Step 1 done → step 2 (business profile). The full chain ends
      // at /onboarding/ready, which then drops the partner into the
      // dashboard.
      navigate("/onboarding/business", { replace: true });
    },
    onError: (err: AppError) => {
      setError(
        err.message ?? "We couldn't save your profile. Please try again.",
      );
    },
  });

  const canSubmit =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    phone.trim().length > 0 &&
    role !== "" &&
    !mutation.isPending;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!canSubmit) return;
    mutation.mutate({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: phone.trim(),
      role: role as Role,
    });
  }

  // Static +231 prefix matching the login Phone tab. Liberia-only target;
  // multi-country would re-introduce a dropdown.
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
      {/* Top logo (stub for the horizontal lockup) */}
      <img
        src="/kadu-icon.svg"
        alt="Kadû"
        className="h-[53px] w-[53px] rounded-2xl object-contain"
      />

      {/* Heading */}
      <div className="flex flex-col items-center gap-[20px] text-center w-[407px] max-w-full">
        <h1 className="font-geist text-[30px] font-bold leading-[36px] text-kadu-navy">
          Tell us about yourself
        </h1>
        <p className="font-geist text-[16px] leading-[20px] text-kadu-gray">
          We need a few details about who manages this business.
        </p>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="flex w-full flex-col gap-[30px]"
        noValidate
      >
        <div className="flex flex-col gap-[16px]">
          <KaduPillInput
            id="first-name"
            label="First Name"
            name="firstName"
            type="text"
            autoComplete="given-name"
            placeholder="First Name"
            value={firstName}
            onValueChange={setFirstName}
            hasError={!!error}
            required
          />
          <KaduPillInput
            id="last-name"
            label="Last Name"
            name="lastName"
            type="text"
            autoComplete="family-name"
            placeholder="Last Name"
            value={lastName}
            onValueChange={setLastName}
            hasError={!!error}
            required
          />
          <KaduPillInput
            id="phone"
            label="Phone number"
            name="phone"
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
          <KaduPillSelect
            id="role"
            label="Role"
            name="role"
            placeholder="Role"
            options={ROLE_OPTIONS}
            value={role}
            onValueChange={(value) => setRole(value as RoleOrEmpty)}
            hasError={!!error}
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
