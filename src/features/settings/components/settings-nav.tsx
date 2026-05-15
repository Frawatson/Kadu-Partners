/**
 * SettingsNav — horizontal tab strip across the top of the Settings
 * shell (Figma 1562:6601). Active tab gets a heavier label + a
 * 2-pixel underline; inactive tabs sit muted with a transparent
 * underline to keep the row height stable.
 */

import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  to: string;
}

const NAV_ITEMS: readonly NavItem[] = [
  { label: "General", to: "/settings/general" },
  { label: "Team", to: "/settings/team" },
  { label: "Notifications", to: "/settings/notifications" },
];

export function SettingsNav() {
  return (
    <nav
      aria-label="Settings"
      className="flex flex-wrap items-center gap-1 border-b border-[#eeeff2]"
    >
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end
          className={({ isActive }) =>
            cn(
              "inline-flex items-center px-4 py-2.5 font-inter text-[15px] font-medium transition-colors",
              "border-b-2 -mb-px",
              isActive
                ? "border-kadu-navy text-kadu-text"
                : "border-transparent text-kadu-description hover:text-kadu-text",
            )
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
