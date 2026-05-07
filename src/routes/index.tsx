import { Routes, Route, Navigate } from "react-router-dom";
import { AuthLayout } from "@/layouts/auth-layout";
import { PartnersLayout } from "@/layouts/partners-layout";
import { RequireAuth } from "./require-auth";
import { LoginPage } from "@/features/auth/login-page";
import { ForgotPasswordPage } from "@/features/auth/forgot-password-page";
import { ResetPasswordPage } from "@/features/auth/reset-password-page";
import { InviteLandingPage } from "@/features/auth/invite-landing-page";
import { CreateAccountPage } from "@/features/auth/create-account-page";
import { OnboardingProfilePage } from "@/features/auth/onboarding-profile-page";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { OrdersPage } from "@/features/orders/orders-page";
import { CatalogPage } from "@/features/catalog/catalog-page";
import { WalletPage } from "@/features/wallet/wallet-page";
import { SettingsPage } from "@/features/settings/settings-page";
import { ReviewsPage } from "@/features/reviews/reviews-page";
import { ShopProfilePage } from "@/features/shop-profile/shop-profile-page";
import { LocationsPage } from "@/features/locations/locations-page";

export function AppRoutes() {
  return (
    <Routes>
      {/* ── Auth ── */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/invite/:token" element={<InviteLandingPage />} />
        <Route
          path="/invite/:token/create-password"
          element={<CreateAccountPage />}
        />
      </Route>

      {/* ── Authenticated — onboarding step (centered AuthLayout) ── */}
      <Route
        element={
          <RequireAuth>
            <AuthLayout />
          </RequireAuth>
        }
      >
        <Route
          path="/onboarding/profile"
          element={<OnboardingProfilePage />}
        />
      </Route>

      {/* ── Authenticated — main app (sidebar + topbar) ── */}
      <Route
        element={
          <RequireAuth>
            <PartnersLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/wallet" element={<WalletPage />} />
        <Route path="/shop-profile" element={<ShopProfilePage />} />
        <Route path="/locations" element={<LocationsPage />} />
        <Route path="/reviews" element={<ReviewsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
