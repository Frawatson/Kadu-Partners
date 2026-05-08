/**
 * Withdraw — placeholder. Full implementation lands in PR-7C
 * (Figma 1394:12445 + 1394:12837 success state).
 */

import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

export function WithdrawPage() {
  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/wallet"
        className="inline-flex items-center gap-1 self-start font-geist text-[14px] font-medium text-kadu-description hover:text-kadu-text"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Back to Wallet
      </Link>
      <h1 className="font-geist text-[24px] font-semibold text-kadu-text">
        Request Withdrawal
      </h1>
      <div className="rounded-[8px] border border-dashed border-[#eeeff2] bg-[#fafafa] p-8 text-center font-geist text-[13px] text-kadu-description">
        Pick an amount + payout method here. Lands in PR-7C.
      </div>
    </div>
  );
}
