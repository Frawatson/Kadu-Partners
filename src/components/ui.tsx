/**
 * Shared UI components for kadu-partners.
 *
 * Exports:
 * - StatusBadge — order status chip with color mapping
 * - PageHeader — consistent page title + subtitle + optional actions
 * - Spinner — loading indicator
 * - ConfirmDialog — generic confirmation modal
 *
 * Note: <EmptyState> moved to src/components/ui/empty-state.tsx with a
 * dashboard-aligned design.
 */

import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/order";
import { ORDER_STATUS_LABELS } from "@/types/order";

// ─── Status Badge ─────────────────────────────────────────────────────────────
// Pastel-pill treatment matching Figma 1254:1525 status column. Each row
// is `bg + text` Tailwind classes that pair to read against the pill.

const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  // Neutral states share the gray pill.
  NEW: "bg-[#f4f4f4] text-[#686b6a]",
  FUNDED: "bg-[#f4f4f4] text-[#686b6a]",
  CONFIRMED: "bg-[#fff1d6] text-[#a06a04]",
  PREPARING: "bg-[#fff1d6] text-[#a06a04]",
  READY_FOR_PICKUP: "bg-[#fff1d6] text-[#a06a04]",
  PICKED_UP: "bg-[#dcf6dc] text-[#1f7a3a]",
  CANCELLED: "bg-[#f4f4f4] text-[#686b6a]",
  RETURN_REQUESTED: "bg-[#fff8d6] text-[#7a5a0e]",
  RETURN_CONFIRMED: "bg-[#dcf6dc] text-[#1f7a3a]",
  RETURN_REJECTED: "bg-[#fde3e3] text-[#a31818]",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 font-geist text-[12px] font-medium tracking-[-0.24px]",
        ORDER_STATUS_COLORS[status],
      )}
    >
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

// ─── Page Header ──────────────────────────────────────────────────────────────

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <h1 className="font-geist text-xl font-semibold text-kadu-text">{title}</h1>
        {subtitle && (
          <p className="mt-0.5 font-satoshi text-sm text-kadu-gray">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

export function Spinner({ className }: { className?: string }) {
  return (
    <Loader2 className={cn("h-5 w-5 animate-spin text-kadu-navy/40", className)} />
  );
}

export function FullPageSpinner() {
  return (
    <div className="flex flex-1 items-center justify-center p-16">
      <Spinner className="h-8 w-8" />
    </div>
  );
}

// ─── Confirm Dialog ───────────────────────────────────────────────────────────

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "default",
  isPending,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "danger";
  isPending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-kadu-surface p-6 shadow-xl">
        <h2 className="font-geist text-base font-semibold text-kadu-text">{title}</h2>
        {description && (
          <p className="mt-2 font-satoshi text-sm text-kadu-gray">{description}</p>
        )}
        <div className="mt-5 flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="rounded-full border border-kadu-border px-4 py-2 font-satoshi text-sm text-kadu-text hover:bg-kadu-bg transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            disabled={isPending}
            className={cn(
              "rounded-full px-5 py-2 font-satoshi text-sm font-medium text-white transition-colors disabled:opacity-60",
              variant === "danger" ? "bg-kadu-danger" : "bg-kadu-navy hover:bg-[#0d2050]",
            )}
          >
            {isPending ? (
              <><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Working…</>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

export function StatCard({
  label,
  value,
  sub,
  icon,
  alert,
}: {
  label: string;
  value: string;
  sub?: string;
  icon?: React.ReactNode;
  alert?: boolean;
}) {
  return (
    <div className={cn(
      "rounded-2xl border bg-kadu-surface p-4",
      alert ? "border-amber-200 bg-amber-50" : "border-kadu-border",
    )}>
      <div className="mb-3 flex items-center justify-between">
        <span className="font-satoshi text-xs text-kadu-gray">{label}</span>
        {icon}
      </div>
      <p className="font-geist text-2xl font-semibold text-kadu-text">{value}</p>
      {sub && <p className="mt-0.5 font-satoshi text-xs text-kadu-gray">{sub}</p>}
    </div>
  );
}
