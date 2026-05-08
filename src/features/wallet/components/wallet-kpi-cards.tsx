/**
 * Wallet KPI cards — Figma 1258:19529 top row.
 *
 * Three cards in a responsive grid:
 *   - AVAILABLE BALANCE  (large + "Withdraw Now" link in orange)
 *   - PENDING BALANCE    ("In progress orders" subtitle)
 *   - TOTAL EARNED       ("All Time" subtitle)
 *
 * The available card's link routes to /wallet/withdraw with the current
 * balance pre-encoded so the withdraw form can default to "withdraw
 * everything" if the partner wants.
 */

import { CircleDollarSign } from "lucide-react";
import { Link } from "react-router-dom";
import { formatCents, localeForCountry } from "@/lib/money";

interface WalletKpiCardsProps {
  availableBalance: number;
  pendingBalance: number;
  totalEarned: number;
  currency: string;
  /** Active store country for locale derivation. Optional; defaults to en-US. */
  country?: string;
}

export function WalletKpiCards({
  availableBalance,
  pendingBalance,
  totalEarned,
  currency,
  country,
}: WalletKpiCardsProps) {
  const locale = localeForCountry(country);
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <Card label="Available balance">
        <p className="font-geist text-[28px] font-semibold text-kadu-text">
          {formatCents(availableBalance, currency, locale)}
        </p>
        <Link
          to={`/wallet/withdraw?amount=${availableBalance}`}
          className="font-geist text-[13px] font-medium text-[#e97007] hover:underline"
        >
          Withdraw Now
        </Link>
      </Card>
      <Card label="Pending balance">
        <p className="font-geist text-[28px] font-semibold text-kadu-text">
          {formatCents(pendingBalance, currency, locale)}
        </p>
        <p className="font-geist text-[13px] text-kadu-description">
          In progress orders
        </p>
      </Card>
      <Card label="Total earned">
        <p className="font-geist text-[28px] font-semibold text-kadu-text">
          {formatCents(totalEarned, currency, locale)}
        </p>
        <p className="font-geist text-[13px] text-kadu-description">All time</p>
      </Card>
    </div>
  );
}

interface CardProps {
  label: string;
  children: React.ReactNode;
}

function Card({ label, children }: CardProps) {
  return (
    <div className="flex flex-col gap-3 rounded-[8px] bg-white p-5">
      <div className="flex items-center gap-2">
        <CircleDollarSign aria-hidden className="size-4 text-kadu-description" />
        <p className="font-geist text-[11px] font-medium uppercase tracking-[1px] text-kadu-description">
          {label}
        </p>
      </div>
      <div className="flex flex-col gap-1">{children}</div>
    </div>
  );
}
