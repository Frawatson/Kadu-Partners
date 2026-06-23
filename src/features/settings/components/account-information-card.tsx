/**
 * AccountInformationCard — Figma 1562:6601 top section.
 *
 * Read mode shows: Full Name · Email (with verified pill when present)
 * · Phone Number · Role (pill). Edit Info → form swap with editable
 * Full Name + Phone Number + Email; Role stays locked (set at signup).
 *
 * Email change is allowed in v1 — collisions and placeholder values
 * are rejected by the API (`isPlaceholderEmail` + uniqueness check
 * in `partner.ts` PATCH handler), so the form just needs format
 * validation.
 *
 * On save: PATCH /partner/profile and update the auth store so the
 * topbar + sidebar (which read partner from the store) reflect the
 * change without a refetch.
 */

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  BadgeCheck,
  IdCard,
  Loader2,
  Mail,
  Pencil,
  Phone,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { KaduPillInput } from "@/components/ui/kadu-pill-input";
import { cn } from "@/lib/utils";
import type { AppError } from "@/types/api";
import type { PartnerProfile } from "@/types/partner";

interface FormValues {
  ownerName: string;
  businessPhone: string;
  email: string;
}

/**
 * Trim + lower-case + format-check. Validates while the user types so we
 * can flip the Save button without round-tripping the server.
 *
 * Each segment is upper-bounded so the regex stays linear-time regardless
 * of input length — sonarjs/slow-regex flags unbounded `+` quantifiers
 * even on non-overlapping character classes.
 */
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,253}\.[^\s@]{1,63}$/;
function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

const ROLE_LABEL: Record<string, string> = {
  OWNER: "Owner",
  MANAGER: "Manager",
  ACCOUNTANT: "Accountant",
};

export function AccountInformationCard() {
  const partner = useAuthStore((s) => s.partner);
  const updatePartner = useAuthStore((s) => s.updatePartner);

  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<FormValues>(() => ({
    ownerName: partner?.ownerName ?? "",
    businessPhone: partner?.businessPhone ?? "",
    email: partner?.email ?? "",
  }));
  const [saved, setSaved] = useState(false);

  const mutation = useMutation({
    mutationFn: async (patch: Partial<FormValues>) => {
      const res = await apiClient.patch<PartnerProfile>(
        "/partner/profile",
        patch,
      );
      return res.data;
    },
    onSuccess: (updated) => {
      updatePartner(updated);
      setIsEditing(false);
      setSaved(true);
    },
    onError: (err: AppError) => {
      console.error("[settings/account] save failed:", err.message);
    },
  });

  if (!partner) {
    return (
      <SectionShell>
        <SectionHeader title="Account Information" icon={<IdCard className="size-5" />} />
        <p className="font-geist text-[13px] text-kadu-description">
          Loading account…
        </p>
      </SectionShell>
    );
  }

  const startEdit = () => {
    setForm({
      ownerName: partner.ownerName,
      businessPhone: partner.businessPhone,
      email: partner.email,
    });
    mutation.reset();
    setSaved(false);
    setIsEditing(true);
  };
  const cancel = () => {
    setForm({
      ownerName: partner.ownerName,
      businessPhone: partner.businessPhone,
      email: partner.email,
    });
    mutation.reset();
    setIsEditing(false);
  };

  const trimmedName = form.ownerName.trim();
  const trimmedEmail = form.email.trim();
  const isNameValid = trimmedName.length >= 2 && trimmedName.length <= 80;
  const isEmailValid = trimmedEmail.length === 0 || isValidEmail(trimmedEmail);
  // We can't represent "delete the email" through the API (zod rejects
  // an empty string), so a cleared field that previously held a value
  // is treated as "no change" for dirty/save purposes — the user has to
  // type a real replacement to actually change it.
  const emailChanged =
    trimmedEmail.length > 0 && trimmedEmail !== partner.email;
  const dirty =
    form.ownerName !== partner.ownerName ||
    form.businessPhone !== partner.businessPhone ||
    emailChanged;
  const canSave =
    dirty && isNameValid && isEmailValid && !mutation.isPending;
  const errMsg = (mutation.error as unknown as AppError | undefined)?.message;

  return (
    <SectionShell>
      <SectionHeader
        title="Account Information"
        icon={<IdCard className="size-5" />}
        action={
          !isEditing ? (
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#eeeff2] bg-white px-3 py-1.5 font-geist text-[13px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9]"
            >
              <Pencil aria-hidden className="size-3.5" />
              Edit Info
            </button>
          ) : null
        }
      />

      {!isEditing ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FieldRow icon={<UserIcon aria-hidden className="size-4" />} label="Full Name">
            <span className="font-geist text-[14px] text-kadu-text">
              {partner.ownerName || "—"}
            </span>
          </FieldRow>
          <FieldRow icon={<Phone aria-hidden className="size-4" />} label="Phone Number">
            <span className="font-geist text-[14px] text-kadu-text">
              {partner.businessPhone || "—"}
            </span>
          </FieldRow>
          <FieldRow icon={<Mail aria-hidden className="size-4" />} label="Email">
            {partner.email ? (
              <span className="inline-flex items-center gap-1.5 font-geist text-[14px] text-kadu-text">
                {partner.email}
                <BadgeCheck
                  aria-label="Verified"
                  className="size-4 text-[#e97007]"
                />
              </span>
            ) : (
              <span className="font-geist text-[14px] text-kadu-description">
                —
              </span>
            )}
          </FieldRow>
          <FieldRow icon={<ShieldCheck aria-hidden className="size-4" />} label="Role">
            <span className="inline-flex items-center rounded-full bg-[#eeeff2] px-2.5 py-0.5 font-geist text-[12px] font-medium text-kadu-text">
              {ROLE_LABEL[partner.role] ?? partner.role}
            </span>
          </FieldRow>
        </div>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!canSave) return;
            mutation.mutate({
              ownerName: trimmedName,
              businessPhone: form.businessPhone.trim(),
              ...(emailChanged ? { email: trimmedEmail } : {}),
            });
          }}
          noValidate
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Full Name" htmlFor="account-owner-name">
              <KaduPillInput
                id="account-owner-name"
                value={form.ownerName}
                onValueChange={(v) => setForm({ ...form, ownerName: v })}
                hasError={form.ownerName.length > 0 && !isNameValid}
                maxLength={80}
                required
              />
              {form.ownerName.length > 0 && !isNameValid && (
                <p
                  role="alert"
                  className="mt-1 font-geist text-[12px] text-kadu-danger"
                >
                  Full name must be 2–80 characters.
                </p>
              )}
            </Field>
            <Field label="Phone Number" htmlFor="account-phone">
              <KaduPillInput
                id="account-phone"
                value={form.businessPhone}
                onValueChange={(v) => setForm({ ...form, businessPhone: v })}
                inputMode="tel"
                autoComplete="tel"
              />
            </Field>
            <Field label="Email" htmlFor="account-email">
              <KaduPillInput
                id="account-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@yourshop.lr"
                value={form.email}
                onValueChange={(v) => setForm({ ...form, email: v })}
                hasError={trimmedEmail.length > 0 && !isEmailValid}
              />
              {trimmedEmail.length > 0 && !isEmailValid && (
                <p
                  role="alert"
                  className="mt-1 font-geist text-[12px] text-kadu-danger"
                >
                  Enter a valid email address.
                </p>
              )}
            </Field>
            <Field label="Role" htmlFor="account-role">
              <KaduPillInput
                id="account-role"
                value={ROLE_LABEL[partner.role] ?? partner.role}
                readOnly
                aria-readonly
                className="bg-[#f6f7f9]"
              />
            </Field>
          </div>

          {errMsg && <ErrorBanner message={errMsg} />}

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={cancel}
              disabled={mutation.isPending}
              className="rounded-[8px] border border-[#eeeff2] bg-white px-4 py-2 font-geist text-[14px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSave}
              className={cn(
                "inline-flex items-center justify-center gap-2 rounded-[8px] bg-kadu-navy px-4 py-2 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark",
                "disabled:cursor-not-allowed disabled:opacity-60",
              )}
            >
              {mutation.isPending && (
                <Loader2 aria-hidden className="size-4 animate-spin" />
              )}
              {mutation.isPending ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      )}

      {!isEditing && saved && <SuccessBanner message="Account info updated." />}
    </SectionShell>
  );
}

// ─── Local primitives ────────────────────────────────────────────────────────

function SectionShell({ children }: { children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-[12px] bg-white p-6">
      {children}
    </section>
  );
}

function SectionHeader({
  title,
  icon,
  action,
}: {
  title: string;
  icon: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <header className="flex items-center gap-2">
      <span aria-hidden className="text-kadu-text">
        {icon}
      </span>
      <h2 className="flex-1 font-inter text-[16px] font-semibold text-kadu-text">
        {title}
      </h2>
      {action}
    </header>
  );
}

function FieldRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 py-1">
      <div className="flex w-[140px] shrink-0 items-center gap-1.5 text-kadu-description">
        <span aria-hidden>{icon}</span>
        <span className="font-geist text-[13px]">{label}</span>
      </div>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={htmlFor}
        className="font-inter text-[13px] font-medium text-kadu-text"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-3 font-geist text-[13px] text-[#a31818]"
    >
      {message}
    </p>
  );
}

function SuccessBanner({ message }: { message: string }) {
  return (
    <p
      role="status"
      aria-live="polite"
      className="rounded-[8px] border border-[#cfe9d3] bg-[#f1faf2] p-3 font-geist text-[13px] text-[#1f7a3a]"
    >
      {message}
    </p>
  );
}
