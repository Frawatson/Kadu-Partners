/**
 * SettingsNav — left rail with the three Settings sub-routes.
 *
 * Renders as a navigation list. The active item highlights based on
 * the current route. On narrow viewports it collapses to a horizontal
 * tab strip so the rail doesn't crowd the form on phones.
 */

import { NavLink } from "react-router-dom";
import { Bell, Settings as SettingsIcon, Users } from "lucide-react";
import type { ComponentType } from "react";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  to: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

const NAV_ITEMS: readonly NavItem[] = [
  { label: "General", to: "/settings/general", icon: SettingsIcon },
  { label: "Team", to: "/settings/team", icon: Users },
  { label: "Notifications", to: "/settings/notifications", icon: Bell },
];

export function SettingsNav() {
  return (
    <nav
      aria-label="Settings"
      className="flex shrink-0 gap-1 overflow-x-auto md:w-[220px] md:flex-col md:overflow-visible"
    >
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end
          className={({ isActive }) =>
            cn(
              "inline-flex items-center gap-2 rounded-[8px] px-3 py-2",
              "font-geist text-[14px] font-medium transition-colors",
              "whitespace-nowrap",
              isActive
                ? "bg-kadu-navy/10 text-kadu-navy"
                : "text-kadu-description hover:bg-[#f6f7f9] hover:text-kadu-text",
            )
          }
        >
          <item.icon aria-hidden className="size-4" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
