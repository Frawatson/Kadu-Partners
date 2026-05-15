/**
 * PreferencesCard — Figma 1562:6601 bottom section.
 *
 * Two pill-styled selects (Language, Currency) backed by
 * /settings/general. Auto-saves on change with optimistic cache
 * write + rollback on error (matches the notifications pattern).
 *
 * Timezone and displayName from the original PR-9A form aren't shown
 * in the redesigned Figma — they stay in the type / API but are
 * out-of-scope for this view.
 */

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Languages, Loader2, ScanText, Wallet as WalletIcon } from "lucide-react";
import { useState } from "react";
import { apiClient } from "@/lib/api-client";
import {
  KaduPillSelect,
  type KaduPillSelectOption,
} from "@/components/ui/kadu-pill-select";
import type { AppError } from "@/types/api";
import type {
  CurrencyCode,
  Language,
  SettingsGeneral,
} from "@/types/settings";

const QUERY_KEY = ["settings", "general"] as const;

const LANGUAGE_OPTIONS: readonly KaduPillSelectOption[] = [
  { value: "en", label: "English" },
];

const CURRENCY_OPTIONS: readonly KaduPillSelectOption[] = [
  { value: "USD", label: "USD" },
  { value: "LRD", label: "LRD" },
];

async function fetchGeneral(): Promise<SettingsGeneral> {
  const res = await apiClient.get<SettingsGeneral>("/settings/general");
  return res.data;
}

interface RollbackContext {
  field: "language" | "defaultCurrency";
  previousValue: SettingsGeneral["language"] | SettingsGeneral["defaultCurrency"];
}

type PatchVars =
  | { field: "language"; value: Language }
  | { field: "defaultCurrency"; value: CurrencyCode };

export function PreferencesCard() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: fetchGeneral });
  const [pageError, setPageError] = useState<string | null>(null);

  const mutation = useMutation<
    SettingsGeneral,
    AppError,
    PatchVars,
    RollbackContext
  >({
    mutationFn: async (vars) => {
      const body =
        vars.field === "language"
          ? { language: vars.value }
          : { defaultCurrency: vars.value };
      const res = await apiClient.patch<SettingsGeneral>(
        "/settings/general",
        body,
      );
      return res.data;
    },
    onMutate: (vars) => {
      setPageError(null);
      const previous = queryClient.getQueryData<SettingsGeneral>(QUERY_KEY);
      if (previous) {
        queryClient.setQueryData<SettingsGeneral>(QUERY_KEY, {
          ...previous,
          [vars.field]: vars.value,
        });
        return { field: vars.field, previousValue: previous[vars.field] };
      }
      return { field: vars.field, previousValue: vars.value };
    },
    onError: (err, _vars, context) => {
      if (context) {
        queryClient.setQueryData<SettingsGeneral | undefined>(
          QUERY_KEY,
          (prev) =>
            prev ? { ...prev, [context.field]: context.previousValue } : prev,
        );
      }
      setPageError(err.message || "Couldn't save your preference. Try again.");
    },
    onSettled: () => {
      queryClient
        .invalidateQueries({ queryKey: QUERY_KEY })
        .catch(() => {
          /* invalidation is best-effort */
        });
    },
  });

  const prefs = query.data;

  return (
    <section className="flex flex-col gap-4 rounded-[12px] bg-white p-6">
      <header className="flex items-center gap-2">
        <ScanText aria-hidden className="size-5 text-kadu-text" />
        <h2 className="flex-1 font-inter text-[16px] font-semibold text-kadu-text">
          Preferences
        </h2>
        {mutation.isPending && (
          <span className="inline-flex items-center gap-1 font-geist text-[12px] text-kadu-description">
            <Loader2 aria-hidden className="size-3.5 animate-spin" />
            Saving…
          </span>
        )}
      </header>

      {pageError && (
        <p
          role="alert"
          className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-3 font-geist text-[13px] text-[#a31818]"
        >
          {pageError}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field icon={<Languages className="size-4" />} label="Language" htmlFor="prefs-language">
          <KaduPillSelect
            id="prefs-language"
            value={prefs?.language ?? "en"}
            onValueChange={(v) =>
              mutation.mutate({ field: "language", value: v as Language })
            }
            options={LANGUAGE_OPTIONS}
            disabled={!prefs}
          />
        </Field>
        <Field icon={<WalletIcon className="size-4" />} label="Currency" htmlFor="prefs-currency">
          <KaduPillSelect
            id="prefs-currency"
            value={prefs?.defaultCurrency ?? "USD"}
            onValueChange={(v) =>
              mutation.mutate({
                field: "defaultCurrency",
                value: v as CurrencyCode,
              })
            }
            options={CURRENCY_OPTIONS}
            disabled={!prefs}
          />
        </Field>
      </div>
    </section>
  );
}

function Field({
  icon,
  label,
  htmlFor,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={htmlFor}
        className="inline-flex items-center gap-1.5 font-inter text-[13px] font-medium text-kadu-description"
      >
        <span aria-hidden>{icon}</span>
        {label}
      </label>
      {children}
    </div>
  );
}
