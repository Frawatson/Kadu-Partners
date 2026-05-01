/**
 * Partners Layout — sidebar + top bar + content.
 * UI matches Figma design for Kadu Partners portal.
 */

import { Component, useState } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Wallet,
  Settings,
  Search,
  Bell,
  LogOut,
  MapPin,
  Star,
  User,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";

// ─── Error Boundary ──────────────────────────────────────────────────────────

class PageErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; error: Error | null }
> {
  state = { hasError: false, error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[PageErrorBoundary]", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center gap-4 py-24">
          <h2 className="font-geist text-[20px] font-semibold text-[#292929]">
            Something went wrong
          </h2>
          <p className="font-geist text-[14px] text-[#6B7280]">
            {this.state.error?.message ?? "An unexpected error occurred."}
          </p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="cursor-pointer rounded-full bg-[#01132B] px-5 py-2 font-geist text-[14px] font-medium text-white hover:bg-[#0a2240]"
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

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
                <p className="font-geist text-[14px] font-semibold text-[#292929] truncate">
                  Kadu Partners
                </p>
                <p className="font-geist text-[12px] text-[#7A7A7A] truncate">
                  {partner?.businessName ?? "My Shop"}
                </p>
              </div>
            </div>
          )}

          {/* Toggle button — always visible */}
          <button
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed((v) => !v)}
            className="shrink-0 rounded-lg p-1.5 text-[#7A7A7A] transition-colors hover:bg-white hover:text-[#292929]"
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
            <p className="mb-2 px-2 font-geist text-[10px] font-medium uppercase tracking-widest text-[#686B6A]">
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
                      ? "bg-white text-[#292929]"
                      : "text-[#7A7A7A] hover:bg-white/50",
                  );
                }}
              >
                {({ isActive }) => {
                  const highlight = hoveredPath === item.path || isActive;
                  return (
                    <>
                      <item.icon
                        className="h-[24px] w-[24px] shrink-0"
                        color={highlight ? "#292929" : "#7A7A7A"}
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
            onClick={handleLogout}
            className={cn(
              "flex w-full items-center gap-2 rounded-[58px] px-2 py-2 font-geist text-[14px] font-medium text-[#7A7A7A] transition-colors hover:bg-white hover:text-[#292929]",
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
        <header className="flex h-14 items-center justify-between border-b border-[#E5E7EB] bg-white px-6">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search orders, items, customers"
              className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-gray-50 pl-10 pr-4 text-sm text-gray-700 placeholder:text-gray-400 focus:border-[#01132B] focus:outline-none focus:ring-1 focus:ring-[#01132B]"
            />
          </div>

          <div className="flex items-center gap-4">
            <button className="relative rounded-lg p-2 text-gray-500 hover:bg-gray-50 hover:text-gray-700">
              <Bell className="h-5 w-5" />
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#EF4444]" />
            </button>

            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#01132B] text-xs font-medium text-white">
              {partner?.businessName?.[0] ?? "P"}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <PageErrorBoundary key={location.pathname}>
            <Outlet />
          </PageErrorBoundary>
        </main>
      </div>
    </div>
  );
}
