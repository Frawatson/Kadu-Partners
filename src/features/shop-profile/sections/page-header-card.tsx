/**
 * Page Header — Shop avatar + name + role pill + "Your shop is LIVE"
 * toggle. The toggle PATCHes /stores/:id { shopEnabled } so customers
 * see the change in the marketplace.
 */

import { CheckCircle2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { cn, getInitials } from "@/lib/utils";
import { useLocationStore } from "@/stores/location.store";
import type { AppError } from "@/types/api";
import type { PartnerProfile, ShopLocation } from "@/types/partner";

interface PageHeaderCardProps {
  store: ShopLocation;
  partner: PartnerProfile | null;
}

export function PageHeaderCard({ store, partner }: PageHeaderCardProps) {
  const queryClient = useQueryClient();
  const updateLocation = useLocationStore((s) => s.updateLocation);
  const isLive = store.shopEnabled !== false; // default to true if unset

  // Track the optimistic state separately from the server-truth `store`
  // prop so the toggle flips the instant the user clicks (rather than
  // after the PATCH round-trip). The mutation rolls back on error.
  const toggleMutation = useMutation({
    mutationFn: async (next: boolean) => {
      // Optimistically update the location store first — both this card
      // and the topbar dropdown read from there.
      updateLocation(store.id, { shopEnabled: next });
      const res = await apiClient.patch<ShopLocation>(`/stores/${store.id}`, {
        shopEnabled: next,
      });
      return res.data;
    },
    onSuccess: (updated) => {
      updateLocation(store.id, { shopEnabled: updated.shopEnabled });
      queryClient
        .invalidateQueries({ queryKey: ["store", store.id] })
        .catch(() => {
          /* invalidation is best-effort */
        });
    },
    onError: (err: AppError, attempted) => {
      // Roll back — the mutation tried to flip to `attempted`, so the
      // pre-click value is the inverse.
      updateLocation(store.id, { shopEnabled: !attempted });
      console.error("[shop-profile] toggle live failed:", err.message);
    },
  });

  const partnerInitials = getInitials(
    partner?.ownerName || store.name || "Shop",
  );

  return (
    <header className="flex h-[113px] w-full flex-col items-center justify-center gap-4 rounded-[8px] bg-white">
      <div className="flex w-full items-center justify-between">
        <div className="flex items-center gap-4">
          <div
            aria-hidden
            className="flex size-20 items-center justify-center rounded-full bg-kadu-navy/10 text-[26px] font-semibold text-kadu-navy"
          >
            {partnerInitials}
          </div>
          <div className="flex flex-col items-start justify-center">
            <div className="flex items-center gap-2">
              <h1 className="font-inter text-[24px] font-semibold tracking-[-0.72px] text-kadu-text">
                {store.name}
              </h1>
              <span className="flex items-center gap-1 rounded-[19px] bg-[#ffebd4] p-1">
                <CheckCircle2 aria-hidden className="size-4 text-[#ca730f]" />
                <span className="font-geist text-[12px] font-semibold tracking-[-0.12px] text-[#ca730f]">
                  {partner?.role === "MANAGER" ? "Manager" : "Partner"}
                </span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-inter text-[14px] font-medium leading-[30px] text-kadu-text">
            Your shop is {isLive ? "LIVE" : "OFFLINE"}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={isLive}
            aria-label={`Toggle shop live state — currently ${isLive ? "live" : "offline"}`}
            disabled={toggleMutation.isPending}
            onClick={() => toggleMutation.mutate(!isLive)}
            className={cn(
              "relative h-[35px] w-[58px] rounded-[67px] transition-colors",
              isLive ? "bg-[#e97007]" : "bg-[#d4d6d9]",
              toggleMutation.isPending && "cursor-not-allowed opacity-70",
            )}
          >
            <span
              className={cn(
                "absolute top-[4.5px] block size-[26px] rounded-full bg-white transition-all",
                isLive ? "left-[27px]" : "left-[5px]",
              )}
            />
          </button>
        </div>
      </div>
    </header>
  );
}
