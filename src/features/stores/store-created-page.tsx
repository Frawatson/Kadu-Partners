/**
 * Store Created — Figma 1394:13015.
 *
 * Terminal page after the wizard's final step submits successfully.
 * The wizard layout already cleared sessionStorage before navigating
 * here (`reset()` runs in the submit mutation's onSuccess). This page
 * just renders the celebratory card with a single CTA back to the
 * dashboard.
 */

import { useNavigate } from "react-router-dom";
import { KaduPillButton } from "@/components/ui/kadu-pill-button";

export function StoreCreatedPage() {
  const navigate = useNavigate();

  return (
    <div className="flex w-full max-w-[499px] flex-col items-center gap-12 rounded-card p-8">
      <div className="flex flex-col items-center gap-8">
        {/* Brand illustration — stub matches Invite Landing's placeholder. */}
        <div
          aria-hidden
          className="flex size-[193px] items-center justify-center rounded-card bg-kadu-white"
        >
          <img
            src="/kadu-icon.svg"
            alt=""
            className="size-[120px] opacity-80"
          />
        </div>
        <div className="flex flex-col items-center gap-5 text-center">
          <h1 className="font-geist text-[30px] font-bold leading-[36px] text-kadu-text">
            Store Created!
          </h1>
          <p className="font-geist text-[16px] leading-5 text-kadu-text">
            Your store has been successfully created.
          </p>
        </div>
      </div>
      <KaduPillButton
        type="button"
        onClick={() => navigate("/dashboard", { replace: true })}
      >
        Go to Dashboard
      </KaduPillButton>
    </div>
  );
}
