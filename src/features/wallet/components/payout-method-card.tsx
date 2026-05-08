/**
 * PayoutMethodCard — single saved payout method row.
 *
 * Provider/bank icon + display label (provider + masked last 4 digits)
 * + "Default" pill (or "Set as default" link) + delete trash.
 * The edit pencil from the design is deferred until the designer
 * confirms the edit form — flagged in phase-7-wallet.md.
 */

import { Building2, CheckCircle2, Smartphone, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PayoutMethod } from "@/types/wallet";

interface PayoutMethodCardProps {
  method: PayoutMethod;
  /** True while a mutation against this card is pending (sets default / delete). */
  isPending?: boolean;
  onSetDefault?: () => void;
  onDelete: () => void;
}

export function PayoutMethodCard({
  method,
  isPending,
  onSetDefault,
  onDelete,
}: PayoutMethodCardProps) {
  const Icon = method.type === "MOBILE_MONEY" ? Smartphone : Building2;
  const summary = describeMethod(method);
  // Disambiguate the delete a11y label when two same-provider methods
  // exist (e.g., two MTN MoMo accounts) — without the masked
  // identifier, both rows get the same "Delete MTN Liberia" label.
  const deleteLabel = `Delete ${summary.title} ${summary.last4Hint}`;

  return (
    <article
      className={cn(
        "flex flex-wrap items-center gap-4 rounded-[8px] bg-white p-4",
        "border border-[#eeeff2]",
      )}
    >
      <div
        aria-hidden
        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#f4f4f4] text-kadu-text"
      >
        <Icon className="size-6" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="font-geist text-[14px] font-semibold text-kadu-text">
          {summary.title}
        </p>
        <p className="truncate font-geist text-[12px] text-kadu-description">
          {summary.subtitle}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {method.isDefault ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#dcf6dc] px-2.5 py-0.5 font-geist text-[12px] font-medium text-[#1f7a3a]">
            <CheckCircle2 aria-hidden className="size-3.5" />
            Default
          </span>
        ) : (
          <button
            type="button"
            onClick={onSetDefault}
            disabled={!onSetDefault || isPending}
            className="rounded-full border border-[#eeeff2] bg-white px-3 py-1 font-geist text-[12px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Set as default
          </button>
        )}
        <button
          type="button"
          onClick={onDelete}
          aria-label={deleteLabel}
          disabled={isPending}
          className="inline-flex size-8 items-center justify-center rounded-[8px] border border-[#eeeff2] bg-white text-kadu-text transition-colors hover:bg-[#fff5f5] hover:text-[#a31818] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Trash2 aria-hidden className="size-4" />
        </button>
      </div>
    </article>
  );
}

interface MethodDescription {
  title: string;
  subtitle: string;
  /** Just the masked tail for use in screen-reader labels. */
  last4Hint: string;
}

/**
 * Title = provider/bank label; subtitle = masked identifier so the
 * partner can disambiguate two same-provider accounts.
 */
function describeMethod(method: PayoutMethod): MethodDescription {
  if (method.type === "MOBILE_MONEY") {
    const masked = maskPhone(method.phoneNumber);
    return {
      title: method.provider,
      subtitle: `Mobile Money · ${masked}`,
      last4Hint: masked,
    };
  }
  return {
    title: method.bankName,
    subtitle: `Bank account · ${method.accountNumber}`,
    last4Hint: method.accountNumber,
  };
}

/**
 * Mask a phone number to its last four digits for display:
 * "+231770001234" → "···· 1234".
 */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const last4 = digits.length >= 4 ? digits.slice(-4) : digits;
  return `···· ${last4}`;
}
