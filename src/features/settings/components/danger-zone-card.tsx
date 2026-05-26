/**
 * DangerZoneCard — irreversible account actions.
 *
 * Currently exposes "Delete Business" — calls `DELETE /partner/account`
 * with a type-to-confirm body, then logs the user out and routes to
 * `/login`. The seeded demo partner is rejected server-side (403
 * DEMO_PARTNER_PROTECTED); the rejection surfaces inline.
 *
 * Built directly on the KaduDialog primitives instead of
 * `KaduConfirmDialog` because the convenience wrapper has no way to
 * externally disable the confirm button while waiting for the
 * type-to-confirm input to match.
 */

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import {
  KaduDialog,
  KaduDialogContent,
  KaduDialogDescription,
  KaduDialogFooter,
  KaduDialogHeader,
  KaduDialogTitle,
} from "@/components/ui/kadu-dialog";
import { KaduPillInput } from "@/components/ui/kadu-pill-input";
import { useAuthStore } from "@/stores/auth.store";
import { useLocationStore } from "@/stores/location.store";
import { cn } from "@/lib/utils";
import type { AppError } from "@/types/api";

export function DangerZoneCard() {
  const partner = useAuthStore((s) => s.partner);
  const logout = useAuthStore((s) => s.logout);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      await apiClient.delete("/partner/account", {
        data: { confirmName: confirmText.trim() },
      });
    },
    onSuccess: () => {
      // Drop every cached query — none of it belongs to anyone now.
      queryClient.clear();
      // Wipe the location store before tearing down auth so the brief
      // moment between logout and redirect doesn't flash other-partner
      // location data via a stale Zustand subscription.
      useLocationStore.setState({ locations: [], activeLocationId: null });
      logout();
      navigate("/login", { replace: true });
    },
    onError: (err: AppError) => {
      setError(err.message || "Couldn't delete your account. Please try again.");
    },
  });

  if (!partner) return null;

  const businessName = partner.businessName.trim();
  const matches = confirmText.trim() === businessName && businessName.length > 0;
  const canConfirm = matches && !mutation.isPending;

  const reset = () => {
    setConfirmText("");
    setError(null);
    mutation.reset();
  };

  const handleOpenChange = (next: boolean) => {
    if (mutation.isPending) return;
    setOpen(next);
    if (!next) reset();
  };

  return (
    <>
      <section className="flex flex-col gap-4 rounded-[12px] border border-[#fde3e3] bg-[#fff5f5] p-6">
        <header className="flex items-center gap-2">
          <span aria-hidden className="text-kadu-danger">
            <AlertTriangle className="size-5" />
          </span>
          <h2 className="flex-1 font-inter text-[16px] font-semibold text-kadu-text">
            Danger Zone
          </h2>
        </header>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <p className="font-geist text-[14px] font-medium text-kadu-text">
              Delete Business
            </p>
            <p className="font-geist text-[13px] text-kadu-description">
              Permanently removes your account, all storefronts, catalog
              items, payout methods, and history. This cannot be undone.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-[8px] border border-kadu-danger bg-white px-4 py-2 font-geist text-[14px] font-medium text-kadu-danger transition-colors hover:bg-kadu-danger hover:text-white sm:self-auto"
          >
            <Trash2 aria-hidden className="size-4" />
            Delete Business
          </button>
        </div>
      </section>

      <KaduDialog open={open} onOpenChange={handleOpenChange}>
        <KaduDialogContent size="md" showCloseButton={false}>
          <KaduDialogHeader>
            <KaduDialogTitle>Delete this business?</KaduDialogTitle>
            <KaduDialogDescription>
              This permanently removes <strong>{businessName}</strong>, all
              storefronts, products, payout methods, and history from the
              platform. You can't recover any of it later.
            </KaduDialogDescription>
          </KaduDialogHeader>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="confirm-business-name"
              className="font-geist text-[13px] font-medium text-kadu-text"
            >
              Type{" "}
              <span className="font-semibold text-kadu-text">
                {businessName}
              </span>{" "}
              to confirm.
            </label>
            <KaduPillInput
              id="confirm-business-name"
              value={confirmText}
              onValueChange={(v) => {
                setConfirmText(v);
                if (error) setError(null);
              }}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder={businessName}
              hasError={!!error}
            />
            {error && (
              <p
                role="alert"
                className="font-geist text-[12px] text-kadu-danger"
              >
                {error}
              </p>
            )}
          </div>

          <KaduDialogFooter>
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              disabled={mutation.isPending}
              className={cn(
                "rounded-full border border-[#eeeff2] bg-white px-5 py-2",
                "font-geist text-[14px] font-medium text-kadu-text",
                "transition-colors hover:bg-[#f6f7f9]",
                "disabled:cursor-not-allowed disabled:opacity-60",
              )}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => mutation.mutate()}
              disabled={!canConfirm}
              className={cn(
                "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2",
                "bg-kadu-danger font-geist text-[14px] font-medium text-white",
                "transition-colors hover:bg-[#b91c1c]",
                "disabled:cursor-not-allowed disabled:opacity-60",
              )}
            >
              {mutation.isPending && (
                <Loader2 aria-hidden className="size-4 animate-spin" />
              )}
              {mutation.isPending ? "Deleting…" : "Delete forever"}
            </button>
          </KaduDialogFooter>
        </KaduDialogContent>
      </KaduDialog>
    </>
  );
}
