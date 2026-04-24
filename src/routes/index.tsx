import { Routes, Route, Navigate } from "react-router-dom";
import { AuthLayout } from "@/layouts/auth-layout";
import { PartnersLayout } from "@/layouts/partners-layout";
import { RequireAuth } from "./require-auth";
import { LoginPage } from "@/features/auth/login-page";
import { ForgotPasswordPage } from "@/features/auth/forgot-password-page";
import { InviteAcceptPage } from "@/features/auth/invite-accept-page";
import { OnboardingWizard } from "@/features/auth/onboarding-wizard";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { OrdersPage } from "@/features/orders/orders-page";
import { OrderDetailPage } from "@/features/orders/order-detail-page";
import { CatalogPage } from "@/features/catalog/catalog-page";
import { ReturnsPage } from "@/features/returns/returns-page";
import { WalletPage } from "@/features/wallet/wallet-page";
import { SettingsPage } from "@/features/settings/settings-page";

export function AppRoutes() {
  return (
    <Routes>
      {/* ── Auth (no sidebar) ── */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/invite/:token" element={<InviteAcceptPage />} />
        <Route path="/onboarding" element={<OnboardingWizard />} />
      </Route>

      {/* ── Authenticated (sidebar + top bar) ── */}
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
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/returns" element={<ReturnsPage />} />
        <Route path="/wallet" element={<WalletPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
