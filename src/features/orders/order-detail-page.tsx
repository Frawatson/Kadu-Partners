/**
 * Order Detail Page — full view of a single materials order.
 *
 * Shows:
 * - Order header (reference, status, timestamps)
 * - Contractor info
 * - Line items with base prices (NEVER shows Kadû markup)
 * - Base total + Kadû fee breakdown (hidden — only show partner net)
 * - Status action buttons based on current state
 * - Pickup verification flow (QR confirmation)
 * - Status history timeline
 *
 * CRITICAL: Partners never see Kadû markup. Show baseTotal and net payout only.
 */

import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, AlertCircle, Loader2, ScanQrCode, X } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { formatCents } from "@/lib/money";
import { formatDateTime, cn } from "@/lib/utils";
import type { MaterialsOrder, OrderStatus } from "@/types/order";
import { ORDER_STATUS_LABELS } from "@/types/order";

const STATUS_COLORS: Record<OrderStatus, string> = {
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

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [pickupCode, setPickupCode] = useState("");
  const [confirmDialogOpen, setConfirmDialogOpen] = useState<{
    action: "confirm" | "preparing" | "ready";
  } | null>(null);

  const { data: order, isLoading } = useQuery<MaterialsOrder>({
    queryKey: ["order", id],
    queryFn: async () => {
      const res = await apiClient.get<MaterialsOrder>(`/partner/orders/${id}`);
      return res.data;
    },
    enabled: !!id,
  });

  const actionMutation = useMutation({
    mutationFn: async (action: string) => {
      await apiClient.post(`/partner/orders/${id}/${action}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["order", id] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      setConfirmDialogOpen(null);
    },
  });

  const verifyPickupMutation = useMutation({
    mutationFn: async (code: string) => {
      await apiClient.post(`/partner/orders/${id}/pickup-verify`, { code });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["order", id] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      setVerifyModalOpen(false);
      setPickupCode("");
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-16">
        <Loader2 className="h-8 w-8 animate-spin text-kadu-navy/40" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="p-6">
        <p className="font-satoshi text-sm text-kadu-gray">Order not found.</p>
        <Link to="/orders" className="mt-2 inline-flex items-center gap-1 font-satoshi text-sm text-kadu-navy hover:underline">
          <ArrowLeft className="h-4 w-4" />
          Back to orders
        </Link>
      </div>
    );
  }

  const status = order.status;

  return (
    <div className="p-6 space-y-5">
      {/* Back nav */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 font-satoshi text-sm text-kadu-gray hover:text-kadu-text"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to orders
      </button>

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-geist text-xl font-semibold text-kadu-text">{order.reference}</h1>
            <span className={cn("rounded-full px-3 py-1 font-satoshi text-xs font-medium", STATUS_COLORS[status])}>
              {ORDER_STATUS_LABELS[status]}
            </span>
          </div>
          <p className="mt-1 font-satoshi text-sm text-kadu-gray">
            Placed {formatDateTime(order.createdAt)}
          </p>
        </div>

        {/* Status action buttons */}
        <div className="flex gap-2">
          {status === "FUNDED" && (
            <button
              onClick={() => setConfirmDialogOpen({ action: "confirm" })}
              className="rounded-full bg-kadu-navy px-4 py-2 font-satoshi text-sm font-medium text-white hover:bg-[#0d2050] transition-colors"
            >
              Confirm Order
            </button>
          )}
          {status === "CONFIRMED" && (
            <button
              onClick={() => setConfirmDialogOpen({ action: "preparing" })}
              className="rounded-full bg-kadu-navy px-4 py-2 font-satoshi text-sm font-medium text-white hover:bg-[#0d2050] transition-colors"
            >
              Mark as Preparing
            </button>
          )}
          {status === "PREPARING" && (
            <button
              onClick={() => setConfirmDialogOpen({ action: "ready" })}
              className="rounded-full bg-kadu-navy px-4 py-2 font-satoshi text-sm font-medium text-white hover:bg-[#0d2050] transition-colors"
            >
              Mark as Ready for Pickup
            </button>
          )}
          {status === "READY_FOR_PICKUP" && (
            <button
              onClick={() => setVerifyModalOpen(true)}
              className="flex items-center gap-2 rounded-full bg-kadu-amber px-4 py-2 font-satoshi text-sm font-medium text-white hover:bg-amber-500 transition-colors"
            >
              <ScanQrCode className="h-4 w-4" />
              Verify Pickup
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Main content */}
        <div className="space-y-5 lg:col-span-2">
          {/* Line items — base price only, NEVER markup */}
          <div className="rounded-2xl border border-kadu-border bg-kadu-surface">
            <div className="border-b border-kadu-border px-5 py-4">
              <p className="font-geist text-sm font-semibold text-kadu-text">Order Items</p>
            </div>
            <table className="w-full">
              <thead>
                <tr className="bg-kadu-bg">
                  <th className="px-5 py-2.5 text-left font-satoshi text-xs text-kadu-gray">Item</th>
                  <th className="px-5 py-2.5 text-right font-satoshi text-xs text-kadu-gray">Unit Price</th>
                  <th className="px-5 py-2.5 text-right font-satoshi text-xs text-kadu-gray">Qty</th>
                  <th className="px-5 py-2.5 text-right font-satoshi text-xs text-kadu-gray">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {order.lineItems.map((item) => (
                  <tr key={item.id} className="border-t border-kadu-border">
                    <td className="px-5 py-3 font-satoshi text-sm text-kadu-text">{item.itemName}</td>
                    <td className="px-5 py-3 text-right font-satoshi text-sm text-kadu-gray">{formatCents(item.unitPrice)}</td>
                    <td className="px-5 py-3 text-right font-satoshi text-sm text-kadu-text">×{item.quantity}</td>
                    <td className="px-5 py-3 text-right font-satoshi text-sm font-medium text-kadu-text">{formatCents(item.unitPrice * item.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {/* Totals — base only */}
            <div className="border-t border-kadu-border px-5 py-4">
              <div className="flex justify-between">
                <span className="font-satoshi text-sm text-kadu-gray">Order total</span>
                <span className="font-geist text-base font-semibold text-kadu-text">{formatCents(order.baseTotal)}</span>
              </div>
            </div>
          </div>

          {/* Status timeline */}
          {order.statusHistory && order.statusHistory.length > 0 && (
            <div className="rounded-2xl border border-kadu-border bg-kadu-surface p-5">
              <p className="mb-4 font-geist text-sm font-semibold text-kadu-text">Order History</p>
              <ol className="space-y-3">
                {order.statusHistory.map((entry, i) => (
                  <li key={i} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-kadu-success" />
                      {i < order.statusHistory!.length - 1 && (
                        <div className="mt-1 w-px flex-1 bg-kadu-border" />
                      )}
                    </div>
                    <div className="pb-3">
                      <p className="font-satoshi text-sm text-kadu-text">
                        {ORDER_STATUS_LABELS[entry.status as OrderStatus] ?? entry.status}
                      </p>
                      <p className="font-satoshi text-xs text-kadu-gray">{formatDateTime(entry.timestamp)}</p>
                      {entry.note && (
                        <p className="mt-1 font-satoshi text-xs text-kadu-gray">{entry.note}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {/* Sidebar: Contractor info */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-kadu-border bg-kadu-surface p-5">
            <p className="mb-3 font-geist text-sm font-semibold text-kadu-text">Contractor</p>
            <div className="space-y-1.5">
              <p className="font-satoshi text-sm font-medium text-kadu-text">{order.contractor.name}</p>
              {order.contractor.phone && (
                <p className="font-satoshi text-sm text-kadu-gray">{order.contractor.phone}</p>
              )}
            </div>
          </div>

          {/* Pickup info */}
          {(status === "READY_FOR_PICKUP" || status === "PICKED_UP") && (
            <div className="rounded-2xl border border-green-200 bg-green-50 p-5">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle2 className="h-4 w-4 text-kadu-success" />
                <p className="font-geist text-sm font-semibold text-kadu-text">
                  {status === "PICKED_UP" ? "Pickup Verified" : "Ready for Pickup"}
                </p>
              </div>
              <p className="font-satoshi text-xs text-kadu-gray">
                {status === "PICKED_UP"
                  ? "Contractor confirmed receipt. Payment will be released to your wallet."
                  : "Waiting for contractor to scan the QR code."}
              </p>
            </div>
          )}

          {/* Return request */}
          {status === "RETURN_REQUESTED" && order.returnRequest && (
            <div className="rounded-2xl border border-orange-200 bg-orange-50 p-5">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <p className="font-geist text-sm font-semibold text-kadu-text">Return Requested</p>
              </div>
              <p className="font-satoshi text-sm text-kadu-text">{order.returnRequest.reason}</p>
              <div className="mt-3 flex gap-2">
                <Link to="/returns" className="flex-1 rounded-lg bg-kadu-danger py-1.5 text-center font-satoshi text-xs text-white hover:opacity-90 transition-colors">
                  Review return →
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirm action dialog */}
      {confirmDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-kadu-surface p-6 shadow-xl">
            <h2 className="font-geist text-base font-semibold text-kadu-text">
              {confirmDialogOpen.action === "confirm" && "Confirm this order?"}
              {confirmDialogOpen.action === "preparing" && "Mark as Preparing?"}
              {confirmDialogOpen.action === "ready" && "Mark as Ready for Pickup?"}
            </h2>
            <p className="mt-2 font-satoshi text-sm text-kadu-gray">
              {confirmDialogOpen.action === "confirm" && "The contractor will be notified that you've accepted their order."}
              {confirmDialogOpen.action === "preparing" && "The contractor will be notified that their order is being prepared."}
              {confirmDialogOpen.action === "ready" && "The contractor will be notified to come pick up their order. Make sure items are ready."}
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setConfirmDialogOpen(null)}
                className="rounded-full border border-kadu-border px-4 py-2 font-satoshi text-sm text-kadu-text hover:bg-kadu-bg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => actionMutation.mutate(confirmDialogOpen.action)}
                disabled={actionMutation.isPending}
                className="rounded-full bg-kadu-navy px-5 py-2 font-satoshi text-sm font-medium text-white hover:bg-[#0d2050] disabled:opacity-60 transition-colors"
              >
                {actionMutation.isPending ? "Updating…" : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Verify Pickup modal */}
      {verifyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-kadu-surface p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-geist text-base font-semibold text-kadu-text">Verify Pickup</h2>
              <button onClick={() => setVerifyModalOpen(false)} className="text-kadu-gray hover:text-kadu-text">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="font-satoshi text-sm text-kadu-gray mb-4">
              Enter the pickup confirmation code shown by the contractor, or scan their QR code.
            </p>
            <input
              type="text"
              value={pickupCode}
              onChange={(e) => setPickupCode(e.target.value.toUpperCase())}
              placeholder="e.g. A7K3P9"
              maxLength={8}
              className="w-full rounded-xl border border-kadu-border bg-kadu-bg px-4 py-3 font-geist text-center text-lg tracking-widest text-kadu-text outline-none focus:border-kadu-navy"
            />

            {verifyPickupMutation.isError && (
              <p className="mt-2 font-satoshi text-sm text-kadu-danger">Invalid code. Please try again.</p>
            )}

            <p className="mt-3 font-satoshi text-xs text-kadu-gray">
              ⚠️ This confirmation is irreversible. Only confirm once the contractor has physically received the materials.
            </p>

            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setVerifyModalOpen(false)}
                className="rounded-full border border-kadu-border px-4 py-2 font-satoshi text-sm text-kadu-text hover:bg-kadu-bg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => verifyPickupMutation.mutate(pickupCode)}
                disabled={pickupCode.length < 4 || verifyPickupMutation.isPending}
                className="rounded-full bg-kadu-amber px-5 py-2 font-satoshi text-sm font-medium text-white hover:bg-amber-500 disabled:opacity-50 transition-colors"
              >
                {verifyPickupMutation.isPending ? "Verifying…" : "Verify & confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
