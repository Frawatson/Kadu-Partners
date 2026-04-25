/**
 * Auth Layout — centered card on #ECECEC background.
 * Matches Figma login design (node 1080-481).
 */

import { Outlet } from "react-router-dom";

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-kadu-bg">
      {/* Centered content */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <Outlet />
      </main>
    </div>
  );
}
