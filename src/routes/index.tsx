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
import { OnboardingBusinessPage } from "@/features/auth/onboarding-business-page";
import { OnboardingReadyPage } from "@/features/auth/onboarding-ready-page";
import { WizardLayout } from "@/features/stores/wizard/wizard-layout";
import { Step1DetailsPage } from "@/features/stores/wizard/step-1-details";
import { Step2ContactPage } from "@/features/stores/wizard/step-2-contact";
import { Step3LocationsPage } from "@/features/stores/wizard/step-3-locations";
import { Step4HoursPage } from "@/features/stores/wizard/step-4-hours";
import { Step5PhotosPage } from "@/features/stores/wizard/step-5-photos";
import { StoreCreatedPage } from "@/features/stores/store-created-page";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { OrdersPage } from "@/features/orders/orders-page";
import { OrderDetailPage } from "@/features/orders/order-detail-page";
import { OrderRemovalRequestPage } from "@/features/orders/order-removal-request-page";
import { CatalogPage } from "@/features/catalog/catalog-page";
import { WalletPage } from "@/features/wallet/wallet-page";
import { PayoutMethodsPage } from "@/features/wallet/payout-methods-page";
import { WithdrawPage } from "@/features/wallet/withdraw-page";
import { SettingsPage } from "@/features/settings/settings-page";
import { SettingsGeneralPage } from "@/features/settings/settings-general-page";
import { SettingsTeamPage } from "@/features/settings/settings-team-page";
import { SettingsNotificationsPage } from "@/features/settings/settings-notifications-page";
import { ReviewsPage } from "@/features/reviews/reviews-page";
import { ShopProfilePage } from "@/features/shop-profile/shop-profile-page";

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
        <Route
          path="/onboarding/business"
          element={<OnboardingBusinessPage />}
        />
        <Route
          path="/onboarding/ready"
          element={<OnboardingReadyPage />}
        />
        <Route
          path="/stores/new/success"
          element={<StoreCreatedPage />}
        />
      </Route>

      {/* ── Authenticated — Add Store wizard (own shell, no sidebar) ── */}
      <Route
        element={
          <RequireAuth>
            <WizardLayout />
          </RequireAuth>
        }
      >
        <Route
          path="/stores/new"
          element={<Navigate to="/stores/new/step-1" replace />}
        />
        <Route path="/stores/new/step-1" element={<Step1DetailsPage />} />
        <Route path="/stores/new/step-2" element={<Step2ContactPage />} />
        <Route path="/stores/new/step-3" element={<Step3LocationsPage />} />
        <Route path="/stores/new/step-4" element={<Step4HoursPage />} />
        <Route path="/stores/new/step-5" element={<Step5PhotosPage />} />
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
        <Route path="/orders/:id" element={<OrderDetailPage />} />
        <Route
          path="/orders/:id/removal"
          element={<OrderRemovalRequestPage />}
        />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/wallet" element={<WalletPage />} />
        <Route
          path="/wallet/payout-methods"
          element={<PayoutMethodsPage />}
        />
        <Route path="/wallet/withdraw" element={<WithdrawPage />} />
        <Route path="/shop-profile" element={<ShopProfilePage />} />
        {/* /locations has no dedicated page in the design — the topbar
            dropdown is the only multi-store UI. Redirect to Shop Profile. */}
        <Route
          path="/locations"
          element={<Navigate to="/shop-profile" replace />}
        />
        <Route path="/reviews" element={<ReviewsPage />} />
        <Route path="/settings" element={<SettingsPage />}>
          <Route index element={<Navigate to="/settings/general" replace />} />
          <Route path="general" element={<SettingsGeneralPage />} />
          <Route path="team" element={<SettingsTeamPage />} />
          <Route
            path="notifications"
            element={<SettingsNotificationsPage />}
          />
        </Route>
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
