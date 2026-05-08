import { useEffect, useRef } from "react";
import { BrowserRouter } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { AppRoutes } from "@/routes";
import { useAuthStore } from "@/stores/auth.store";
import { useLocationStore } from "@/stores/location.store";

export function App() {
  const isHydrating = useAuthStore((s) => s.isHydrating);
  const hydrate = useAuthStore((s) => s.hydrate);

  // Guard against React 19 StrictMode's double useEffect-invoke so we
  // don't fire two `/auth/partner/me` requests on mount.
  const hydrateOnce = useRef(false);
  useEffect(() => {
    if (hydrateOnce.current) return;
    hydrateOnce.current = true;
    // Restore the persisted active-location id from localStorage so the
    // topbar renders the right label before /me completes (audit H4).
    useLocationStore.getState().hydrate();
    void hydrate();
  }, [hydrate]);

  if (isHydrating) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label="Loading"
        className="flex h-screen items-center justify-center bg-kadu-bg"
      >
        <Loader2 aria-hidden className="size-8 animate-spin text-kadu-navy" />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
