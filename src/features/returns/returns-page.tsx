/**
 * Returns Page — view and action orders with return requests.
 *
 * IMPORTANT business rule:
 * Materials are non-refundable by default. Returns are exceptional —
 * each one must be manually reviewed and confirmed or rejected by the shop.
 *
 * Shows only orders with status RETURN_REQUESTED.
 * Actions: Confirm Return | Reject Return (each requires a reason note).
 */

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { RotateCcw, AlertTriangle } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { useLocationStore } from "@/stores/location.store";
import { formatCents } from "@/lib/money";
import { timeAgo, cn } from "@/lib/utils";
import type { MaterialsOrder } from "@/types/order";

interface ReturnsResponse {
  orders: MaterialsOrder[];
  total: number;
}

export function ReturnsPage() {
  const activeLocationId = useLocationStore((s) => s.activeLocationId);
  const qc = useQueryClient();

  const [actionModal, setActionModal] = useState<{
    orderId: string;
    type: "confirm" | "reject";
  } | null>(null);
  const [reason, setReason] = useState("");

  const { data, isLoading } = useQuery<ReturnsResponse>({
    queryKey: ["returns", activeLocationId],
    queryFn: async () => {
      const res = await apiClient.get<ReturnsResponse>("/partner/orders", {
        params: { locationId: activeLocationId, statuses: "RETURN_REQUESTED" },
      });
      return res.data;
    },
    enabled: !!activeLocationId,
  });

  const actionMutation = useMutation({
    mutationFn: async ({ orderId, type, note }: { orderId: string; type: "confirm" | "reject"; note: string }) => {
      const endpoint = type === "confirm"
        ? `/partner/orders/${orderId}/return-confirm`
        : `/partner/orders/${orderId}/return-reject`;
      await apiClient.post(endpoint, { note });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["returns"] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      setActionModal(null);
      setReason("");
    },
  });

  function handleSubmit() {
    if (!actionModal) return;
    actionMutation.mutate({ orderId: actionModal.orderId, type: actionModal.type, note: reason });
  }

  return (
    <div className="space-y-5 p-6">
      <div>
        <h1 className="font-geist text-xl font-semibold text-kadu-text">Returns</h1>
        <p className="mt-0.5 font-satoshi text-sm text-kadu-gray">
          Review return requests — materials are non-refundable by default.
        </p>
      </div>

      {/* Policy notice */}
      <div className="flex gap-3 rounded-xl bg-amber-50 border border-amber-200 p-4">
        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
        <div>
          <p className="font-satoshi text-sm font-medium text-amber-800">Returns are exceptional</p>
          <p className="mt-0.5 font-satoshi text-sm text-amber-700">
            All materials sales are final unless you approve a return. Only confirm returns for defective or incorrect items. Rejected returns are final.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-kadu-bg" />)}
        </div>
      ) : !data?.orders.length ? (
        <div className="flex flex-col items-center py-16">
          <RotateCcw className="h-10 w-10 text-kadu-gray/30" />
          <p className="mt-3 font-geist text-base font-medium text-kadu-text">No pending return requests</p>
          <p className="mt-1 font-satoshi text-sm text-kadu-gray">All return requests have been resolved.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.orders.map((order) => (
            <ReturnCard
              key={order.id}
              order={order}
              onConfirm={() => setActionModal({ orderId: order.id, type: "confirm" })}
              onReject={() => setActionModal({ orderId: order.id, type: "reject" })}
            />
          ))}
        </div>
      )}

      {/* Action modal */}
      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-kadu-surface p-6 shadow-xl">
            <h2 className="font-geist text-lg font-semibold text-kadu-text">
              {actionModal.type === "confirm" ? "Confirm Return" : "Reject Return"}
            </h2>
            <p className="mt-1 font-satoshi text-sm text-kadu-gray">
              {actionModal.type === "confirm"
                ? "This will mark the order as returned. This action is irreversible."
                : "The contractor will be notified that their return has been rejected."}
            </p>

            <div className="mt-4 space-y-1.5">
              <label className="font-satoshi text-sm font-medium text-kadu-text">
                {actionModal.type === "confirm" ? "Reason / notes" : "Rejection reason"}{" "}
                <span className="text-kadu-danger">*</span>
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                placeholder={actionModal.type === "confirm"
                  ? "e.g. Confirmed defective product, accepted return"
                  : "e.g. Items were used, not eligible for return"}
                className="w-full rounded-xl border border-kadu-border bg-kadu-bg px-4 py-2.5 font-satoshi text-sm text-kadu-text outline-none focus:border-kadu-navy resize-none"
              />
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => { setActionModal(null); setReason(""); }}
                className="rounded-full border border-kadu-border px-4 py-2 font-satoshi text-sm text-kadu-text hover:bg-kadu-bg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={!reason.trim() || actionMutation.isPending}
                className={cn(
                  "rounded-full px-5 py-2 font-satoshi text-sm font-medium text-white transition-colors disabled:opacity-50",
                  actionModal.type === "confirm"
                    ? "bg-kadu-success hover:opacity-90"
                    : "bg-kadu-danger hover:opacity-90",
                )}
              >
                {actionMutation.isPending
                  ? "Submitting…"
                  : actionModal.type === "confirm"
                    ? "Confirm return"
                    : "Reject return"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Return Card ──────────────────────────────────────────────────────────────

function ReturnCard({
  order,
  onConfirm,
  onReject,
}: {
  order: MaterialsOrder;
  onConfirm: () => void;
  onReject: () => void;
}) {
  return (
    <div className="rounded-2xl border border-orange-200 bg-orange-50 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link
            to={`/orders/${order.id}`}
            className="font-satoshi text-sm font-medium text-kadu-navy hover:underline"
          >
            {order.reference}
          </Link>
          <p className="mt-0.5 font-satoshi text-sm text-kadu-text">{order.contractor.name}</p>
          <p className="mt-0.5 font-satoshi text-xs text-kadu-gray">
            {order.lineItems.length} item{order.lineItems.length !== 1 ? "s" : ""} · {formatCents(order.baseTotal)} · requested {timeAgo(order.updatedAt)}
          </p>
          {order.returnRequest?.reason && (
            <p className="mt-2 rounded-lg bg-white border border-orange-200 px-3 py-2 font-satoshi text-xs text-kadu-text">
              <span className="font-medium">Reason:</span> {order.returnRequest.reason}
            </p>
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            onClick={onReject}
            className="rounded-full border border-kadu-border bg-kadu-surface px-3.5 py-1.5 font-satoshi text-sm text-kadu-danger hover:bg-red-50 transition-colors"
          >
            Reject
          </button>
          <button
            onClick={onConfirm}
            className="rounded-full bg-kadu-success px-3.5 py-1.5 font-satoshi text-sm font-medium text-white hover:opacity-90 transition-colors"
          >
            Accept return
          </button>
        </div>
      </div>
    </div>
  );
}
