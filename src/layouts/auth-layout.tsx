/**
 * Auth Layout — centered card on neutral background.
 * Used for: Login, Forgot Password, Invite Accept, Onboarding Wizard.
 */

import { Outlet } from "react-router-dom";

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-kadu-bg">
      {/* Top wordmark */}
      <header className="flex items-center px-8 py-5">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-md bg-kadu-navy" />
          <span className="font-geist text-[15px] font-semibold text-kadu-navy tracking-tight">
            Kadû Partners
          </span>
        </div>
      </header>

      {/* Centered content */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="pb-8 text-center">
        <p className="font-satoshi text-sm text-kadu-gray">
          © {new Date().getFullYear()} Kadû. All rights reserved.
        </p>
        <p className="mt-1 font-satoshi text-sm text-kadu-gray">
          <a href="#" className="underline underline-offset-4 hover:text-kadu-navy">
            Privacy Policy
          </a>
          {" · "}
          <a href="#" className="underline underline-offset-4 hover:text-kadu-navy">
            Terms of Service
          </a>
        </p>
      </footer>
    </div>
  );
}
