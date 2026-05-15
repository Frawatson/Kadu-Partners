/**
 * Partners Layout — sidebar + top bar + content.
 * UI matches Figma design for Kadu Partners portal (frame 1080:711 dashboard).
 *
 * Topbar contains the store-switcher dropdown (left) plus notification
 * bell + avatar (right). The dropdown is implemented in
 * `./store-switcher.tsx` (PR-4C / S4.7).
 */

import { useState } from "react";
import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Wallet,
  Settings,
  Bell,
  LogOut,
  Star,
  User,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { PageErrorBoundary } from "@/components/page-error-boundary";
import { StoreSwitcher } from "./store-switcher";

// ─── Nav Config ──────────────────────────────────────────────────────────────

interface NavItem {
  label: string;
  path: string;
  icon: React.ElementType;
}

const navItems: NavItem[] = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "Orders", path: "/orders", icon: ShoppingCart },
  { label: "Catalog", path: "/catalog", icon: Package },
  { label: "Wallet", path: "/wallet", icon: Wallet },
  { label: "Shop Profile", path: "/shop-profile", icon: User },
  { label: "Locations", path: "/locations", icon: MapPin },
  { label: "Reviews", path: "/reviews", icon: Star },
  { label: "Settings", path: "/settings", icon: Settings },
];

// ─── Component ───────────────────────────────────────────────────────────────

export function PartnersLayout() {
  const partner = useAuthStore((s) => s.partner);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const location = useLocation();
  const [hoveredPath, setHoveredPath] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // Fallback shown by the topbar dropdown trigger when the location
  // store has no active store yet (pre-hydration or no stores).
  const fallbackStoreLabel = partner?.businessName || "Select a store";

  const partnerInitials = getInitials(
    partner?.ownerName || partner?.businessName || "",
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#F5F5F5]">
      {/* ── Sidebar ── */}
      <aside
        className={cn(
          "relative flex flex-col border-r border-[#E5E7EB] transition-all duration-200",
          collapsed ? "w-[64px]" : "w-[250px]",
        )}
        style={{ backgroundColor: "#ECECEC" }}
      >
        {/* Header */}
        <div
          className={cn(
            "flex items-center border-b border-[#E5E7EB] px-3 py-4",
            collapsed ? "justify-center" : "justify-between px-4",
          )}
        >
          {/* Logo + name — hidden when collapsed */}
          {!collapsed && (
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="/kadu-icon.svg"
                alt="Kadû"
                className="h-[34px] w-[34px] shrink-0 rounded-lg object-contain"
              />
              <div className="min-w-0">
                <p className="font-geist text-[14px] font-semibold text-kadu-text truncate">
                  Kadu Partners
                </p>
                <p className="font-geist text-[12px] text-kadu-description truncate">
                  {partner?.businessName || "My Shop"}
                </p>
              </div>
            </div>
          )}

          {/* Toggle button — always visible */}
          <button
            type="button"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed((v) => !v)}
            className="shrink-0 rounded-lg p-1.5 text-kadu-description transition-colors hover:bg-white hover:text-kadu-text"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-[18px] w-[18px]" />
            ) : (
              <PanelLeftClose className="h-[18px] w-[18px]" />
            )}
          </button>
        </div>

        {/* Navigation */}
        <nav
          className="flex-1 overflow-y-auto px-2 py-3"
          onMouseLeave={() => setHoveredPath(null)}
        >
          {/* Section header */}
          {!collapsed && (
            <p className="mb-2 px-2 font-geist text-[10px] font-medium uppercase tracking-widest text-kadu-gray">
              Operations
            </p>
          )}

          {/* Nav items */}
          <div className="space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.label}
                to={item.path}
                end={item.path === "/dashboard"}
                onMouseEnter={() => setHoveredPath(item.path)}
                className={({ isActive }) => {
                  const highlight = hoveredPath === item.path || isActive;
                  return cn(
                    "flex items-center gap-2 rounded-[58px] px-2 py-2 font-geist text-[14px] font-medium transition-colors",
                    collapsed && "justify-center",
                    highlight
                      ? "bg-white text-kadu-text"
                      : "text-kadu-description hover:bg-white/50",
                  );
                }}
              >
                {({ isActive }) => {
                  const highlight = hoveredPath === item.path || isActive;
                  return (
                    <>
                      <item.icon
                        className={cn(
                          "h-[24px] w-[24px] shrink-0",
                          highlight ? "text-kadu-text" : "text-kadu-description",
                        )}
                      />
                      {!collapsed && <span>{item.label}</span>}
                    </>
                  );
                }}
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Logout */}
        <div className="border-t border-[#E5E7EB] px-2 py-3">
          <button
            type="button"
            onClick={handleLogout}
            className={cn(
              "flex w-full items-center gap-2 rounded-[58px] px-2 py-2 font-geist text-[14px] font-medium text-kadu-description transition-colors hover:bg-white hover:text-kadu-text",
              collapsed && "justify-center",
            )}
          >
            <LogOut className="h-[24px] w-[24px] shrink-0" />
            {!collapsed && <span>Log out</span>}
          </button>
        </div>
      </aside>

      {/* ── Main Area ── */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="flex h-[72px] items-center justify-between bg-white p-4">
          <StoreSwitcher fallbackLabel={fallbackStoreLabel} />

          {/* Notifications + avatar */}
          <div className="flex items-center">
            <button
              type="button"
              className="flex size-10 items-center justify-center rounded-lg text-kadu-text transition-colors hover:bg-gray-50"
              aria-label="Notifications"
            >
              <Bell className="size-6" aria-hidden />
            </button>
            <button
              type="button"
              className="flex size-10 items-center justify-center rounded-lg transition-colors hover:bg-gray-50"
              aria-label="Profile menu"
            >
              <span className="flex size-6 items-center justify-center rounded-full bg-kadu-navy text-[10px] font-medium text-white">
                {partnerInitials}
              </span>
            </button>
          </div>
        </header>

        {/* Page Content
            bg matches the layout outer so the area below short pages
            (Shop Profile, Reviews, etc.) reads as the same gray
            chrome instead of an empty white slab. Pages render their
            own white cards on top. */}
        <main className="flex-1 overflow-y-auto bg-[#F5F5F5] p-6">
          <PageErrorBoundary pathname={location.pathname}>
            <Outlet />
          </PageErrorBoundary>
        </main>
      </div>
    </div>
  );
}
