/**
 * Settings shell — header + left sub-nav + outlet.
 *
 * `/settings` redirects to `/settings/general` (configured in routes).
 * The shell stays mounted across tab swaps so the rail doesn't flicker
 * between General / Team / Notifications.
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

      <div className="flex flex-col gap-6 md:flex-row md:items-start">
        <SettingsNav />
        <div className="min-w-0 flex-1">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
