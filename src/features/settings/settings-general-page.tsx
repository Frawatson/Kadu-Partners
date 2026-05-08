/**
 * Settings — General — Figma 1562:6601.
 *
 * Two stacked sections inside the Settings shell:
 *   1. Business preferences (display name, business email read-only,
 *      language, timezone, default currency) → PATCH /settings/general.
 *   2. Change password (current, new, confirm + strength meter)
 *      → POST /auth/partner/password-change.
 *
 * Each section has its own Save button + dirty-tracking + inline
 * success/error states. They're independent on purpose (different
 * endpoints, different validation surfaces).
 */

import { useState } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { KaduPillInput } from "@/components/ui/kadu-pill-input";
import {
  KaduPillSelect,
  type KaduPillSelectOption,
} from "@/components/ui/kadu-pill-select";
import { EyeToggle } from "@/components/ui/eye-toggle";
import {
  PasswordStrengthMeter,
  evaluatePassword,
} from "@/components/ui/password-strength-meter";
import type { AppError } from "@/types/api";
import type {
  CurrencyCode,
  Language,
  SettingsGeneral,
} from "@/types/settings";

const LANGUAGE_OPTIONS: readonly KaduPillSelectOption[] = [
  { value: "en", label: "English" },
];

// Hardcoded short list for v1; flag for designer to confirm canonical
// catalogue. IANA-complete typeahead deferred.
const TIMEZONE_OPTIONS: readonly KaduPillSelectOption[] = [
  { value: "Africa/Monrovia", label: "Africa/Monrovia (UTC+0)" },
  { value: "UTC", label: "UTC" },
  { value: "Africa/Accra", label: "Africa/Accra (UTC+0)" },
  { value: "Africa/Lagos", label: "Africa/Lagos (UTC+1)" },
  { value: "Europe/London", label: "Europe/London" },
  { value: "America/New_York", label: "America/New_York" },
];

const CURRENCY_OPTIONS: readonly KaduPillSelectOption[] = [
  { value: "USD", label: "US Dollar (USD)" },
  { value: "LRD", label: "Liberian Dollar (LRD)" },
];

interface PasswordChangeBody {
  currentPassword: string;
  newPassword: string;
}

async function fetchGeneral(): Promise<SettingsGeneral> {
  const res = await apiClient.get<SettingsGeneral>("/settings/general");
  return res.data;
}

export function SettingsGeneralPage() {
  const query = useQuery({
    queryKey: ["settings", "general"],
    queryFn: fetchGeneral,
  });

  return (
    <div className="flex flex-col gap-4">
      <BusinessPreferencesCard query={query} />
      <ChangePasswordCard />
    </div>
  );
}

// ─── Business preferences ────────────────────────────────────────────────────

interface BusinessPreferencesCardProps {
  query: UseQueryResult<SettingsGeneral>;
}

function BusinessPreferencesCard({ query }: BusinessPreferencesCardProps) {
  const partner = useAuthStore((s) => s.partner);
  const businessEmail = partner?.email ?? "";
  const queryClient = useQueryClient();

  const [form, setForm] = useState<SettingsGeneral | null>(query.data ?? null);
  const [syncedData, setSyncedData] = useState<SettingsGeneral | undefined>(
    query.data,
  );
  const [savedAt, setSavedAt] = useState<number | null>(null);

  // React-docs pattern: when the query.data reference changes (initial
  // load, refetch after mutate, refetch after another tab edits) we
  // re-seed the local form. setState during render is fine when it's
  // a conditional that drives a re-render — React skips the children
  // until the new state lands. Keeps `dirty` tracking honest.
  if (query.data !== syncedData) {
    setSyncedData(query.data);
    if (query.data) setForm(query.data);
  }

  const mutation = useMutation({
    mutationFn: async (patch: Partial<SettingsGeneral>) => {
      const res = await apiClient.patch<SettingsGeneral>(
        "/settings/general",
        patch,
      );
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["settings", "general"], data);
      setSavedAt(Date.now());
    },
    onError: (err: AppError) => {
      console.error("[settings/general] save failed:", err.message);
    },
  });

  if (query.isLoading) {
    return (
      <Card>
        <Header title="Business preferences" />
        <LoadingRow />
      </Card>
    );
  }
  if (query.isError || !form || !query.data) {
    return (
      <Card>
        <Header title="Business preferences" />
        <ErrorBanner
          message={
            (query.error as unknown as AppError | undefined)?.message ??
            "We couldn't load your settings. Try again in a moment."
          }
        />
      </Card>
    );
  }

  const trimmedName = form.displayName.trim();
  const isNameValid = trimmedName.length >= 2 && trimmedName.length <= 80;
  const dirty =
    form.displayName !== query.data.displayName ||
    form.language !== query.data.language ||
    form.timezone !== query.data.timezone ||
    form.defaultCurrency !== query.data.defaultCurrency;
  const canSubmit = dirty && isNameValid && !mutation.isPending;
  const errMsg = (mutation.error as unknown as AppError | undefined)?.message;

  return (
    <Card>
      <Header title="Business preferences" />
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!canSubmit) return;
          // Send only the changed fields — keeps the wire payload tight
          // and lets the server's per-field validation surface clean
          // errors on whichever field actually moved.
          const patch: Partial<SettingsGeneral> = {};
          if (form.displayName !== query.data.displayName)
            patch.displayName = trimmedName;
          if (form.language !== query.data.language) patch.language = form.language;
          if (form.timezone !== query.data.timezone) patch.timezone = form.timezone;
          if (form.defaultCurrency !== query.data.defaultCurrency)
            patch.defaultCurrency = form.defaultCurrency;
          mutation.mutate(patch);
        }}
        noValidate
      >
        <Field label="Display name" htmlFor="settings-display-name">
          <KaduPillInput
            id="settings-display-name"
            value={form.displayName}
            onValueChange={(v) => setForm({ ...form, displayName: v })}
            hasError={form.displayName.length > 0 && !isNameValid}
            maxLength={80}
            required
          />
          {form.displayName.length > 0 && !isNameValid && (
            <p
              role="alert"
              className="mt-1 font-geist text-[12px] text-kadu-danger"
            >
              Display name must be 2–80 characters.
            </p>
          )}
        </Field>

        <Field label="Business email" htmlFor="settings-business-email">
          <KaduPillInput
            id="settings-business-email"
            type="email"
            value={businessEmail}
            readOnly
            aria-readonly
            className="bg-[#f6f7f9]"
          />
          <p className="mt-1 font-geist text-[12px] text-kadu-description">
            Sourced from your account. To change it, contact support.
          </p>
        </Field>

        <Field label="Language" htmlFor="settings-language">
          <KaduPillSelect
            id="settings-language"
            value={form.language}
            onValueChange={(v) => setForm({ ...form, language: v as Language })}
            options={LANGUAGE_OPTIONS}
          />
        </Field>

        <Field label="Timezone" htmlFor="settings-timezone">
          <KaduPillSelect
            id="settings-timezone"
            value={form.timezone}
            onValueChange={(v) => setForm({ ...form, timezone: v })}
            options={TIMEZONE_OPTIONS}
          />
        </Field>

        <Field label="Default currency" htmlFor="settings-currency">
          <KaduPillSelect
            id="settings-currency"
            value={form.defaultCurrency}
            onValueChange={(v) =>
              setForm({ ...form, defaultCurrency: v as CurrencyCode })
            }
            options={CURRENCY_OPTIONS}
          />
        </Field>

        {errMsg && <ErrorBanner message={errMsg} />}
        {!errMsg && savedAt !== null && !dirty && (
          <SuccessBanner key={savedAt} message="Preferences saved." />
        )}

        <div className="flex justify-end">
          <SubmitButton
            isPending={mutation.isPending}
            disabled={!canSubmit}
            label="Save changes"
          />
        </div>
      </form>
    </Card>
  );
}

// ─── Change password ─────────────────────────────────────────────────────────

function ChangePasswordCard() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const mutation = useMutation({
    mutationFn: async (body: PasswordChangeBody) => {
      const res = await apiClient.post<{ ok: true }>(
        "/auth/partner/password-change",
        body,
      );
      return res.data;
    },
    onSuccess: () => {
      setCurrent("");
      setNext("");
      setConfirm("");
      setShowCurrent(false);
      setShowNext(false);
      setShowConfirm(false);
      setSavedAt(Date.now());
    },
    onError: (err: AppError) => {
      console.error("[settings/password] save failed:", err.message);
    },
  });

  const evaluation = evaluatePassword(next);
  const passwordsMatch = next.length > 0 && next === confirm;
  const showMismatchError = confirm.length > 0 && next !== confirm;
  const showSamePasswordError =
    current.length > 0 && next.length > 0 && current === next;
  const canSubmit =
    current.length > 0 &&
    evaluation.isValid &&
    passwordsMatch &&
    !showSamePasswordError &&
    !mutation.isPending;
  const errMsg = (mutation.error as unknown as AppError | undefined)?.message;

  return (
    <Card>
      <Header title="Change password" />
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!canSubmit) return;
          mutation.mutate({ currentPassword: current, newPassword: next });
        }}
        noValidate
      >
        <Field label="Current password" htmlFor="settings-current-password">
          <KaduPillInput
            id="settings-current-password"
            name="currentPassword"
            type={showCurrent ? "text" : "password"}
            autoComplete="current-password"
            value={current}
            onValueChange={setCurrent}
            hasError={!!errMsg}
            required
            suffix={
              <EyeToggle
                visible={showCurrent}
                onToggle={() => setShowCurrent((v) => !v)}
              />
            }
          />
        </Field>
        <Field label="New password" htmlFor="settings-new-password">
          <KaduPillInput
            id="settings-new-password"
            name="newPassword"
            type={showNext ? "text" : "password"}
            autoComplete="new-password"
            value={next}
            onValueChange={setNext}
            aria-describedby="settings-password-strength"
            hasError={showSamePasswordError}
            required
            suffix={
              <EyeToggle
                visible={showNext}
                onToggle={() => setShowNext((v) => !v)}
              />
            }
          />
        </Field>
        <Field label="Confirm new password" htmlFor="settings-confirm-password">
          <KaduPillInput
            id="settings-confirm-password"
            name="confirmPassword"
            type={showConfirm ? "text" : "password"}
            autoComplete="new-password"
            value={confirm}
            onValueChange={setConfirm}
            hasError={showMismatchError}
            required
            suffix={
              <EyeToggle
                visible={showConfirm}
                onToggle={() => setShowConfirm((v) => !v)}
              />
            }
          />
        </Field>

        <PasswordStrengthMeter
          id="settings-password-strength"
          password={next}
        />

        {showMismatchError && (
          <p
            role="alert"
            className="font-geist text-[13px] text-kadu-danger"
          >
            Passwords don't match.
          </p>
        )}
        {showSamePasswordError && (
          <p
            role="alert"
            className="font-geist text-[13px] text-kadu-danger"
          >
            New password must differ from the current one.
          </p>
        )}
        {errMsg && <ErrorBanner message={errMsg} />}
        {!errMsg && savedAt !== null && (
          <SuccessBanner key={savedAt} message="Password updated." />
        )}

        <div className="flex justify-end">
          <SubmitButton
            isPending={mutation.isPending}
            disabled={!canSubmit}
            label="Update password"
          />
        </div>
      </form>
    </Card>
  );
}

// ─── Local primitives ────────────────────────────────────────────────────────

function Card({ children }: { children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-[8px] bg-white p-6">
      {children}
    </section>
  );
}

function Header({ title }: { title: string }) {
  return (
    <header>
      <h2 className="font-inter text-[16px] font-medium tracking-[-0.48px] text-kadu-text">
        {title}
      </h2>
    </header>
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
        className="font-inter text-[14px] font-medium text-kadu-text"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

function LoadingRow() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[120px] items-center justify-center text-kadu-description"
    >
      <Loader2 aria-hidden className="size-5 animate-spin" />
      <span className="ml-2 font-geist text-[14px]">Loading…</span>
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

function SubmitButton({
  isPending,
  disabled,
  label,
}: {
  isPending: boolean;
  disabled: boolean;
  label: string;
}) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="inline-flex items-center justify-center gap-2 rounded-[8px] bg-kadu-navy px-5 py-2.5 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark disabled:cursor-not-allowed disabled:opacity-60"
    >
      {isPending && <Loader2 aria-hidden className="size-4 animate-spin" />}
      {isPending ? "Saving…" : label}
    </button>
  );
}
