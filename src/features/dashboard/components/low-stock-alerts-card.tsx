/**
 * Low Stock Alerts card — Figma 1080:711 right column of the chart row.
 *
 * Up to 4 rows: product name + red "Only N left" + outline "Update"
 * button. Empty state swaps the body for a centred <EmptyState>.
 *
 * NOTE(phase-6): the Update button currently navigates to /catalog
 * (the index). Phase 6 builds /catalog/:id detail; once that lands,
 * point each Update at the specific item.
 */

import { useNavigate } from "react-router-dom";
import { PackageX } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import type { LowStockAlert } from "@/mocks/handlers/dashboard";

interface LowStockAlertsCardProps {
  alerts: readonly LowStockAlert[];
  /** Click handler for "Update" buttons. Defaults to `navigate("/catalog")`. */
  onUpdateItem?: (alert: LowStockAlert) => void;
}

export function LowStockAlertsCard({
  alerts,
  onUpdateItem,
}: LowStockAlertsCardProps) {
  const navigate = useNavigate();
  const handleUpdate = (alert: LowStockAlert) => {
    if (onUpdateItem) {
      onUpdateItem(alert);
    } else {
      navigate("/catalog");
    }
  };

  const isEmpty = alerts.length === 0;

  return (
    <section className="flex flex-1 flex-col gap-4">
      <header className="flex h-8 items-center gap-2">
        <PackageX
          aria-hidden
          className="size-6 shrink-0 text-kadu-text"
        />
        <h2 className="font-inter text-[16px] font-medium tracking-[-0.48px] text-kadu-text">
          Low Stock Alerts
        </h2>
      </header>

      <div className="flex h-[386px] flex-col rounded-[8px] bg-[#fafafa] p-4">
        {isEmpty ? (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState
              title="No Alerts for now!"
              description="Stay tuned for updates on revenue trends and any overdue tasks that may affect our finances."
            />
          </div>
        ) : (
          <ul className="flex flex-col gap-2 overflow-y-auto">
            {alerts.map((alert) => (
              <li
                key={alert.itemId}
                className="flex items-center gap-3 rounded-[8px] bg-white px-4 py-3"
              >
                <p className="flex-1 truncate font-geist text-[14px] text-kadu-text">
                  {alert.name}
                </p>
                <p className="shrink-0 font-geist text-[12px] font-medium text-kadu-danger">
                  Only {alert.quantityRemaining} left
                </p>
                <button
                  type="button"
                  onClick={() => handleUpdate(alert)}
                  aria-label={`Update stock for ${alert.name}`}
                  className="shrink-0 rounded-full border border-kadu-navy bg-transparent px-3 py-1 font-geist text-[12px] font-medium text-kadu-navy transition-colors hover:bg-kadu-navy hover:text-white"
                >
                  Update
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
