/**
 * Confirm Pickup dialog — Figma 1258:12932 (code state) and 1258:14082
 * (success state).
 *
 * Flow:
 *  1. Partner clicks "Confirm Pickup" on a READY_FOR_PICKUP order.
 *  2. Modal opens showing the manual pickup code (real backend would
 *     also serve a QR encoding the same payload).
 *  3. Partner clicks "Mark as Picked Up" → POST /orders/:id/confirm-pickup.
 *  4. Modal swaps in-place to the "Pickup Confirmed" success state.
 *  5. "Back to Orders" closes the modal and navigates to /orders.
 *
 * The QR code itself is rendered as a placeholder pattern — there's no
 * QR library wired in yet. The phase plan flagged this as designer-
 * confirmed acceptable; the manual code is the authoritative fallback.
 */

import { CheckCircle2, Clock, PartyPopper } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  KaduDialog,
  KaduDialogContent,
  KaduDialogDescription,
  KaduDialogFooter,
  KaduDialogHeader,
  KaduDialogTitle,
} from "@/components/ui/kadu-dialog";
import { cn, formatDateTime } from "@/lib/utils";
import type { MaterialsOrder } from "@/types/order";

interface ConfirmPickupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: MaterialsOrder;
  /** True once POST /orders/:id/confirm-pickup has succeeded. */
  isConfirmed: boolean;
  isPending: boolean;
  onConfirm: () => void;
}

export function ConfirmPickupDialog({
  open,
  onOpenChange,
  order,
  isConfirmed,
  isPending,
  onConfirm,
}: ConfirmPickupDialogProps) {
  return (
    <KaduDialog open={open} onOpenChange={onOpenChange}>
      <KaduDialogContent size="lg">
        {isConfirmed ? (
          <PickupConfirmed order={order} onClose={() => onOpenChange(false)} />
        ) : (
          <PickupCodeView
            order={order}
            isPending={isPending}
            onConfirm={onConfirm}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </KaduDialogContent>
    </KaduDialog>
  );
}

interface PickupCodeViewProps {
  order: MaterialsOrder;
  isPending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function PickupCodeView({
  order,
  isPending,
  onConfirm,
  onCancel,
}: PickupCodeViewProps) {
  const code = order.pickupCode ?? "—";
  const expiryLabel = formatExpiry(order.pickupCodeExpiresAt);

  return (
    <>
      <KaduDialogHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <KaduDialogTitle>Confirm Pickup</KaduDialogTitle>
            <p className="mt-1 font-inter text-[13px] text-kadu-description">
              Order #{order.reference}
            </p>
          </div>
          {expiryLabel && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#fff1d6] px-3 py-1 font-geist text-[12px] font-medium text-[#a06a04]">
              <Clock aria-hidden className="size-3.5" />
              {expiryLabel}
            </span>
          )}
        </div>
      </KaduDialogHeader>

      <p className="mt-3 text-center font-inter text-[13px] text-kadu-description">
        Scan QR Code
      </p>
      <div
        aria-hidden
        className="mt-2 flex h-[180px] items-center justify-center rounded-[12px] bg-[#f4f4f4]"
      >
        <QrPlaceholder />
      </div>

      <p className="mt-4 text-center font-inter text-[13px] text-kadu-description">
        Manual Entry Code
      </p>
      <p className="mt-1 text-center font-geist text-[28px] font-semibold tracking-[8px] text-kadu-text">
        {code}
      </p>
      <p className="mt-2 text-center font-inter text-[13px] text-kadu-description">
        Show this code to the contractor or let them scan the QR Code.
      </p>

      <KaduDialogFooter className="mt-6 sm:flex-col-reverse sm:items-stretch sm:justify-stretch">
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="rounded-full border border-[#eeeff2] bg-white px-5 py-3 font-geist text-[14px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Cancel Pickup
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isPending}
          className="rounded-full bg-kadu-navy px-5 py-3 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Confirming…" : "Mark as Picked Up"}
        </button>
      </KaduDialogFooter>

      <div className="mt-4 flex items-center justify-between border-t border-[#eeeff2] pt-3">
        <div>
          <p className="font-inter text-[12px] text-kadu-description">
            Assigned Contractor
          </p>
          <p className="font-geist text-[13px] font-medium text-kadu-text">
            {order.contractor.name}
          </p>
        </div>
        <div className="text-right">
          <p className="font-inter text-[12px] text-kadu-description">
            Items Count
          </p>
          <p className="font-geist text-[13px] font-medium text-kadu-text">
            {totalItems(order)} items
          </p>
        </div>
      </div>
    </>
  );
}

interface PickupConfirmedProps {
  order: MaterialsOrder;
  onClose: () => void;
}

function PickupConfirmed({ order, onClose }: PickupConfirmedProps) {
  const navigate = useNavigate();
  const handleBack = () => {
    onClose();
    navigate("/orders");
  };
  const handleViewWallet = () => {
    onClose();
    navigate("/wallet");
  };

  // Pull the latest PICKED_UP timestamp from the status history.
  const pickedUpEntry = [...order.statusHistory]
    .reverse()
    .find((h) => h.status === "PICKED_UP");
  const timestamp = pickedUpEntry?.timestamp ?? new Date().toISOString();

  return (
    <div className="flex flex-col items-center text-center">
      <div className="flex size-[120px] items-center justify-center">
        <div className="relative flex size-full items-center justify-center rounded-full bg-[#fff1d6]">
          <PartyPopper aria-hidden className="size-12 text-[#e97007]" />
          <CheckCircle2
            aria-hidden
            className="absolute bottom-1 right-1 size-7 rounded-full bg-[#e97007] text-white"
          />
        </div>
      </div>

      <KaduDialogTitle className="mt-4 text-[24px] font-bold">
        Pickup Confirmed
      </KaduDialogTitle>
      <KaduDialogDescription className="mt-1">
        We've recorded the pickup and the funds are on their way to your
        wallet.
      </KaduDialogDescription>

      <dl className="mt-6 w-full divide-y divide-[#eeeff2] border-t border-[#eeeff2] text-left">
        <DetailRow label="Order ID" value={`#${order.reference}`} />
        <DetailRow
          label="Assigned Contractor"
          value={order.contractor.name}
        />
        <DetailRow
          label="Items Picked Up"
          value={`${totalItems(order)} items`}
        />
        <DetailRow label="Timestamp" value={formatDateTime(timestamp)} />
      </dl>

      <div className="mt-6 flex w-full flex-col gap-2">
        <button
          type="button"
          onClick={handleBack}
          className="rounded-full bg-kadu-navy px-5 py-3 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark"
        >
          Back to Orders
        </button>
        <button
          type="button"
          onClick={handleViewWallet}
          className="rounded-full border border-[#eeeff2] bg-white px-5 py-3 font-geist text-[14px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9]"
        >
          View Wallet Transaction
        </button>
      </div>

      <p className="mt-4 rounded-full bg-[#dcf6dc] px-4 py-2 font-inter text-[13px] text-[#1f7a3a]">
        Pickup confirmation logged and funds will be credited to your wallet.
      </p>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-3">
      <dt className="font-inter text-[13px] text-kadu-description">{label}</dt>
      <dd className="font-geist text-[13px] font-medium text-kadu-text">
        {value}
      </dd>
    </div>
  );
}

/**
 * 8x8 finder-pattern placeholder. Decoder-quality QR codes need a real
 * library; this conveys "QR-ish" without false-positive scans.
 */
function QrPlaceholder() {
  const cells = Array.from({ length: 64 }, (_, i) => {
    // Deterministic pseudo-random pattern based on index.
    return (i * 9301 + 49297) % 233280 < 116640;
  });
  return (
    <div className="grid size-[140px] grid-cols-8 gap-[2px] rounded-[6px] bg-white p-2">
      {cells.map((on, i) => (
        <span
          key={i}
          aria-hidden
          className={cn("rounded-[1px]", on ? "bg-kadu-text" : "bg-white")}
        />
      ))}
    </div>
  );
}

function totalItems(order: MaterialsOrder): number {
  return order.lineItems.reduce((sum, li) => sum + li.quantity, 0);
}

function formatExpiry(iso: string | undefined): string | null {
  if (!iso) return null;
  const expires = new Date(iso).getTime();
  if (Number.isNaN(expires)) return null;
  const diffMs = expires - Date.now();
  if (diffMs <= 0) return "Code expired";
  const minutes = Math.round(diffMs / 60_000);
  if (minutes < 60) return `Expires in ${minutes} min`;
  const hours = Math.round(minutes / 60);
  return `Expires in ${hours}h`;
}
