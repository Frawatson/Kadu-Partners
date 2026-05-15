/**
 * Settings — General — Figma 1562:6601.
 *
 * Three stacked sections:
 *   1. Account Information (read/edit) — sourced from the partner
 *      profile in `useAuthStore`; PATCH /partner/profile on save.
 *   2. Security — "Change Password" link opens a KaduDialog with
 *      the current/new/confirm form (POST /auth/partner/password-change).
 *   3. Preferences (Language · Currency) — auto-saves on change
 *      via PATCH /settings/general with optimistic cache rewrite +
 *      rollback on error.
 */

import { AccountInformationCard } from "./components/account-information-card";
import { PreferencesCard } from "./components/preferences-card";
import { SecurityCard } from "./components/security-card";

export function SettingsGeneralPage() {
  return (
    <div className="flex flex-col gap-4">
      <AccountInformationCard />
      <SecurityCard />
      <PreferencesCard />
    </div>
  );
}
