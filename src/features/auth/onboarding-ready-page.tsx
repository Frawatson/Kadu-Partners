/**
 * You're ready to start selling — final onboarding screen.
 *
 * Renders a celebratory illustration + a single CTA that drops the
 * partner into the dashboard. The partner's setupProgress already
 * reflects what's been completed; nothing else to mutate here.
 */

import { useNavigate } from "react-router-dom";
import { ClipboardCheck } from "lucide-react";
import { KaduPillButton } from "@/components/ui/kadu-pill-button";

export function OnboardingReadyPage() {
  const navigate = useNavigate();

  return (
    <div className="flex w-full max-w-[499px] flex-col items-center gap-[32px] text-center">
      <img
        src="/kadu-icon.svg"
        alt="Kadû"
        className="h-[53px] w-[53px] rounded-2xl object-contain"
      />

      <div className="relative flex size-[120px] items-center justify-center">
        <div
          aria-hidden
          className="absolute inset-0 rounded-full bg-[#fff1d6]"
        />
        <ClipboardCheck
          aria-hidden
          className="relative size-12 text-[#e97007]"
        />
      </div>

      <div className="flex flex-col items-center gap-[12px] w-[407px] max-w-full">
        <h1 className="font-geist text-[28px] font-bold leading-[34px] text-kadu-navy">
          You're ready to start selling{" "}
          <span aria-hidden>🎉</span>
        </h1>
        <p className="font-geist text-[16px] leading-[22px] text-kadu-gray">
          Your shop is now live. You can start receiving orders from customers
          and contractors.
        </p>
      </div>

      <KaduPillButton
        type="button"
        onClick={() => navigate("/dashboard", { replace: true })}
      >
        Go to dashboard
      </KaduPillButton>

      <p className="text-center font-geist text-[14px] leading-[20px] text-kadu-gray max-w-[407px]">
        By continuing, you're agreeing to our Customer Terms of Service,
        Privacy Policy, and Cookie Policy
      </p>
    </div>
  );
}
