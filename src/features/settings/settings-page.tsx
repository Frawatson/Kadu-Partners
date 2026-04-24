/**
 * Settings Page — partner business profile and shop management.
 *
 * Sections:
 * - Business Profile (name, phone, type)
 * - Location Settings (address, hours)
 * - Shop Toggle (enable/disable — blocked if pending orders exist)
 * - Payout Method
 * - Team Members (list only — invite flow in admin)
 * - Danger Zone (contact support)
 */

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Settings as SettingsIcon, Store, MapPin, Wallet, Users, AlertTriangle, ToggleLeft, ToggleRight, Loader2 } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { useLocationStore, useActiveLocation } from "@/stores/location.store";
import { cn } from "@/lib/utils";

export function SettingsPage() {
  const [activeSection, setActiveSection] = useState<string>("profile");
  const partner = useAuthStore((s) => s.partner);
  const activeLocation = useActiveLocation();

  const SECTIONS = [
    { id: "profile", label: "Business Profile", icon: Store },
    { id: "location", label: "Location & Hours", icon: MapPin },
    { id: "shop", label: "Shop Status", icon: ToggleRight },
    { id: "payout", label: "Payout Method", icon: Wallet },
    { id: "team", label: "Team Members", icon: Users },
  ] as const;

  return (
    <div className="flex min-h-full">
      {/* Sidebar */}
      <aside className="hidden w-56 shrink-0 border-r border-kadu-border bg-kadu-surface p-4 lg:block">
        <p className="mb-3 px-3 font-satoshi text-xs font-medium uppercase tracking-wider text-kadu-gray">
          Settings
        </p>
        <nav className="space-y-0.5">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveSection(id)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 font-satoshi text-sm transition-colors",
                activeSection === id
                  ? "bg-kadu-navy text-white"
                  : "text-kadu-gray hover:bg-kadu-bg hover:text-kadu-text",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>
      </aside>

      {/* Content */}
      <div className="flex-1 p-6 space-y-6">
        {/* Mobile section tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
          {SECTIONS.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setActiveSection(id)}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 font-satoshi text-sm transition-colors",
                activeSection === id
                  ? "border-kadu-navy bg-kadu-navy text-white"
                  : "border-kadu-border text-kadu-gray",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {activeSection === "profile" && partner && (
          <ProfileSection />
        )}
        {activeSection === "location" && activeLocation && (
          <LocationSection />
        )}
        {activeSection === "shop" && (
          <ShopStatusSection />
        )}
        {activeSection === "payout" && (
          <PayoutSection />
        )}
        {activeSection === "team" && (
          <TeamSection />
        )}
      </div>
    </div>
  );
}

// ─── Profile Section ──────────────────────────────────────────────────────────

function ProfileSection() {
  const partner = useAuthStore((s) => s.partner);
  const updatePartner = useAuthStore((s) => s.updatePartner);
  const qc = useQueryClient();

  const [businessName, setBusinessName] = useState(partner?.businessName ?? "");
  const [businessPhone, setBusinessPhone] = useState(partner?.businessPhone ?? "");
  const [saved, setSaved] = useState(false);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.patch("/partner/profile", { businessName, businessPhone });
      return res.data;
    },
    onSuccess: (data) => {
      updatePartner(data);
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    },
  });

  return (
    <div className="max-w-lg space-y-5">
      <div>
        <h2 className="font-geist text-lg font-semibold text-kadu-text">Business Profile</h2>
        <p className="mt-0.5 font-satoshi text-sm text-kadu-gray">
          This information is shown to contractors browsing the marketplace.
        </p>
      </div>

      <div className="rounded-2xl border border-kadu-border bg-kadu-surface p-5 space-y-4">
        <Field label="Business name">
          <input
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            className="w-full rounded-xl border border-kadu-border bg-kadu-bg px-4 py-2.5 font-satoshi text-sm text-kadu-text outline-none focus:border-kadu-navy transition-colors"
          />
        </Field>
        <Field label="Business phone number">
          <input
            value={businessPhone}
            onChange={(e) => setBusinessPhone(e.target.value)}
            type="tel"
            className="w-full rounded-xl border border-kadu-border bg-kadu-bg px-4 py-2.5 font-satoshi text-sm text-kadu-text outline-none focus:border-kadu-navy transition-colors"
          />
        </Field>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          className="flex items-center gap-2 rounded-full bg-kadu-navy px-5 py-2.5 font-satoshi text-sm font-medium text-white hover:bg-[#0d2050] disabled:opacity-60 transition-colors"
        >
          {saveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {saved ? "Saved ✓" : "Save changes"}
        </button>
      </div>
    </div>
  );
}

// ─── Location Section ─────────────────────────────────────────────────────────

function LocationSection() {
  const activeLocation = useActiveLocation();
  if (!activeLocation) return null;

  return (
    <div className="max-w-lg space-y-5">
      <div>
        <h2 className="font-geist text-lg font-semibold text-kadu-text">Location & Hours</h2>
        <p className="mt-0.5 font-satoshi text-sm text-kadu-gray">
          {activeLocation.name}
        </p>
      </div>

      <div className="rounded-2xl border border-kadu-border bg-kadu-surface p-5 space-y-3">
        <div>
          <p className="font-satoshi text-xs text-kadu-gray uppercase tracking-wide mb-1">Address</p>
          <p className="font-satoshi text-sm text-kadu-text">
            {activeLocation.address.line1}
            {activeLocation.address.line2 ? `, ${activeLocation.address.line2}` : ""}
          </p>
          <p className="font-satoshi text-sm text-kadu-text">
            {activeLocation.address.city}, {activeLocation.address.country}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-kadu-border bg-kadu-surface p-5 space-y-3">
        <p className="font-satoshi text-xs text-kadu-gray uppercase tracking-wide">Hours of Operation</p>
        {activeLocation.hours.map((h) => (
          <div key={h.day} className="flex justify-between font-satoshi text-sm">
            <span className="text-kadu-gray w-24">{h.day}</span>
            <span className="text-kadu-text">
              {h.open ? `${h.openTime} – ${h.closeTime}` : "Closed"}
            </span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 rounded-xl bg-blue-50 border border-blue-100 px-4 py-3">
        <SettingsIcon className="h-4 w-4 text-kadu-navy shrink-0" />
        <p className="font-satoshi text-sm text-kadu-text">
          To update your address or hours, contact{" "}
          <a href="mailto:partners@kadu.app" className="text-kadu-navy hover:underline">partners@kadu.app</a>.
          Location changes require admin review.
        </p>
      </div>
    </div>
  );
}

// ─── Shop Status Section ──────────────────────────────────────────────────────

function ShopStatusSection() {
  const partner = useAuthStore((s) => s.partner);
  const updatePartner = useAuthStore((s) => s.updatePartner);
  const activeLocationId = useLocationStore((s) => s.activeLocationId);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const { data: pendingCount } = useQuery<{ count: number }>({
    queryKey: ["orders-pending-count", activeLocationId],
    queryFn: async () => {
      const res = await apiClient.get<{ count: number }>("/partner/orders/pending-count", {
        params: { locationId: activeLocationId },
      });
      return res.data;
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (enabled: boolean) => {
      const res = await apiClient.patch("/partner/shop/toggle", { enabled });
      return res.data;
    },
    onSuccess: (data) => {
      updatePartner(data);
      setConfirmOpen(false);
    },
  });

  const shopEnabled = partner?.shopEnabled ?? false;
  const hasPendingOrders = (pendingCount?.count ?? 0) > 0;
  const canDisable = !hasPendingOrders;

  return (
    <div className="max-w-lg space-y-5">
      <div>
        <h2 className="font-geist text-lg font-semibold text-kadu-text">Shop Status</h2>
        <p className="mt-0.5 font-satoshi text-sm text-kadu-gray">
          Control whether contractors can place new orders with your shop.
        </p>
      </div>

      <div className="rounded-2xl border border-kadu-border bg-kadu-surface p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-satoshi text-sm font-medium text-kadu-text">
              Shop is {shopEnabled ? "Open" : "Closed"}
            </p>
            <p className="mt-0.5 font-satoshi text-sm text-kadu-gray">
              {shopEnabled
                ? "Contractors can find and order from your shop."
                : "Your shop is hidden from the marketplace."}
            </p>
          </div>
          <button
            onClick={() => {
              if (shopEnabled && !canDisable) return;
              setConfirmOpen(true);
            }}
            disabled={shopEnabled && !canDisable}
            className="shrink-0"
            title={shopEnabled && !canDisable ? "Cannot disable — pending orders exist" : undefined}
          >
            {shopEnabled ? (
              <ToggleRight className="h-8 w-8 text-kadu-success" />
            ) : (
              <ToggleLeft className="h-8 w-8 text-kadu-gray" />
            )}
          </button>
        </div>

        {/* Pending orders block notice */}
        {shopEnabled && !canDisable && (
          <div className="mt-4 flex gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
            <p className="font-satoshi text-sm text-amber-700">
              You have {pendingCount?.count} active order{pendingCount?.count !== 1 ? "s" : ""}. Fulfill them before disabling your shop.
            </p>
          </div>
        )}
      </div>

      {/* Confirm toggle dialog */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-kadu-surface p-6 shadow-xl">
            <h2 className="font-geist text-base font-semibold text-kadu-text">
              {shopEnabled ? "Disable your shop?" : "Enable your shop?"}
            </h2>
            <p className="mt-2 font-satoshi text-sm text-kadu-gray">
              {shopEnabled
                ? "Contractors will no longer be able to place new orders. Existing orders are not affected."
                : "Your shop will become visible on the Kadû marketplace and contractors can place orders."}
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setConfirmOpen(false)}
                className="rounded-full border border-kadu-border px-4 py-2 font-satoshi text-sm text-kadu-text hover:bg-kadu-bg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => toggleMutation.mutate(!shopEnabled)}
                disabled={toggleMutation.isPending}
                className={cn(
                  "rounded-full px-5 py-2 font-satoshi text-sm font-medium text-white transition-colors disabled:opacity-60",
                  shopEnabled ? "bg-kadu-danger" : "bg-kadu-success",
                )}
              >
                {toggleMutation.isPending ? "Updating…" : shopEnabled ? "Disable shop" : "Enable shop"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Payout Section ───────────────────────────────────────────────────────────

function PayoutSection() {
  const { data, isLoading } = useQuery({
    queryKey: ["payout-methods"],
    queryFn: async () => {
      const res = await apiClient.get("/partner/wallet/payout-methods");
      return res.data;
    },
  });

  return (
    <div className="max-w-lg space-y-5">
      <div>
        <h2 className="font-geist text-lg font-semibold text-kadu-text">Payout Method</h2>
        <p className="mt-0.5 font-satoshi text-sm text-kadu-gray">
          How Kadû sends your earnings.
        </p>
      </div>

      {isLoading ? (
        <div className="h-24 animate-pulse rounded-2xl bg-kadu-bg" />
      ) : (
        <div className="rounded-2xl border border-kadu-border bg-kadu-surface p-5">
          {data?.primary ? (
            <div className="flex items-center justify-between">
              <div>
                <p className="font-satoshi text-sm font-medium text-kadu-text">
                  {data.primary.type === "MOBILE_MONEY"
                    ? `${data.primary.provider} MoMo`
                    : `${data.primary.bankName} Bank Transfer`}
                </p>
                <p className="mt-0.5 font-satoshi text-sm text-kadu-gray">
                  {data.primary.type === "MOBILE_MONEY"
                    ? data.primary.phone
                    : `•••• ${(data.primary.accountNumber as string).slice(-4)}`}
                </p>
              </div>
              <button className="font-satoshi text-sm text-kadu-navy hover:underline">Update</button>
            </div>
          ) : (
            <p className="font-satoshi text-sm text-kadu-gray">No payout method set. Add one to receive payments.</p>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Team Section ─────────────────────────────────────────────────────────────

function TeamSection() {
  const partner = useAuthStore((s) => s.partner);

  return (
    <div className="max-w-lg space-y-5">
      <div>
        <h2 className="font-geist text-lg font-semibold text-kadu-text">Team Members</h2>
        <p className="mt-0.5 font-satoshi text-sm text-kadu-gray">
          Staff who have access to this Kadû Partners account.
        </p>
      </div>

      <div className="rounded-2xl border border-kadu-border bg-kadu-surface">
        {partner?.email && (
          <div className="flex items-center gap-3 px-5 py-3.5 border-b border-kadu-border last:border-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-kadu-navy text-white font-geist text-sm font-semibold">
              {partner.ownerName?.[0] ?? "?"}
            </div>
            <div className="flex-1">
              <p className="font-satoshi text-sm text-kadu-text">{partner.ownerName}</p>
              <p className="font-satoshi text-xs text-kadu-gray">{partner.email}</p>
            </div>
            <span className="rounded-full bg-kadu-bg px-2.5 py-1 font-satoshi text-xs text-kadu-gray">Owner</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 rounded-xl bg-blue-50 border border-blue-100 px-4 py-3">
        <Users className="h-4 w-4 text-kadu-navy shrink-0" />
        <p className="font-satoshi text-sm text-kadu-text">
          To invite staff members, contact{" "}
          <a href="mailto:partners@kadu.app" className="text-kadu-navy hover:underline">partners@kadu.app</a>.
          Self-serve team invites are coming soon.
        </p>
      </div>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="font-satoshi text-sm font-medium text-kadu-text">{label}</label>
      {children}
    </div>
  );
}
