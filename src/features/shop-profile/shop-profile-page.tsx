/**
 * Shop Profile — Figma 1080:1876.
 *
 * Single scrolling page: Page Header → Business Information →
 * Contact Information → Business Location → Business Hours →
 * Storefront Photos. Sections are separated by 1px hairlines.
 *
 * Source of truth is the active location from `useLocationStore`. Each
 * section that supports editing PATCHes /stores/:id; the location store
 * is updated optimistically on success so the rest of the app (topbar
 * label, dropdown) reflects the change without a refetch.
 */

import { Loader2, Store } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuthStore } from "@/stores/auth.store";
import {
  useActiveLocation,
  useLocationStore,
} from "@/stores/location.store";
import { BusinessHoursCard } from "./sections/business-hours-card";
import { BusinessInformationCard } from "./sections/business-information-card";
import { BusinessLocationCard } from "./sections/business-location-card";
import { ContactInformationCard } from "./sections/contact-information-card";
import { PageHeaderCard } from "./sections/page-header-card";
import { StorefrontPhotosCard } from "./sections/storefront-photos-card";

export function ShopProfilePage() {
  const partner = useAuthStore((s) => s.partner);
  const locations = useLocationStore((s) => s.locations);
  const store = useActiveLocation();

  // Newly-onboarded partner with no stores on file — show an empty
  // state pointing to the Add-Store wizard. Without this guard the
  // page would sit on "Loading shop…" forever (no fetch is in
  // flight; the location store really is empty).
  if (locations.length === 0) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 rounded-[12px] bg-white p-12 text-center">
        <span
          aria-hidden
          className="flex size-14 items-center justify-center rounded-full bg-kadu-navy/10 text-kadu-navy"
        >
          <Store className="size-6" />
        </span>
        <div className="flex max-w-[420px] flex-col gap-1">
          <h1 className="font-geist text-[18px] font-semibold text-kadu-text">
            No stores yet
          </h1>
          <p className="font-geist text-[14px] text-kadu-description">
            Add your first storefront so customers can browse your shop and
            contractors can request pickups.
          </p>
        </div>
        <Link
          to="/stores/new"
          className="inline-flex items-center justify-center rounded-full bg-kadu-navy px-5 py-2.5 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark"
        >
          Add your first store
        </Link>
      </div>
    );
  }

  if (!store) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[40vh] items-center justify-center text-kadu-description"
      >
        <Loader2 aria-hidden className="size-6 animate-spin" />
        <span className="ml-2 font-geist text-[14px]">Loading shop…</span>
      </div>
    );
  }

  // `key={store.id}` on each editable section forces a remount when the
  // user switches stores via the topbar dropdown — otherwise an
  // in-progress edit form would leak its local state across stores.
  return (
    <div className="flex flex-col gap-4">
      <PageHeaderCard key={`hdr-${store.id}`} store={store} partner={partner} />
      <Hairline />
      <BusinessInformationCard key={`biz-${store.id}`} store={store} />
      <ContactInformationCard key={`contact-${store.id}`} store={store} />
      <Hairline />
      <BusinessLocationCard key={`loc-${store.id}`} store={store} />
      <Hairline />
      <BusinessHoursCard key={`hours-${store.id}`} store={store} />
      <Hairline />
      <StorefrontPhotosCard key={`photos-${store.id}`} store={store} />
    </div>
  );
}

function Hairline() {
  return <hr aria-hidden className="border-t border-[#eeeff2]" />;
}
