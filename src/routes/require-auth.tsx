import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "@/stores/auth.store";

const ONBOARDING_PATH = "/onboarding/profile";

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
  const onOnboardingPage = location.pathname === ONBOARDING_PATH;

  if (needsOnboarding && !onOnboardingPage) {
    return <Navigate to={ONBOARDING_PATH} replace />;
  }
  if (!needsOnboarding && onOnboardingPage) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
