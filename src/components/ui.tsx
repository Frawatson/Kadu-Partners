/**
 * Shared UI components for kadu-partners.
 *
 * Exports:
 * - StatusBadge — order status chip with color mapping
 * - PageHeader — consistent page title + subtitle + optional actions
 * - Spinner — loading indicator
 * - EmptyState — empty list placeholder
 * - ConfirmDialog — generic confirmation modal
 */

import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/order";
import { ORDER_STATUS_LABELS } from "@/types/order";

// ─── Status Badge ─────────────────────────────────────────────────────────────

const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  NEW: "bg-blue-100 text-blue-700",
  FUNDED: "bg-emerald-100 text-emerald-700",
  CONFIRMED: "bg-teal-100 text-teal-700",
  PREPARING: "bg-amber-100 text-amber-700",
  READY_FOR_PICKUP: "bg-green-100 text-green-700",
  PICKED_UP: "bg-green-200 text-green-900",
  CANCELLED: "bg-gray-100 text-gray-500",
  RETURN_REQUESTED: "bg-orange-100 text-orange-700",
  RETURN_CONFIRMED: "bg-green-100 text-green-700",
  RETURN_REJECTED: "bg-red-100 text-red-700",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2.5 py-0.5 font-satoshi text-xs font-medium",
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

// ─── Empty State ──────────────────────────────────────────────────────────────

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center py-16 text-center">
      {icon && <div className="mb-3 text-kadu-gray/30">{icon}</div>}
      <p className="font-geist text-base font-medium text-kadu-text">{title}</p>
      {description && (
        <p className="mt-1 max-w-sm font-satoshi text-sm text-kadu-gray">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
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
