/**
 * Partners Layout — Collapsible sidebar + top bar + content area.
 *
 * Desktop (≥1024px): Fixed sidebar, collapse/expand toggle
 * Tablet/Mobile (<1024px): Sidebar hidden, hamburger opens drawer overlay
 *
 * The sidebar always shows the location switcher at the bottom.
 * The "Verify Pickup" quick-action is always reachable from the top bar.
 */

import { Component, useState } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  RotateCcw,
  Wallet,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  ChevronDown,
  ScanQrCode,
  MapPin,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { useLocationStore, useActiveLocation } from "@/stores/location.store";

// ─── Error Boundary ──────────────────────────────────────────────────────────

class PageErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; error: Error | null }
> {
  state: { hasError: boolean; error: Error | null } = { hasError: false, error: null };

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
          <h2 className="font-geist text-xl font-semibold text-[#292929]">Something went wrong</h2>
          <p className="font-satoshi text-sm text-kadu-gray">
            {this.state.error?.message ?? "An unexpected error occurred."}
          </p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="rounded-full bg-kadu-navy px-5 py-2 font-satoshi text-sm font-medium text-white hover:bg-[#0d2050]"
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Nav Items ───────────────────────────────────────────────────────────────

const navItems = [
  { label: "Dashboard",  path: "/dashboard",  icon: LayoutDashboard },
  { label: "Orders",     path: "/orders",     icon: ShoppingCart },
  { label: "Catalog",    path: "/catalog",    icon: Package },
  { label: "Returns",    path: "/returns",    icon: RotateCcw },
  { label: "Wallet",     path: "/wallet",     icon: Wallet },
  { label: "Settings",   path: "/settings",   icon: Settings },
] as const;

// ─── Layout ──────────────────────────────────────────────────────────────────

export function PartnersLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-kadu-bg">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCollapse={() => setCollapsed((c) => !c)}
        onMobileClose={() => setMobileOpen(false)}
      />

      {/* Main area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar onMobileMenuOpen={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-y-auto">
          <PageErrorBoundary>
            <Outlet />
          </PageErrorBoundary>
        </main>
      </div>
    </div>
  );
}

// ─── Sidebar ─────────────────────────────────────────────────────────────────

function Sidebar({
  collapsed,
  mobileOpen,
  onCollapse,
  onMobileClose,
}: {
  collapsed: boolean;
  mobileOpen: boolean;
  onCollapse: () => void;
  onMobileClose: () => void;
}) {
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const activeLocation = useActiveLocation();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <aside
      className={cn(
        // Base
        "flex flex-col bg-kadu-navy text-white transition-all duration-200 z-40",
        // Desktop sizing
        "hidden lg:flex",
        collapsed ? "lg:w-16" : "lg:w-60",
        // Mobile: full-height drawer overlay
        mobileOpen && "fixed inset-y-0 left-0 flex w-60 lg:relative lg:w-auto",
      )}
    >
      {/* Logo + collapse toggle */}
      <div className={cn("flex h-16 items-center px-4", collapsed ? "justify-center" : "justify-between")}>
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded bg-white/20" />
            <span className="font-geist text-[14px] font-semibold tracking-tight">Kadû Partners</span>
          </div>
        )}
        {collapsed && <div className="h-6 w-6 rounded bg-white/20" />}

        {/* Mobile close */}
        <button
          onClick={onMobileClose}
          className="rounded p-1 text-white/70 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Desktop collapse toggle */}
        <button
          onClick={onCollapse}
          className="hidden rounded p-1 text-white/70 hover:text-white lg:block"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Nav links */}
      <nav className="flex-1 space-y-1 px-2 py-3">
        {navItems.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-white/15 text-white"
                  : "text-white/70 hover:bg-white/10 hover:text-white",
                collapsed && "justify-center px-2",
              )
            }
            title={collapsed ? label : undefined}
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Location indicator */}
      {!collapsed && activeLocation && (
        <div className="mx-2 mb-2 rounded-lg bg-white/10 px-3 py-2">
          <div className="flex items-center gap-2 text-white/70">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate font-satoshi text-xs">{activeLocation.name}</span>
          </div>
        </div>
      )}

      {/* Logout */}
      <div className="px-2 pb-4">
        <button
          onClick={handleLogout}
          className={cn(
            "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white",
            collapsed && "justify-center px-2",
          )}
          title={collapsed ? "Sign out" : undefined}
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" />
          {!collapsed && <span>Sign out</span>}
        </button>
      </div>
    </aside>
  );
}

// ─── Top Bar ─────────────────────────────────────────────────────────────────

function TopBar({ onMobileMenuOpen }: { onMobileMenuOpen: () => void }) {
  const partner = useAuthStore((s) => s.partner);
  const activeLocation = useActiveLocation();
  const locations = useLocationStore((s) => s.locations);
  const switchLocation = useLocationStore((s) => s.switchLocation);
  const [locDropdown, setLocDropdown] = useState(false);

  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b border-kadu-border bg-kadu-surface px-4 lg:px-6">
      {/* Mobile hamburger */}
      <button
        onClick={onMobileMenuOpen}
        className="rounded p-1.5 text-kadu-gray hover:bg-kadu-bg lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Location switcher */}
      <div className="relative">
        <button
          onClick={() => setLocDropdown((o) => !o)}
          className="flex items-center gap-1.5 rounded-lg border border-kadu-border bg-kadu-bg px-3 py-1.5 font-satoshi text-sm text-kadu-text hover:border-kadu-navy/30 transition-colors"
        >
          <MapPin className="h-3.5 w-3.5 text-kadu-gray" />
          <span className="max-w-[140px] truncate">{activeLocation?.name ?? "Select location"}</span>
          <ChevronDown className="h-3.5 w-3.5 text-kadu-gray" />
        </button>

        {locDropdown && (
          <div className="absolute left-0 top-full z-20 mt-1 w-56 rounded-xl border border-kadu-border bg-kadu-surface py-1 shadow-lg">
            {locations.map((loc) => (
              <button
                key={loc.id}
                onClick={() => { switchLocation(loc.id); setLocDropdown(false); }}
                className={cn(
                  "flex w-full items-center gap-2 px-3 py-2 text-left font-satoshi text-sm hover:bg-kadu-bg",
                  activeLocation?.id === loc.id ? "text-kadu-navy font-medium" : "text-kadu-text",
                )}
              >
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{loc.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1" />

      {/* Verify Pickup quick-action */}
      <NavLink
        to="/orders?action=verify"
        className="hidden items-center gap-2 rounded-lg bg-kadu-amber px-3 py-1.5 font-satoshi text-sm font-medium text-white hover:bg-amber-500 transition-colors sm:flex"
      >
        <ScanQrCode className="h-4 w-4" />
        Verify Pickup
      </NavLink>

      {/* Notifications */}
      <button className="relative rounded-lg p-2 text-kadu-gray hover:bg-kadu-bg transition-colors">
        <Bell className="h-5 w-5" />
        {/* Notification dot — show when there are unread */}
        <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-kadu-danger" />
      </button>

      {/* Avatar / profile */}
      <div className="flex items-center gap-2 rounded-lg px-2 py-1.5">
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-kadu-navy text-white">
          <span className="font-geist text-xs font-semibold">
            {partner?.ownerName?.[0] ?? "P"}
          </span>
        </div>
        <span className="hidden font-satoshi text-sm text-kadu-text sm:block">
          {partner?.ownerName}
        </span>
      </div>
    </header>
  );
}
