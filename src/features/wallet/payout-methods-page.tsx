/**
 * Payout Methods — placeholder. Full implementation lands in PR-7B
 * (Figma 1394:11538 + 1394:11957). Keeps the wallet header CTA from
 * being a dead link.
 */

import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

export function PayoutMethodsPage() {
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
        Payout Methods
      </h1>
      <div className="rounded-[8px] border border-dashed border-[#eeeff2] bg-[#fafafa] p-8 text-center font-geist text-[13px] text-kadu-description">
        Manage your Mobile Money / bank accounts here. Lands in PR-7B.
      </div>
    </div>
  );
}
