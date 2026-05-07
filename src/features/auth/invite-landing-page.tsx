/**
 * Invite Landing page — Figma 1529:8168.
 *
 * The screen is generic — no inviter name, no business name, no role
 * displayed. The :token URL param is forwarded to the next step where
 * the server validates it; we don't fetch on mount.
 *
 * NOTE(asset): the design uses a horizontal logo lockup + a 193×193 brand
 * illustration. Both are stubbed with /kadu-icon.svg until the real
 * exports land.
 */

import { useNavigate, useParams } from "react-router-dom";
import { KaduPillButton } from "@/components/ui/kadu-pill-button";

export function InviteLandingPage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();

  function handleStart() {
    if (!token) return;
    navigate(`/invite/${token}/create-password`);
  }

  return (
    <div className="flex w-full max-w-[499px] flex-col items-center gap-[40px]">
      {/* Top logo (stub for the horizontal lockup) */}
      <img
        src="/kadu-icon.svg"
        alt="Kadû"
        className="h-[53px] w-[53px] rounded-2xl object-contain"
      />

      {/* Brand illustration (stub) + heading */}
      <div className="flex flex-col items-center gap-[32px] w-full">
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

        <div className="flex flex-col items-center gap-[20px] text-center">
          <h1 className="font-geist text-[30px] font-bold leading-[36px] text-kadu-navy">
            You've been invited to join Kadû Partners
          </h1>
          <p className="font-geist text-[16px] leading-[20px] text-kadu-gray">
            Start selling tools & materials for real service jobs
          </p>
        </div>
      </div>

      {/* CTA */}
      <KaduPillButton
        type="button"
        onClick={handleStart}
        disabled={!token}
      >
        Join Kadu Partners
      </KaduPillButton>

      {/* Footer */}
      <p className="text-center font-geist text-[14px] leading-[20px] text-kadu-gray">
        By continuing, you're agreeing to our Customer Terms of Service,
        Privacy Policy, and Cookie Policy
      </p>
    </div>
  );
}
