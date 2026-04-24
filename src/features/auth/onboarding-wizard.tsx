/**
 * Onboarding Wizard — 7-step partner setup after invite accept.
 *
 * Steps:
 *  1. Owner Info        — name, phone, role
 *  2. Business Info     — name, phone, business type
 *  3. Location          — address fields + map pin placeholder
 *  4. Hours             — day-by-day open/close
 *  5. Product Categories — multi-select (admin review only)
 *  6. Payout Method     — MoMo or bank
 *  7. Review & Submit
 *
 * Progress saves in local state — no backend call until final submit.
 */

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { useLocationStore } from "@/stores/location.store";
import { cn } from "@/lib/utils";
import type {
  BusinessType,
  ProductCategory,
  DaySchedule,
  PartnerProfile,
} from "@/types/partner";
import {
  BUSINESS_TYPE_LABELS,
  PRODUCT_CATEGORY_LABELS,
} from "@/types/partner";

// ─── Wizard state ─────────────────────────────────────────────────────────────

type Day = DaySchedule["day"];
const DAYS: { day: Day; label: string }[] = [
  { day: "MON", label: "Monday" },
  { day: "TUE", label: "Tuesday" },
  { day: "WED", label: "Wednesday" },
  { day: "THU", label: "Thursday" },
  { day: "FRI", label: "Friday" },
  { day: "SAT", label: "Saturday" },
  { day: "SUN", label: "Sunday" },
];

interface WizardData {
  // Step 1 — Owner info
  firstName: string;
  lastName: string;
  personalPhone: string;
  role: "OWNER" | "MANAGER";
  // Step 2 — Business info
  businessName: string;
  businessPhone: string;
  businessType: BusinessType | "";
  // Step 3 — Location
  addressLine1: string;
  addressLine2: string;
  city: string;
  country: string;
  // Step 4 — Hours
  hours: DaySchedule[];
  // Step 5 — Product categories
  productCategories: ProductCategory[];
  // Step 6 — Payout method
  payoutType: "MOBILE_MONEY" | "BANK_TRANSFER" | "";
  momoProvider: string;
  momoPhone: string;
  bankName: string;
  bankAccount: string;
  bankAccountName: string;
}

const defaultHours: DaySchedule[] = DAYS.map(({ day }) => ({
  day,
  open: day !== "SUN",
  openTime: "08:00",
  closeTime: "18:00",
}));

const initialData: WizardData = {
  firstName: "",
  lastName: "",
  personalPhone: "",
  role: "OWNER",
  businessName: "",
  businessPhone: "",
  businessType: "",
  addressLine1: "",
  addressLine2: "",
  city: "Monrovia",
  country: "Liberia",
  hours: defaultHours,
  productCategories: [],
  payoutType: "",
  momoProvider: "MTN Liberia",
  momoPhone: "",
  bankName: "",
  bankAccount: "",
  bankAccountName: "",
};

const STEP_LABELS = [
  "Owner Info",
  "Business Info",
  "Location",
  "Hours",
  "Categories",
  "Payout",
  "Review",
];

// ─── Wizard ───────────────────────────────────────────────────────────────────

export function OnboardingWizard() {
  const [step, setStep] = useState(0);
  const [data, setData] = useState<WizardData>(initialData);
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const accessToken = useAuthStore((s) => s.accessToken);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const setLocations = useLocationStore((s) => s.setLocations);

  const update = (updates: Partial<WizardData>) =>
    setData((prev) => ({ ...prev, ...updates }));

  const submitMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post<{ partner: PartnerProfile }>(
        "/auth/partner/onboarding",
        data,
      );
      return res.data;
    },
    onSuccess: ({ partner }) => {
      if (accessToken && refreshToken) {
        setSession({ accessToken, refreshToken }, partner);
        setLocations(partner.locations, partner.activeLocationId);
      }
      navigate("/dashboard", { replace: true });
    },
  });

  const totalSteps = STEP_LABELS.length;
  const isLast = step === totalSteps - 1;

  function next() {
    if (!isLast) setStep((s) => s + 1);
  }
  function back() {
    if (step > 0) setStep((s) => s - 1);
  }

  return (
    <div className="w-full max-w-[600px]">
      {/* Step indicator */}
      <div className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-satoshi text-sm text-kadu-gray">
            Step {step + 1} of {totalSteps}
          </span>
          <span className="font-satoshi text-sm font-medium text-kadu-text">
            {STEP_LABELS[step]}
          </span>
        </div>
        <div className="flex gap-1">
          {STEP_LABELS.map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors",
                i <= step ? "bg-kadu-navy" : "bg-kadu-border",
              )}
            />
          ))}
        </div>
      </div>

      {/* Step content */}
      <div className="rounded-2xl border border-kadu-border bg-kadu-surface p-6 shadow-sm">
        {step === 0 && <StepOwnerInfo data={data} update={update} />}
        {step === 1 && <StepBusinessInfo data={data} update={update} />}
        {step === 2 && <StepLocation data={data} update={update} />}
        {step === 3 && <StepHours data={data} update={update} />}
        {step === 4 && <StepCategories data={data} update={update} />}
        {step === 5 && <StepPayout data={data} update={update} />}
        {step === 6 && <StepReview data={data} />}
      </div>

      {/* Navigation */}
      <div className="mt-5 flex justify-between">
        <button
          onClick={back}
          disabled={step === 0}
          className="flex items-center gap-1.5 rounded-full border border-kadu-border px-5 py-2.5 font-satoshi text-sm text-kadu-text transition-colors hover:bg-kadu-bg disabled:invisible"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        {isLast ? (
          <button
            onClick={() => submitMutation.mutate()}
            disabled={submitMutation.isPending}
            className="flex items-center gap-2 rounded-full bg-kadu-navy px-6 py-2.5 font-satoshi text-sm font-medium text-white transition-colors hover:bg-[#0d2050] disabled:opacity-60"
          >
            {submitMutation.isPending ? (
              <><Loader2 className="h-4 w-4 animate-spin" />Submitting…</>
            ) : (
              <><Check className="h-4 w-4" />Submit for approval</>
            )}
          </button>
        ) : (
          <button
            onClick={next}
            className="flex items-center gap-1.5 rounded-full bg-kadu-navy px-5 py-2.5 font-satoshi text-sm font-medium text-white transition-colors hover:bg-[#0d2050]"
          >
            Continue
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {submitMutation.isError && (
        <p className="mt-3 text-center font-satoshi text-sm text-kadu-danger">
          Something went wrong. Please try again.
        </p>
      )}
    </div>
  );
}

// ─── Step Components ──────────────────────────────────────────────────────────

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="font-satoshi text-sm font-medium text-kadu-text">
      {children}
      {required && <span className="ml-0.5 text-kadu-danger">*</span>}
    </label>
  );
}

function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full rounded-xl border border-kadu-border bg-kadu-bg px-4 py-2.5 font-satoshi text-sm text-kadu-text",
        "placeholder:text-kadu-gray/50 outline-none focus:border-kadu-navy transition-colors",
        className,
      )}
      {...props}
    />
  );
}

function Select({ children, className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "w-full rounded-xl border border-kadu-border bg-kadu-bg px-4 py-2.5 font-satoshi text-sm text-kadu-text",
        "outline-none focus:border-kadu-navy transition-colors",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

// Step 1 — Owner Info
function StepOwnerInfo({ data, update }: { data: WizardData; update: (u: Partial<WizardData>) => void }) {
  return (
    <div className="space-y-4">
      <h2 className="font-geist text-lg font-semibold text-kadu-text">Owner / Manager Information</h2>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <FieldLabel required>First name</FieldLabel>
          <Input value={data.firstName} onChange={(e) => update({ firstName: e.target.value })} placeholder="Emmanuel" />
        </div>
        <div className="space-y-1.5">
          <FieldLabel required>Last name</FieldLabel>
          <Input value={data.lastName} onChange={(e) => update({ lastName: e.target.value })} placeholder="Kollie" />
        </div>
      </div>
      <div className="space-y-1.5">
        <FieldLabel required>Personal phone number</FieldLabel>
        <p className="font-satoshi text-xs text-kadu-gray">Admin use only — never shown publicly.</p>
        <Input value={data.personalPhone} onChange={(e) => update({ personalPhone: e.target.value })} placeholder="+231 77 000 1234" type="tel" />
      </div>
      <div className="space-y-1.5">
        <FieldLabel required>Your role</FieldLabel>
        <Select value={data.role} onChange={(e) => update({ role: e.target.value as "OWNER" | "MANAGER" })}>
          <option value="OWNER">Owner</option>
          <option value="MANAGER">Manager</option>
        </Select>
      </div>
    </div>
  );
}

// Step 2 — Business Info
function StepBusinessInfo({ data, update }: { data: WizardData; update: (u: Partial<WizardData>) => void }) {
  return (
    <div className="space-y-4">
      <h2 className="font-geist text-lg font-semibold text-kadu-text">Business Information</h2>
      <div className="space-y-1.5">
        <FieldLabel required>Business name</FieldLabel>
        <Input value={data.businessName} onChange={(e) => update({ businessName: e.target.value })} placeholder="Monrovia Hardware & Supply" />
      </div>
      <div className="space-y-1.5">
        <FieldLabel required>Business phone number</FieldLabel>
        <p className="font-satoshi text-xs text-kadu-gray">This is the number shown to customers and contractors.</p>
        <Input value={data.businessPhone} onChange={(e) => update({ businessPhone: e.target.value })} placeholder="+231 77 000 1234" type="tel" />
      </div>
      <div className="space-y-1.5">
        <FieldLabel required>Business type</FieldLabel>
        <Select value={data.businessType} onChange={(e) => update({ businessType: e.target.value as BusinessType })}>
          <option value="">Select business type</option>
          {(Object.entries(BUSINESS_TYPE_LABELS) as [BusinessType, string][]).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </Select>
      </div>
    </div>
  );
}

// Step 3 — Location
function StepLocation({ data, update }: { data: WizardData; update: (u: Partial<WizardData>) => void }) {
  return (
    <div className="space-y-4">
      <h2 className="font-geist text-lg font-semibold text-kadu-text">Business Location</h2>
      <div className="space-y-1.5">
        <FieldLabel required>Street address</FieldLabel>
        <Input value={data.addressLine1} onChange={(e) => update({ addressLine1: e.target.value })} placeholder="14 Broad Street" />
      </div>
      <div className="space-y-1.5">
        <FieldLabel>Address line 2 (optional)</FieldLabel>
        <Input value={data.addressLine2} onChange={(e) => update({ addressLine2: e.target.value })} placeholder="Suite, floor, landmark, etc." />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <FieldLabel required>City</FieldLabel>
          <Input value={data.city} onChange={(e) => update({ city: e.target.value })} placeholder="Monrovia" />
        </div>
        <div className="space-y-1.5">
          <FieldLabel required>Country</FieldLabel>
          <Input value={data.country} onChange={(e) => update({ country: e.target.value })} placeholder="Liberia" />
        </div>
      </div>
      {/* Map pin placeholder — dev integrates Google Maps here */}
      <div className="rounded-xl border border-kadu-border bg-kadu-bg p-4 text-center">
        <p className="font-satoshi text-sm text-kadu-gray">
          Map pin confirmation — integrate Google Maps here
        </p>
        <p className="mt-1 font-satoshi text-xs text-kadu-gray/60">
          Drag the marker to fine-tune your exact location
        </p>
      </div>
    </div>
  );
}

// Step 4 — Hours of Operation
function StepHours({ data, update }: { data: WizardData; update: (u: Partial<WizardData>) => void }) {
  function updateDay(day: Day, patch: Partial<DaySchedule>) {
    update({
      hours: data.hours.map((h) => (h.day === day ? { ...h, ...patch } : h)),
    });
  }

  function copyToWeekdays() {
    const mon = data.hours.find((h) => h.day === "MON");
    if (!mon) return;
    update({
      hours: data.hours.map((h) =>
        ["MON", "TUE", "WED", "THU", "FRI"].includes(h.day)
          ? { ...h, open: mon.open, openTime: mon.openTime, closeTime: mon.closeTime }
          : h,
      ),
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-geist text-lg font-semibold text-kadu-text">Hours of Operation</h2>
        <button
          type="button"
          onClick={copyToWeekdays}
          className="font-satoshi text-xs text-kadu-navy underline-offset-2 hover:underline"
        >
          Copy Mon to all weekdays
        </button>
      </div>

      <div className="space-y-2">
        {DAYS.map(({ day, label }) => {
          const schedule = data.hours.find((h) => h.day === day)!;
          return (
            <div key={day} className="flex items-center gap-3">
              <div className="w-24 shrink-0">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={schedule.open}
                    onChange={(e) => updateDay(day, { open: e.target.checked })}
                    className="rounded"
                  />
                  <span className="font-satoshi text-sm text-kadu-text">{label.slice(0, 3)}</span>
                </label>
              </div>
              {schedule.open ? (
                <div className="flex flex-1 items-center gap-2">
                  <input
                    type="time"
                    value={schedule.openTime ?? "08:00"}
                    onChange={(e) => updateDay(day, { openTime: e.target.value })}
                    className="rounded-lg border border-kadu-border bg-kadu-bg px-2 py-1.5 font-satoshi text-sm outline-none focus:border-kadu-navy"
                  />
                  <span className="font-satoshi text-sm text-kadu-gray">to</span>
                  <input
                    type="time"
                    value={schedule.closeTime ?? "18:00"}
                    onChange={(e) => updateDay(day, { closeTime: e.target.value })}
                    className="rounded-lg border border-kadu-border bg-kadu-bg px-2 py-1.5 font-satoshi text-sm outline-none focus:border-kadu-navy"
                  />
                </div>
              ) : (
                <span className="font-satoshi text-sm text-kadu-gray">Closed</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Step 5 — Product Categories
const ALL_CATEGORIES = Object.entries(PRODUCT_CATEGORY_LABELS) as [ProductCategory, string][];

function StepCategories({ data, update }: { data: WizardData; update: (u: Partial<WizardData>) => void }) {
  function toggle(cat: ProductCategory) {
    const current = data.productCategories;
    update({
      productCategories: current.includes(cat)
        ? current.filter((c) => c !== cat)
        : [...current, cat],
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-geist text-lg font-semibold text-kadu-text">Product Categories</h2>
        <p className="mt-1 font-satoshi text-sm text-kadu-gray">
          Select the types of products your shop sells. This helps Kadû review your application — you'll define your own catalog categories later.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {ALL_CATEGORIES.map(([key, label]) => {
          const selected = data.productCategories.includes(key);
          return (
            <button
              key={key}
              type="button"
              onClick={() => toggle(key)}
              className={cn(
                "rounded-full border px-4 py-1.5 font-satoshi text-sm transition-colors",
                selected
                  ? "border-kadu-navy bg-kadu-navy text-white"
                  : "border-kadu-border bg-kadu-bg text-kadu-text hover:border-kadu-navy/50",
              )}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Step 6 — Payout Method
function StepPayout({ data, update }: { data: WizardData; update: (u: Partial<WizardData>) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-geist text-lg font-semibold text-kadu-text">Payout Method</h2>
        <p className="mt-1 font-satoshi text-sm text-kadu-gray">
          Required before your shop can go live. This is how Kadû sends your earnings.
        </p>
      </div>

      {/* Type selector */}
      <div className="grid grid-cols-2 gap-3">
        {(["MOBILE_MONEY", "BANK_TRANSFER"] as const).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => update({ payoutType: type })}
            className={cn(
              "rounded-xl border p-4 text-left transition-colors",
              data.payoutType === type
                ? "border-kadu-navy bg-blue-50"
                : "border-kadu-border bg-kadu-bg hover:border-kadu-navy/40",
            )}
          >
            <p className="font-satoshi text-sm font-medium text-kadu-text">
              {type === "MOBILE_MONEY" ? "Mobile Money (MoMo)" : "Bank Transfer"}
            </p>
            <p className="mt-0.5 font-satoshi text-xs text-kadu-gray">
              {type === "MOBILE_MONEY" ? "MTN, Lonestar, etc." : "Local bank account"}
            </p>
          </button>
        ))}
      </div>

      {data.payoutType === "MOBILE_MONEY" && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <FieldLabel required>Provider</FieldLabel>
            <Select value={data.momoProvider} onChange={(e) => update({ momoProvider: e.target.value })}>
              <option>MTN Liberia</option>
              <option>Lonestar Cell</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <FieldLabel required>MoMo phone number</FieldLabel>
            <Input value={data.momoPhone} onChange={(e) => update({ momoPhone: e.target.value })} placeholder="+231 77 000 1234" type="tel" />
          </div>
        </div>
      )}

      {data.payoutType === "BANK_TRANSFER" && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <FieldLabel required>Bank name</FieldLabel>
            <Input value={data.bankName} onChange={(e) => update({ bankName: e.target.value })} placeholder="Ecobank Liberia" />
          </div>
          <div className="space-y-1.5">
            <FieldLabel required>Account number</FieldLabel>
            <Input value={data.bankAccount} onChange={(e) => update({ bankAccount: e.target.value })} placeholder="XXXXXXXXXXXXXXXX" />
          </div>
          <div className="space-y-1.5">
            <FieldLabel required>Account holder name</FieldLabel>
            <Input value={data.bankAccountName} onChange={(e) => update({ bankAccountName: e.target.value })} placeholder="Full name as on account" />
          </div>
        </div>
      )}
    </div>
  );
}

// Step 7 — Review & Submit
function StepReview({ data }: { data: WizardData }) {
  const rows: [string, string][] = [
    ["Name", `${data.firstName} ${data.lastName}`.trim() || "—"],
    ["Role", data.role === "OWNER" ? "Owner" : "Manager"],
    ["Business", data.businessName || "—"],
    ["Business phone", data.businessPhone || "—"],
    ["Type", data.businessType ? BUSINESS_TYPE_LABELS[data.businessType as BusinessType] : "—"],
    ["Address", [data.addressLine1, data.city, data.country].filter(Boolean).join(", ") || "—"],
    ["Payout", data.payoutType === "MOBILE_MONEY"
      ? `MoMo — ${data.momoProvider} ${data.momoPhone}`
      : data.payoutType === "BANK_TRANSFER"
        ? `Bank — ${data.bankName} ${data.bankAccount}`
        : "—"],
  ];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-geist text-lg font-semibold text-kadu-text">Review your information</h2>
        <p className="mt-1 font-satoshi text-sm text-kadu-gray">
          Please review your details before submitting. Our team will review your application within 2 business days.
        </p>
      </div>

      <dl className="divide-y divide-kadu-border rounded-xl border border-kadu-border bg-kadu-bg">
        {rows.map(([label, value]) => (
          <div key={label} className="flex px-4 py-2.5">
            <dt className="w-36 shrink-0 font-satoshi text-sm text-kadu-gray">{label}</dt>
            <dd className="font-satoshi text-sm text-kadu-text">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="rounded-xl bg-amber-50 px-4 py-3">
        <p className="font-satoshi text-sm text-amber-700">
          After submission, your account will be under review. You'll receive an email when approved and can then complete your store setup.
        </p>
      </div>
    </div>
  );
}
