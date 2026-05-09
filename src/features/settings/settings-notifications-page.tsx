/**
 * Settings — Notifications — Figma 1592:10605.
 *
 * Two-channel toggle matrix (Email · SMS). Each row is a label +
 * helper-text + KaduSwitch. Toggling fires an optimistic update via
 * React Query's `onMutate` (the cached query is rewritten before the
 * PATCH lands), then PATCHes /settings/notifications with the single
 * changed key. On error: rolls back the optimistic flip + surfaces a
 * page-level alert. On success: `onSettled` invalidates so a fresh
 * GET reconciles any drift.
 *
 * Two parallel toggles work safely because each rollback writes the
 * specific key that failed (not a snapshot of the whole prefs blob),
 * so a concurrent successful toggle on a different key is preserved.
 */

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { apiClient } from "@/lib/api-client";
import { KaduSwitch } from "@/components/ui/kadu-switch";
import type { AppError } from "@/types/api";
import type {
  EmailNotificationKey,
  NotificationPrefs,
  SmsNotificationKey,
} from "@/types/settings";

const QUERY_KEY = ["settings", "notifications"] as const;

interface EmailRow {
  key: EmailNotificationKey;
  label: string;
  description: string;
}
interface SmsRow {
  key: SmsNotificationKey;
  label: string;
  description: string;
}

const EMAIL_ROWS: readonly EmailRow[] = [
  {
    key: "orderUpdates",
    label: "Order updates",
    description:
      "Status changes for new, ready-for-pickup, and picked-up orders.",
  },
  {
    key: "payoutAlerts",
    label: "Payout alerts",
    description: "Receipts when withdrawals land in your payout method.",
  },
  {
    key: "reviews",
    label: "New reviews",
    description: "When a customer leaves a review on your shop.",
  },
];

const SMS_ROWS: readonly SmsRow[] = [
  {
    key: "pickupReminders",
    label: "Pickup reminders",
    description: "Texts to nudge customers when an order is ready.",
  },
  {
    key: "returnRequests",
    label: "Return requests",
    description: "When a contractor opens a return on a completed order.",
  },
];

async function fetchPrefs(): Promise<NotificationPrefs> {
  const res = await apiClient.get<NotificationPrefs>("/settings/notifications");
  return res.data;
}

type ToggleVars =
  | { channel: "email"; key: EmailNotificationKey; value: boolean }
  | { channel: "sms"; key: SmsNotificationKey; value: boolean };

interface RollbackContext {
  channel: "email" | "sms";
  key: EmailNotificationKey | SmsNotificationKey;
  /** The value to restore on error — i.e., what the toggle was before the user clicked. */
  previousValue: boolean;
}

function applyToggle(
  prefs: NotificationPrefs,
  vars: ToggleVars,
): NotificationPrefs {
  if (vars.channel === "email") {
    return {
      ...prefs,
      email: { ...prefs.email, [vars.key]: vars.value },
    };
  }
  return {
    ...prefs,
    sms: { ...prefs.sms, [vars.key]: vars.value },
  };
}

export function SettingsNotificationsPage() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: fetchPrefs });
  const [pageError, setPageError] = useState<string | null>(null);

  const mutation = useMutation<NotificationPrefs, AppError, ToggleVars, RollbackContext>({
    mutationFn: async (vars) => {
      const body =
        vars.channel === "email"
          ? { email: { [vars.key]: vars.value } }
          : { sms: { [vars.key]: vars.value } };
      const res = await apiClient.patch<NotificationPrefs>(
        "/settings/notifications",
        body,
      );
      return res.data;
    },
    onMutate: (vars) => {
      // Clear any prior error — a fresh attempt deserves a fresh slate.
      setPageError(null);
      const previous = queryClient.getQueryData<NotificationPrefs>(QUERY_KEY);
      // Optimistic flip: rewrite the cache so the switch slides over
      // before the PATCH lands.
      if (previous) {
        queryClient.setQueryData<NotificationPrefs>(
          QUERY_KEY,
          applyToggle(previous, vars),
        );
      }
      // Capture the *previous* value for this specific key so a later
      // rollback only restores the failing toggle (not the whole blob).
      const previousValue = !vars.value;
      return { channel: vars.channel, key: vars.key, previousValue };
    },
    onError: (err, _vars, context) => {
      if (context) {
        // Roll back only the specific key that failed.
        queryClient.setQueryData<NotificationPrefs | undefined>(
          QUERY_KEY,
          (prev) => {
            if (!prev) return prev;
            if (context.channel === "email") {
              return {
                ...prev,
                email: {
                  ...prev.email,
                  [context.key as EmailNotificationKey]: context.previousValue,
                },
              };
            }
            return {
              ...prev,
              sms: {
                ...prev.sms,
                [context.key as SmsNotificationKey]: context.previousValue,
              },
            };
          },
        );
      }
      setPageError(err.message || "Couldn't save your preference. Try again.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY }).catch(() => {
        /* invalidation is best-effort */
      });
    },
  });

  const prefs = query.data;

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-1 rounded-[8px] bg-white p-6">
        <h2 className="font-inter text-[16px] font-medium tracking-[-0.48px] text-kadu-text">
          Notification preferences
        </h2>
        <p className="font-geist text-[14px] text-kadu-description">
          Choose which order, payout, and review events ping you by email or SMS.
        </p>
      </header>

      {pageError && (
        <div
          role="alert"
          className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-3 font-geist text-[13px] text-[#a31818]"
        >
          {pageError}
        </div>
      )}

      <Body
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error}
        prefs={prefs}
        onToggle={(vars) => mutation.mutate(vars)}
      />
    </div>
  );
}

interface BodyProps {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  prefs: NotificationPrefs | undefined;
  onToggle: (vars: ToggleVars) => void;
}

function Body({ isLoading, isError, error, prefs, onToggle }: BodyProps) {
  if (isLoading || !prefs) {
    if (isError) {
      const message =
        (error as unknown as AppError | undefined)?.message ??
        "We couldn't load your notification preferences. Try again in a moment.";
      return (
        <div className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-4 font-geist text-[14px] text-[#a31818]">
          {message}
        </div>
      );
    }
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[200px] items-center justify-center rounded-[8px] bg-white text-kadu-description"
      >
        <Loader2 aria-hidden className="size-5 animate-spin" />
        <span className="ml-2 font-geist text-[14px]">Loading preferences…</span>
      </div>
    );
  }

  return (
    <>
      <ChannelSection title="Email">
        {EMAIL_ROWS.map((row) => (
          <ToggleRow
            key={row.key}
            label={row.label}
            description={row.description}
            checked={prefs.email[row.key]}
            ariaLabel={`Email: ${row.label}`}
            onChange={(value) => onToggle({ channel: "email", key: row.key, value })}
          />
        ))}
      </ChannelSection>

      <ChannelSection title="SMS">
        {SMS_ROWS.map((row) => (
          <ToggleRow
            key={row.key}
            label={row.label}
            description={row.description}
            checked={prefs.sms[row.key]}
            ariaLabel={`SMS: ${row.label}`}
            onChange={(value) => onToggle({ channel: "sms", key: row.key, value })}
          />
        ))}
      </ChannelSection>
    </>
  );
}

function ChannelSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={`notif-${title.toLowerCase()}-title`}
      className="flex flex-col rounded-[8px] bg-white p-6"
    >
      <h3
        id={`notif-${title.toLowerCase()}-title`}
        className="mb-2 font-inter text-[14px] font-semibold uppercase tracking-wide text-kadu-description"
      >
        {title}
      </h3>
      <ul className="divide-y divide-[#eeeff2]">{children}</ul>
    </section>
  );
}

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  ariaLabel: string;
  onChange: (next: boolean) => void;
}

function ToggleRow({
  label,
  description,
  checked,
  ariaLabel,
  onChange,
}: ToggleRowProps) {
  return (
    <li className="flex items-start justify-between gap-4 py-3">
      <div className="flex flex-col gap-0.5">
        <p className="font-inter text-[14px] font-medium text-kadu-text">
          {label}
        </p>
        <p className="font-geist text-[12px] text-kadu-description">
          {description}
        </p>
      </div>
      <KaduSwitch
        checked={checked}
        onCheckedChange={onChange}
        aria-label={ariaLabel}
      />
    </li>
  );
}
