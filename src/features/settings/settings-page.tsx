/**
 * Settings shell — header + horizontal tabs + outlet.
 *
 * `/settings` redirects to `/settings/general` (configured in routes).
 * The shell stays mounted across tab swaps so the tab strip doesn't
 * flicker between General / Team / Notifications.
 */

import { Outlet } from "react-router-dom";
import { SettingsNav } from "./components/settings-nav";

export function SettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-geist text-[24px] font-semibold text-kadu-text">
          Settings
        </h1>
        <p className="font-geist text-[14px] text-kadu-description">
          Manage your shop preferences, team, and notification channels.
        </p>
      </header>

      <SettingsNav />

      <Outlet />
    </div>
  );
}
