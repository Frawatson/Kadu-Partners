import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "@/stores/auth.store";

/** First onboarding step — partner with `profileComplete === false`
 *  gets bounced here if they try to reach any other page. */
const ONBOARDING_ENTRY = "/onboarding/profile";

/** All onboarding steps. A partner who has completed step 1 may still
 *  legitimately be navigating through steps 2 (business) + 3 (ready),
 *  so we treat the whole `/onboarding/*` namespace as "in flight". */
const ONBOARDING_PATHS: readonly string[] = [
  "/onboarding/profile",
  "/onboarding/business",
  "/onboarding/ready",
];

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const partner = useAuthStore((s) => s.partner);
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Onboarding gate: profileComplete === false specifically (not absent).
  // Newly-invited partners have it false; fully-onboarded partners have it
  // true. A null/undefined partner falls through (we can't know; render
  // children and let the page handle it).
  const needsOnboarding = partner?.setupProgress?.profileComplete === false;
  const onOnboardingPath = ONBOARDING_PATHS.includes(location.pathname);

  if (needsOnboarding && !onOnboardingPath) {
    return <Navigate to={ONBOARDING_ENTRY} replace />;
  }

  return <>{children}</>;
}
